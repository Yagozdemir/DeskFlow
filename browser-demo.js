'use strict';
// GitHub Pages sandbox. Roles simulate the workflow, not an authentication boundary.
window.deskFlowDemo = (() => {
  const changes = typeof BroadcastChannel === 'function' ? new BroadcastChannel('deskflow-v2-demo') : null;
  let database;
  function open() {
    return (database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open('DeskFlow.Pages.v2', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('portal');
        request.result.createObjectStore('files');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }));
  }
  function initial() {
    const users = [
      ['personel', 'Deniz Kaya', 'staff', 'Muhasebe'],
      ['it', 'Ece Aydın', 'it', 'Bilgi Teknolojileri'],
      ['it2', 'Mert Demir', 'it', 'Bilgi Teknolojileri'],
      ['admin', 'Yağız Özdemir', 'admin', 'Bilgi Teknolojileri'],
    ].map(([username, name, role, department], i) => ({
      username,
      name,
      role,
      department,
      id: i + 1,
      active: true,
    }));
    return { users, tickets: [], seen: [], version: 0, event: 0, file: 0 };
  }
  function check(condition, message = 'Bu işlem yapılamıyor.', status = 409) {
    if (!condition) throw Object.assign(new Error(message), { status });
  }
  function record(db, t, user, type, internal = false) {
    const createdAt = new Date().toISOString();
    if (type !== 'view') t.updatedAt = createdAt;
    t.events.push({
      id: ++db.event,
      type,
      createdAt,
      userId: user.id,
      role: user.role,
      assigneeId: t.assigneeId,
      internal,
      solution: type === 'close' ? t.solution : '',
    });
  }
  function change(db, t, user, action, d) {
    const staff = user.role === 'staff';
    const manager = user.role === 'admin' || t.assigneeId === user.id;
    check(t && (!staff || user.id === t.ownerId));
    if (action === 'view') {
      check(!staff);
      if (
        t.status === 'closed' ||
        t.events.findLast((e) => e.type === 'view' || e.type === 'reopen')?.type === 'view'
      )
        return;
    } else if (action === 'claim') {
      check(!staff && t.status === 'new', 'Talep artık havuzda değil.');
      t.assigneeId = user.id;
      t.status = 'active';
    } else if (action === 'reopen') {
      check((staff || manager) && t.status === 'closed');
      Object.assign(t, { assigneeId: null, status: 'new', solution: '' });
    } else {
      check(t.status !== 'closed', 'Bu talep kapatıldı.');
      if (action === 'message') {
        check(manager || (staff && !d.internal));
        check(d.text?.trim(), 'Mesajınızı yazın.');
        t.messages.push({
          id: db.event + 1,
          userId: user.id,
          text: d.text,
          internal: !!d.internal,
          createdAt: new Date().toISOString(),
        });
      } else {
        check(manager);
        if (action === 'assign') {
          check(db.users.some((u) => u.active && u.id === d.assigneeId && u.role !== 'staff'));
          t.assigneeId = d.assigneeId;
          t.status = 'active';
        } else {
          check(t.assigneeId);
          if (action === 'close') {
            check(d.solution?.trim(), 'Çözümü yazın.');
            t.solution = d.solution;
            t.status = 'closed';
          } else if (action === 'wait' && t.status === 'active') {
            t.waitingReason = d.waitingReason || 'Personelden yanıt';
            t.reminderDate = d.reminderDate || '';
            t.status = 'waiting';
          } else if (action === 'resume' && t.status === 'waiting') t.status = 'active';
          else check(false);
        }
      }
    }
    if (t.status !== 'waiting') {
      t.waitingReason = '';
      t.reminderDate = '';
    }
    record(db, t, user, action, action === 'message' && !!d.internal);
  }
  function accounts(db, actor, id, d) {
    check(actor.role === 'admin');
    const { role, department, name } = d;
    check(['admin', 'it', 'staff'].includes(role) && name.trim() && department.trim());
    if (!id) {
      const username = d.username.trim().toLowerCase();
      check(/^[a-z0-9._@-]+$/.test(username), 'Geçersiz kullanıcı adı.');
      check(!db.users.some((u) => u.username === username), 'Bu kullanıcı adı zaten kullanılıyor.');
      id = db.users.length + 1;
      db.users.push({ id, username, role, department, name, active: true });
    } else {
      const u = db.users.find((u) => u.id === id);
      check(u);
      check(
        (role === 'admin' && d.active) || db.users.some((a) => a.active && a.role === 'admin' && a.id !== id),
        'Son etkin yönetici korunmalıdır.',
      );
      if (!d.active || role === 'staff' || d.reassignTo) {
        for (const t of db.tickets.filter((t) => t.assigneeId === id && t.status !== 'closed')) {
          check(id !== d.reassignTo, 'Başka bir sorumlu seçin.');
          change(db, t, actor, 'assign', { assigneeId: d.reassignTo });
        }
      }
      Object.assign(u, { role, department, name, active: d.active });
    }
    return { id };
  }
  function handle(db, files, path, d, token, tag) {
    if (path === 'accounts') return db.users.filter((u) => u.active);
    if (path === 'login') {
      const username = d.demo || d.username?.trim().toLowerCase();
      const u = db.users.find((u) => u.active && u.username === username);
      // Shared sample credentials only. No passwords are saved in browser storage.
      check(u && (d.demo || d.password === 'Deskflow123!'), 'Kullanıcı adı veya şifre hatalı.', 401);
      return { token: 'pages-' + u.id };
    }
    const user = db.users.find((u) => 'pages-' + u.id === token && u.active);
    check(user, 'Tekrar giriş yapın.', 401);
    const staff = user.role === 'staff';
    const visible = db.tickets.filter((t) => !staff || t.ownerId === user.id);
    if (path === 'state') {
      const version = user.id + '-' + db.version;
      if (tag === version) return null;
      const tickets = visible.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id - a.id);
      if (staff)
        for (const t of tickets) {
          t.messages = t.messages.filter((m) => !m.internal);
          t.events = t.events.filter((e) => !e.internal);
        }
      return {
        user,
        users: db.users.filter((u) => !staff || u.role !== 'staff' || u.id === user.id),
        tickets,
        showGuide: !db.seen.includes(user.id),
        tag: version,
      };
    }
    if (path === 'guide-seen') {
      if (!db.seen.includes(user.id)) db.seen.push(user.id);
      return {};
    }
    const [resource, key, action] = path.split('/');
    if (resource === 'users') return accounts(db, user, Number(key), d);
    check(resource === 'tickets');
    if (!key) {
      check(staff && d.title?.trim() && d.description?.trim(), 'Başlık ve açıklamayı doldurun.');
      const { title, description, category, location, priority } = d;
      const attachments = (d.attachments || []).map((f) => {
        const type =
          { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', pdf: 'application/pdf' }[
            f.name.split('.').pop().toLowerCase()
          ] || 'application/octet-stream';
        const bytes = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
        const id = ++db.file;
        files.put(new Blob([bytes], { type }), id);
        return { id, name: f.name, size: bytes.length, type };
      });
      const t = {
        id: db.tickets.length + 1,
        ownerId: user.id,
        title,
        description,
        category,
        location,
        priority,
        attachments,
        status: 'new',
        assigneeId: null,
        createdAt: new Date().toISOString(),
        solution: '',
        waitingReason: '',
        reminderDate: '',
        messages: [],
        events: [],
      };
      record(db, t, user, 'create');
      db.tickets.push(t);
      return { id: t.id };
    }
    const t = visible.find((t) => t.id === Number(key));
    check(t, 'Talep bulunamadı.');
    change(db, t, user, action, d);
    return { id: t.id };
  }
  async function api(path, data, token, tag) {
    if (path === 'config') return { demo: true };
    if (path === 'logout') return {};
    const conn = await open();
    const write = !!data && path !== 'login';
    return new Promise((resolve, reject) => {
      const tx = conn.transaction(['portal', 'files'], write ? 'readwrite' : 'readonly');
      const store = tx.objectStore('portal');
      const request = store.get('data');
      let result;
      request.onsuccess = () => {
        try {
          const db = request.result || initial();
          result = handle(db, tx.objectStore('files'), path, data, token, tag);
          if (write) {
            db.version++;
            store.put(db, 'data');
          }
        } catch (e) {
          tx.abort();
          reject(e);
        }
      };
      tx.oncomplete = () => {
        if (write) changes?.postMessage('changed');
        resolve(result);
      };
      tx.onabort = () => reject(new Error('Tarayıcı veriyi kaydedemedi. Depolama alanını kontrol edin.'));
    });
  }
  async function attachment(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const req = db.transaction('files').objectStore('files').get(id);
      req.onsuccess = () => resolve(new Response(req.result, { status: req.result ? 200 : 404 }));
      req.onerror = () => reject(req.error);
    });
  }
  return { api, attachment, changes };
})();
