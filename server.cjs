'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const mode = process.env.DESKFLOW_MODE || 'demo';
if (!['demo', 'company'].includes(mode)) throw Error('DESKFLOW_MODE demo veya company olmalı.');
const demo = mode === 'demo';
const file =
  process.env.DB_PATH ||
  path.join(process.env.LOCALAPPDATA || os.homedir(), 'DeskFlow', demo ? 'portal.sqlite' : 'company.sqlite');
fs.mkdirSync(path.dirname(file), { recursive: true });
const db = new DatabaseSync(file);
db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY, username TEXT UNIQUE COLLATE NOCASE, name TEXT, role TEXT,
        department TEXT, salt TEXT, hash BLOB
    );
    CREATE TABLE IF NOT EXISTS tickets (
        id INTEGER PRIMARY KEY, title TEXT, description TEXT, category TEXT, location TEXT, priority TEXT,
        ownerId INTEGER REFERENCES users, assigneeId INTEGER REFERENCES users,
        status TEXT DEFAULT 'new', createdAt TEXT, updatedAt TEXT, solution TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY, ticketId INTEGER REFERENCES tickets, userId INTEGER REFERENCES users,
        text TEXT, internal INTEGER, createdAt TEXT
    );
    CREATE TABLE IF NOT EXISTS attachments (
        id INTEGER PRIMARY KEY, ticketId INTEGER NOT NULL REFERENCES tickets,
        name TEXT NOT NULL, type TEXT NOT NULL, bytes BLOB NOT NULL
    );
    CREATE INDEX IF NOT EXISTS attachments_by_ticket ON attachments(ticketId);
    CREATE INDEX IF NOT EXISTS by_ticket ON messages(ticketId);
