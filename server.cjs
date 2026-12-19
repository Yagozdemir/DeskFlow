'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const file =
  process.env.DB_PATH || path.join(process.env.LOCALAPPDATA || os.homedir(), 'DeskFlow', 'portal.sqlite');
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
  for (const [username, name, role, department = 'Bilgi Teknolojileri'] of [
    ['personel', 'Deniz Kaya', 'staff', 'Muhasebe'],
    ['it', 'Ece Aydın', 'it'],
    ['it2', 'Mert Demir', 'it'],
    ['admin', 'Yağız Özdemir', 'admin'],
  ])
    createUser({ username, name, role, department, password: 'Deskflow123!' });
}

const sessions = new Map();
const publicUsers = 'SELECT id,name,username,role,department FROM users';
function login({ username, password }) {
  const account = sql('SELECT * FROM users WHERE username=?').get(field(username, 64).toLowerCase());
  check(typeof password === 'string' && password.length <= 256);
  const hash = crypto.scryptSync(password, account?.salt || 'unknown', 32);
  check(account && crypto.timingSafeEqual(hash, account.hash), 401, 'Kullanıcı adı veya parola hatalı.');
  const token = crypto.randomBytes(32).toString('hex');
  const user = sql(publicUsers + ' WHERE id=?').get(account.id);
  sessions.set(token, { user, expires: Date.now() + 12 * 3600000 });
  return { token, user };
}
function state(user) {
  const staff = user.role === 'staff';
  const users = staff ? sql(publicUsers + " WHERE id=? OR role!='staff'").all(user.id) : sql(publicUsers).all();
  const tickets = sql(
    'SELECT * FROM tickets' + (staff ? ' WHERE ownerId=?' : '') + ' ORDER BY updatedAt DESC,id DESC',
  ).all(...(staff ? [user.id] : []));
  const notes = sql(
    'SELECT userId,text,internal,createdAt FROM messages WHERE ticketId=?' +
      (staff ? ' AND internal=0' : '') +
      ' ORDER BY id',
  );
  for (const ticket of tickets)
    ticket.messages = notes.all(ticket.id).map((m) => ({ ...m, internal: !!m.internal }));
  return { user, users, tickets };
}
function change(user, id, action, body) {
  const ticket = sql('SELECT * FROM tickets WHERE id=?').get(id);
  const staff = user.role === 'staff',
    admin = user.role === 'admin';
  check(ticket && (!staff || ticket.ownerId === user.id), 404, 'Talep bulunamadı.');
  const assigned = ticket.assigneeId === user.id;
  const now = date();
  const canManage = admin || assigned;
  if (action === 'claim') {
    check(!staff, 403, 'Yetkiniz yok.');
    const result = sql(
      "UPDATE tickets SET assigneeId=?,status='active',updatedAt=? WHERE id=? AND status='new' AND assigneeId IS NULL",
    ).run(user.id, now, id);
    check(result.changes, 409, 'Talep artık havuzda değil.');
    return { id };
  }
  if (action === 'reopen') {
    check(staff || canManage, 403, 'Yetkiniz yok.');
    check(ticket.status === 'closed', 409, 'Talep zaten açık.');
    sql("UPDATE tickets SET status='new',assigneeId=NULL,solution='',updatedAt=? WHERE id=?").run(now, id);
    return { id };
  }
  check(ticket.status !== 'closed', 409, 'Bu talep kapatıldı.');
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
    message(body.text, body.internal);
  } else {
    check(canManage, 403, 'Önce talebi üzerinize alın.');
    if (action === 'assign') {
      const target = Number(body.assigneeId);
      check(Number.isSafeInteger(target) && sql("SELECT id FROM users WHERE id=? AND role!='staff'").get(target));
      ticket.assigneeId = target;
      ticket.status = 'active';
    } else {
      check(ticket.assigneeId, 409, 'Önce bir sorumlu atayın.');
      if (action === 'close') {
        ticket.solution = field(body.solution, 4900);
        ticket.status = 'closed';
        message('Çözüm: ' + ticket.solution, false);
      } else if (action === 'wait' && ticket.status === 'active') ticket.status = 'waiting';
      else if (action === 'resume' && ticket.status === 'waiting') ticket.status = 'active';
      else check(false, 409, 'Talep durumu bu işleme uygun değil.');
    }
  }
  sql('UPDATE tickets SET assigneeId=?,status=?,solution=?,updatedAt=? WHERE id=?').run(
    ticket.assigneeId,
    ticket.status,
    ticket.solution,
    now,
    id,
  );
  return { id };
}
function api(route, req, body) {
  const post = req.method === 'POST';
  check(post || (req.method === 'GET' && route === '/api/state'), 405);
  for (const [key, session] of sessions) if (session.expires <= Date.now()) sessions.delete(key);
  if (route === '/api/login') return login(body);
  const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization)?.[1];
  const user = sessions.get(token)?.user;
  check(user, 401, 'Lütfen yeniden giriş yapın.');
  if (route === '/api/logout') return { ok: sessions.delete(token) };
  if (route === '/api/state') return state(user);
  if (route === '/api/users') {
    check(user.role === 'admin', 403, 'Yönetici yetkisi gerekiyor.');
    return createUser(body);
  }
  if (route === '/api/tickets') {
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
    return { id: result.lastInsertRowid };
  }
  const match = /^\/api\/tickets\/(\d+)\/(\w+)$/.exec(route);
  check(match, 404);
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = change(user, Number(match[1]), match[2], body);
    db.exec('COMMIT');
    return result;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const files =
  /^\/(?:index\.html|favicon\.svg|app\.js|service-desk\.js|styles\.css|portal\.(?:js|css|html)|art\.svg|(?:pages|components)\/[\w-]+\.html)$/;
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
        check(files.test(asset), 404);
        const data = await fs.promises.readFile(path.join(__dirname, asset));
        return res.writeHead(200, { 'Content-Type': mime[path.extname(asset)] + '; charset=utf-8' }).end(data);
      }
      check(!req.headers.origin || req.headers.origin === 'http://' + req.headers.host, 403);
      let raw = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        raw += chunk;
        check(raw.length <= 64000, 413, 'İstek çok büyük.');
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