`);
const sql = (q) => db.prepare(q);
const date = () => new Date().toISOString();
function check(ok, status = 400, error = 'Geçersiz işlem.') {
  if (!ok) throw Object.assign(new Error(error), { status });
}
function field(value, length = 120, required = true) {
  check(
    typeof value === 'string' && value.trim().length <= length && (!required || value.trim()),
    400,
    'Alanları ve metin uzunluklarını kontrol edin.',
  );
  return value.trim();
}

transaction(() => {
  db.exec('CREATE TABLE IF NOT EXISTS installation(mode TEXT NOT NULL)');
  const previous = sql('SELECT mode FROM installation').get();
  if (previous ? previous.mode !== mode : !demo && sql('SELECT id FROM users LIMIT 1').get())
    throw Error('Demo ve şirket için ayrı veritabanları kullanın.');
  if (!previous) sql('INSERT INTO installation VALUES (?)').run(mode);
  function column(table, key, definition) {
    if (
      !sql('PRAGMA table_info(' + table + ')')
        .all()
        .some((c) => c.name === key)
    )
      db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + key + ' ' + definition);
  }
  column('users', 'guideSeen', 'INTEGER NOT NULL DEFAULT 0');
  column('users', 'active', 'INTEGER NOT NULL DEFAULT 1');
  column('tickets', 'waitingReason', "TEXT NOT NULL DEFAULT ''");
  column('tickets', 'reminderDate', "TEXT NOT NULL DEFAULT ''");
  if (!sql("SELECT name FROM sqlite_master WHERE type='table' AND name='events'").get()) {
    db.exec(`
      CREATE TABLE events (
        id INTEGER PRIMARY KEY, ticketId INTEGER NOT NULL REFERENCES tickets,
        type TEXT NOT NULL, userId INTEGER NOT NULL REFERENCES users, role TEXT NOT NULL,
        assigneeId INTEGER REFERENCES users, createdAt TEXT NOT NULL, solution TEXT NOT NULL DEFAULT '',
        internal INTEGER NOT NULL DEFAULT 0, messageId INTEGER REFERENCES messages
      );
      CREATE INDEX events_by_ticket ON events(ticketId);
      INSERT INTO events(ticketId,type,userId,role,createdAt)
        SELECT t.id,'create',u.id,u.role,t.createdAt FROM tickets t JOIN users u ON u.id=t.ownerId;
      INSERT INTO events(ticketId,type,userId,role,createdAt,solution,internal,messageId)
        SELECT m.ticketId,
          CASE WHEN t.status='closed' AND m.createdAt=t.updatedAt AND m.text='Çözüm: '||t.solution AND m.internal=0
            THEN 'close' ELSE 'message' END,
          u.id,u.role,m.createdAt,t.solution,m.internal,m.id
        FROM messages m JOIN tickets t ON t.id=m.ticketId JOIN users u ON u.id=m.userId ORDER BY m.id;
      UPDATE events SET solution='' WHERE type='message';
    `);
  }
});
db.exec('CREATE INDEX IF NOT EXISTS event_message ON events(messageId) WHERE messageId IS NOT NULL');
function record(
  ticketId,
  type,
  user,
  createdAt,
  assigneeId = null,
  solution = '',
  internal = false,
  messageId = null,
) {
  sql(
    'INSERT INTO events(ticketId,type,userId,role,createdAt,assigneeId,solution,internal,messageId) VALUES (?,?,?,?,?,?,?,?,?)',
  ).run(ticketId, type, user.id, user.role, createdAt, assigneeId, solution, Number(!!internal), messageId);
}
function createUser({ username, password, name, role, department }) {
  username = field(username, 64).toLowerCase();
  check(/^[a-z0-9._@-]+$/.test(username), 400, 'Kullanıcı adı için Latin harfleri, rakam veya . _ @ - kullanın.');
  check(['staff', 'admin', 'it'].includes(role));
  check(
    typeof password === 'string' && password.length >= 8 && password.length <= 256,
    400,
    'Parola 8–256 karakter olmalı.',
  );
  const salt = crypto.randomBytes(16).toString('hex');
  const result = sql(
    'INSERT OR IGNORE INTO users(username,name,department,role,salt,hash) VALUES (?,?,?,?,?,?)',
  ).run(username, field(name), field(department), role, salt, crypto.scryptSync(password, salt, 32));
  check(result.changes, 409, 'Bu kullanıcı adı kayıtlı.');
  return { id: result.lastInsertRowid };
}
if (!sql('SELECT id FROM users LIMIT 1').get()) {
  if (!demo) {
    if (!process.env.DESKFLOW_ADMIN_PASSWORD) throw Error('İlk kurulum için DESKFLOW_ADMIN_PASSWORD gerekli.');
    createUser({
      username: 'admin',
      name: 'Sistem Yöneticisi',
      role: 'admin',
      department: 'Bilgi Teknolojileri',
      password: process.env.DESKFLOW_ADMIN_PASSWORD,
    });
  } else
    for (const [username, name, role, department = 'Bilgi Teknolojileri'] of [
      ['personel', 'Deniz Kaya', 'staff', 'Muhasebe'],
      ['it', 'Ece Aydın', 'it'],
      ['it2', 'Mert Demir', 'it'],
      ['admin', 'Yağız Özdemir', 'admin'],
    ])
      createUser({ username, name, role, department, password: 'Deskflow123!' });
}

const sessions = new Map();
const instance = crypto.randomUUID();
const mutations = sql('SELECT total_changes() AS count');
const external = sql('PRAGMA data_version');
function sendState(req, res, user) {
  // Differentiate sessions by viewer and invalidate even after a restart or an external write.
  const etag = 'W/"' + [instance, user.id, mutations.get().count, external.get().data_version].join('-') + '"';
  res.setHeader('ETag', etag);
  if (req.headers['if-none-match'] === etag) return res.writeHead(304).end();
  res.end(JSON.stringify(state(user)));
}
const publicUsers = 'SELECT id,name,username,role,department,active FROM users';
const expose = (u) => ({ ...u, active: !!u.active });
function login({ username, password, demo: quick }) {
  if (quick !== undefined) {
    check(demo && ['admin', 'it', 'it2', 'personel'].includes(quick), 403, 'Örnek giriş kapalı.');
    username = quick;
    password = 'Deskflow123!';
  }
  const account = sql('SELECT * FROM users WHERE username=?').get(field(username, 64).toLowerCase());
  check(typeof password === 'string' && password.length <= 256);
  const hash = crypto.scryptSync(password, account?.salt || 'unknown', 32);
  check(account?.active && crypto.timingSafeEqual(hash, account.hash), 401, 'Kullanıcı adı veya parola hatalı.');
  const token = crypto.randomBytes(32).toString('hex');
  const user = expose(sql(publicUsers + ' WHERE id=?').get(account.id));
  const ttl = 12 * 3600000;
  const expiry = setTimeout(() => logout(token), ttl).unref();
  sessions.set(token, { user, streams: new Set(), expiry, expires: Date.now() + ttl });
  return { token, user };
}
function state(user) {
  const staff = user.role === 'staff';
  const users = staff ? sql(publicUsers + " WHERE id=? OR role!='staff'").all(user.id) : sql(publicUsers).all();
  const tickets = sql(
    'SELECT * FROM tickets' + (staff ? ' WHERE ownerId=?' : '') + ' ORDER BY updatedAt DESC,id DESC',
  ).all(...(staff ? [user.id] : []));
  const notes = sql(
    "SELECT id,userId,text,internal,createdAt FROM messages WHERE ticketId=? AND NOT EXISTS (SELECT 1 FROM events WHERE ticketId=messages.ticketId AND messageId=messages.id AND type='close')" +
      (staff ? ' AND internal=0' : '') +
      ' ORDER BY id',
  );
  const attachments = sql(
    'SELECT id,name,length(bytes) AS size,type FROM attachments WHERE ticketId=? ORDER BY id',
  );
  const history = sql(
    'SELECT id,type,userId,role,createdAt,assigneeId,solution,internal,messageId FROM events WHERE ticketId=?' +
      (staff ? ' AND internal=0' : '') +
      ' ORDER BY id',
  );
  for (const ticket of tickets) {
    ticket.events = history.all(ticket.id).map((e) => ({ ...e, internal: !!e.internal }));
    ticket.attachments = attachments.all(ticket.id);
    ticket.messages = notes.all(ticket.id).map((m) => ({ ...m, internal: !!m.internal }));
  }
  const showGuide = !sql('SELECT guideSeen FROM users WHERE id=?').get(user.id).guideSeen;
  return { user, users: users.map(expose), tickets, showGuide };
}
function change(user, id, action, body) {
  const ticket = sql('SELECT * FROM tickets WHERE id=?').get(id);
  const staff = user.role === 'staff',
    admin = user.role === 'admin';
  check(ticket && (!staff || ticket.ownerId === user.id), 404, 'Talep bulunamadı.');
  const assigned = ticket.assigneeId === user.id;
  const now = date();
  const canManage = admin || assigned;
  if (action === 'view') {
    check(!staff, 403, 'Yetkiniz yok.');
    // One public receipt per open cycle, without changing assignment or queue order.
    const last = sql(
      "SELECT type FROM events WHERE ticketId=? AND type IN ('view','reopen') ORDER BY id DESC LIMIT 1",
    ).get(id);
    if (ticket.status !== 'closed' && last?.type !== 'view') record(id, action, user, now);
    return { id };
  }
  if (action === 'claim') {
    check(!staff, 403, 'Yetkiniz yok.');
    const result = sql(
      "UPDATE tickets SET assigneeId=?,status='active',updatedAt=? WHERE id=? AND status='new' AND assigneeId IS NULL",
    ).run(user.id, now, id);
    check(result.changes, 409, 'Talep artık havuzda değil.');
    record(id, action, user, now, user.id);
    return { id };
  }
  if (action === 'reopen') {
    check(staff || canManage, 403, 'Yetkiniz yok.');
    check(ticket.status === 'closed', 409, 'Talep zaten açık.');
    sql("UPDATE tickets SET status='new',assigneeId=NULL,solution='',updatedAt=? WHERE id=?").run(now, id);
    record(id, action, user, now);
    return { id };
  }
  check(ticket.status !== 'closed', 409, 'Bu talep kapatıldı.');
  let messageId = null;
  const message = (text, internal) =>
    sql('INSERT INTO messages(ticketId,userId,text,internal,createdAt) VALUES (?,?,?,?,?)').run(
      id,
      user.id,
      field(text, 5000),
      internal ? 1 : 0,
      now,
    );
  if (action === 'message') {
    check(canManage || (staff && !body.internal), 403, 'Mesaj gönderme yetkiniz yok.');
    messageId = message(body.text, body.internal).lastInsertRowid;
  } else {
    check(canManage, 403, 'Önce talebi üzerinize alın.');
    if (action === 'assign') {
      const target = Number(body.assigneeId);
      check(
        Number.isSafeInteger(target) &&
          sql("SELECT id FROM users WHERE id=? AND active=1 AND role!='staff'").get(target),
      );
      ticket.assigneeId = target;
      ticket.status = 'active';
    } else {
      check(ticket.assigneeId, 409, 'Önce bir sorumlu atayın.');
      if (action === 'close') {
        ticket.solution = field(body.solution, 4900);
        ticket.status = 'closed';
      } else if (action === 'wait' && ticket.status === 'active') {
        ticket.status = 'waiting';
        ticket.waitingReason = field(body.waitingReason ?? 'Personelden yanıt');
        const d = field(body.reminderDate ?? '', 10, false);
        check(
          !d ||
            (/^\d{4}-\d{2}-\d{2}$/.test(d) &&
              Number.isFinite(Date.parse(d)) &&
              new Date(d).toISOString().slice(0, 10) === d),
          400,
          'Hatırlatma tarihi geçersiz.',
        );
        ticket.reminderDate = d;
      } else if (action === 'resume' && ticket.status === 'waiting') ticket.status = 'active';
      else check(false, 409, 'Talep durumu bu işleme uygun değil.');
    }
  }
  record(
    id,
    action,
    user,
    now,
    ticket.assigneeId,
    ticket.solution,
    action === 'message' && body.internal,
    messageId,
  );
  sql(
    'UPDATE tickets SET waitingReason=?,reminderDate=?,assigneeId=?,status=?,solution=?,updatedAt=? WHERE id=?',
  ).run(
    ticket.status === 'waiting' ? ticket.waitingReason : '',
    ticket.status === 'waiting' ? ticket.reminderDate : '',
    ticket.assigneeId,
    ticket.status,
    ticket.solution,
    now,
    id,
  );
  return { id };
}

const formats = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  txt: 'text/plain',
  log: 'text/plain',
  csv: 'text/csv',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
function matchesFormat(ext, bytes) {
  const starts = (hex) => bytes.subarray(0, hex.length / 2).equals(Buffer.from(hex, 'hex'));
  switch (ext) {
    case 'png':
      return starts('89504e470d0a1a0a') && bytes.toString('ascii', 12, 16) === 'IHDR';
    case 'jpg':
    case 'jpeg':
      return starts('ffd8ff') && bytes.includes(Buffer.from('ffd9', 'hex'));
    case 'webp':
      return starts('52494646') && bytes.toString('ascii', 8, 15) === 'WEBPVP8';
    case 'pdf':
      return starts('255044462d') && bytes.includes('%%EOF');
    case 'docx':
    case 'xlsx':
    case 'pptx': {
      const main = { docx: 'word/document.xml', xlsx: 'xl/workbook.xml', pptx: 'ppt/presentation.xml' };
      return starts('504b0304') && bytes.includes('[Content_Types].xml') && bytes.includes(main[ext]);
    }
    default:
      return !bytes.includes(0) && require('node:buffer').isUtf8(bytes);
  }
}
const MiB = 1024 * 1024;
function validateFiles(list = []) {
  check(Array.isArray(list) && list.length <= 5, 400, 'En fazla 5 dosya ekleyin.');
  let total = 0;
  return list.map((file) => {
    const name = field(file?.name, 200);
    const ext = path.extname(name).slice(1).toLowerCase();
    check(
      Object.hasOwn(formats, ext) &&
        name.isWellFormed() &&
        Buffer.byteLength(name) <= 255 &&
        !/^[.]|[<>:"/\\|?*\p{Cc}\p{Cf}]|^(con|prn|aux|nul|com\d|lpt\d)\./iu.test(name),
      400,
      'Dosya adı veya uzantısı geçersiz.',
    );
    check(typeof file.data === 'string' && file.data.length > 0, 400, 'Boş dosya eklenemez.');
    const bytes = Buffer.from(file.data, 'base64');
    total += bytes.length;
    check(bytes.length <= 5 * MiB && total <= 10 * MiB, 413, 'Dosya başına 5 MB, toplam 10 MB sınırı var.');
    check(
      bytes.toString('base64') === file.data && matchesFormat(ext, bytes),
      400,
      'Dosya içeriği veya biçimi geçersiz.',
    );
    return { name, type: formats[ext], bytes };
  });
}
function download(res, user, id) {
  const file = sql(
    'SELECT a.name,a.type,a.bytes FROM attachments a JOIN tickets t ON t.id=a.ticketId WHERE a.id=? AND (? OR t.ownerId=?)',
  ).get(id, Number(user.role !== 'staff'), user.id);
  check(file, 404, 'Dosya bulunamadı.');
  res
    .writeHead(200, {
      'Content-Type': file.type,
      'Content-Length': file.bytes.length,
      'Content-Disposition':
        "attachment; filename*=UTF-8''" +
        encodeURIComponent(file.name).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16)),
      'Content-Security-Policy': "default-src 'none'; sandbox",
    })
    .end(file.bytes);
}
function logout(token) {
  const session = sessions.get(token);
  if (!session) return false;
  clearTimeout(session.expiry);
  for (const res of session.streams) res.end();
  return sessions.delete(token);
}
function subscribe(res, session) {
  check(session.user.role !== 'staff', 403, 'Bildirim akışı IT ekibine özeldir.');
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' });
  res.write(': ready\n\n');
  session.streams.add(res);
  const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 20000);
  res.on('close', () => {
    clearInterval(heartbeat);
    session.streams.delete(res);
  });
}
function announce(id) {
  for (const session of sessions.values()) {
    if (session.expires <= Date.now() || session.user.role === 'staff') continue;
    for (const res of session.streams) {
      if (!res.write('data: ' + JSON.stringify({ id }) + '\n\n')) res.end();
    }
  }
}
function transaction(action) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

function authenticate(req) {
  const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization)?.[1];
  const session = sessions.get(token);
  check(session && session.expires > Date.now(), 401, 'Lütfen yeniden giriş yapın.');
  return { token, session, user: session.user };
}
function editUser(actor, id, { name, department, role, active, reassignTo }) {
  const previous = sql(publicUsers + ' WHERE id=?').get(id);
  check(previous, 404, 'Kullanıcı bulunamadı.');
  check(['admin', 'staff', 'it'].includes(role) && typeof active === 'boolean');
  if (role !== 'admin' || !active)
    check(
      sql("SELECT id FROM users WHERE active=1 AND role='admin' AND id!=?").get(id),
      409,
      'Son etkin yönetici korunmalıdır.',
    );
  const tickets = sql("SELECT id FROM tickets WHERE assigneeId=? AND status!='closed'").all(id);
  if (tickets.length && (!active || role === 'staff' || reassignTo)) {
    const target = Number(reassignTo);
    check(
      Number.isSafeInteger(target) &&
        target !== id &&
        sql("SELECT id FROM users WHERE active=1 AND role!='staff' AND id=?").get(target),
      409,
      'Açık talepler için başka bir etkin sorumlu seçin.',
    );
    const now = date();
    for (const ticket of tickets) {
      sql('UPDATE tickets SET assigneeId=?,updatedAt=? WHERE id=?').run(target, now, ticket.id);
      record(ticket.id, 'assign', actor, now, target);
    }
  }
  sql('UPDATE users SET name=?,department=?,role=?,active=? WHERE id=?').run(
    field(name),
    field(department),
    role,
    Number(active),
    id,
  );
  return expose(sql(publicUsers + ' WHERE id=?').get(id));
}
function api(route, req, body) {
  if (route === '/api/login') return login(body);
  const { user, token } = authenticate(req);
  if (route === '/api/guide-seen') {
    sql('UPDATE users SET guideSeen=1 WHERE id=? AND guideSeen=0').run(user.id);
    return { ok: true };
  }
  if (route === '/api/logout') return { ok: logout(token) };
  const edit = /^\/api\/users\/(\d+)$/.exec(route);
  if (edit) {
    check(user.role === 'admin', 403, 'Yönetici yetkisi gerekiyor.');
    const updated = transaction(() => editUser(user, Number(edit[1]), body));
    for (const [key, session] of sessions) {
      if (session.user.id !== updated.id) continue;
      if (!updated.active || updated.role !== session.user.role) logout(key);
      else session.user = updated;
    }
    return updated;
  }
  if (route === '/api/users') {
    check(user.role === 'admin', 403, 'Yönetici yetkisi gerekiyor.');
    return createUser(body);
  }
  if (route === '/api/tickets') {
    const uploads = validateFiles(body.attachments);
    const id = transaction(() => {
      const now = date();
      const result = sql(
        'INSERT INTO tickets(title,description,category,location,priority,ownerId,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?)',
      ).run(
        field(body.title, 200),
        field(body.description, 5000),
        field(body.category),
        field(body.location ?? '', 200, false),
        field(body.priority),
        user.id,
        now,
        now,
      );
      const add = sql('INSERT INTO attachments(ticketId,name,type,bytes) VALUES(?,?,?,?)');
      for (const file of uploads) add.run(result.lastInsertRowid, file.name, file.type, file.bytes);
      record(result.lastInsertRowid, 'create', user, now);
      return result.lastInsertRowid;
    });
    announce(id);
    return { id };
  }
  const match = /^\/api\/tickets\/(\d+)\/(\w+)$/.exec(route);
  check(match, 404);
  return transaction(() => change(user, Number(match[1]), match[2], body));
}
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const files =
  /^\/(?:index\.html|favicon\.svg|app\.js|service-desk\.js|styles\.css|portal\.(?:js|css|html)|art\.svg|locale\.js|extras\.(?:js|css)|(?:pages|components)\/[\w-]+\.html)$/;
const port = Number(process.env.PORT || 8787);
http
  .createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      check(['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host), 403);
      const route = new URL(req.url, 'http://127.0.0.1').pathname;
      if (!route.startsWith('/api/')) {
        const asset =
          route === '/v1' ? '/index.html' : route === '/' || route === '/index.html' ? '/portal.html' : route;
        check(
          files.test(asset) &&
            (demo || /^\/(?:portal\.(?:js|html|css)|locale\.js|extras\.(?:js|css)|favicon\.svg|art\.svg)$/.test(asset)),
          404,
        );
        const data = await fs.promises.readFile(path.join(__dirname, asset));
        return res.writeHead(200, { 'Content-Type': mime[path.extname(asset)] + '; charset=utf-8' }).end(data);
      }
      check(!req.headers.origin || req.headers.origin === 'http://' + req.headers.host, 403);
      if (req.method === 'GET') {
        if (route === '/api/config') return res.end(JSON.stringify({ demo }));
        const { user, session } = authenticate(req);
        if (route === '/api/events') return subscribe(res, session);
        if (route === '/api/state') return sendState(req, res, user);
        const match = /^\/api\/attachments\/(\d+)$/.exec(route);
        check(match, 404);
        return download(res, user, Number(match[1]));
      }
      check(req.method === 'POST', 405);
      const uploading = route === '/api/tickets';
      if (uploading) authenticate(req);
      const max = uploading ? 14 * MiB : 64000;
      let raw = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        raw += chunk;
        check(raw.length <= max, 413, 'İstek çok büyük.');
      }
      let body;
      try {
        body = JSON.parse(raw || '{}');
      } catch {
        check(false);
      }
      check(body && typeof body === 'object' && !Array.isArray(body));
      res.end(JSON.stringify(api(route, req, body)));
    } catch (e) {
      res.statusCode = e.status || (e.code === 'ENOENT' ? 404 : 500);
      if (res.statusCode === 500) console.error(e);
      res.end(JSON.stringify({ error: e.status ? e.message : 'İstek işlenemedi.' }));
    }
  })
  .listen(port, '127.0.0.1', () => console.log('DeskFlow http://127.0.0.1:' + port));
