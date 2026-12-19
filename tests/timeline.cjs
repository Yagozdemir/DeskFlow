'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
async function start(t, mode, port) {
  const server = spawn(process.execPath, [require.resolve('../server.cjs')], {
    env: {
      ...process.env,
      DB_PATH: ':memory:',
      DESKFLOW_MODE: mode,
      PORT: String(port),
      DESKFLOW_ADMIN_PASSWORD: 'admin-test-password',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Startup failed');
    }),
  ]);
  return async (route, token, data, status = 200, tag = '') => {
    const response = await fetch('http://127.0.0.1:' + port + route, {
      method: data ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'If-None-Match': tag },
      body: data ? JSON.stringify(data) : undefined,
    });
    assert.equal(response.status, status, route);
    if (status === 304) return;
    return { ...(await response.json()), etag: response.headers.get('ETag') };
  };
}
test('Company mode isolates local demos, users and legacy content', async (t) => {
  const api = await start(t, 'company', 19382);
  assert.equal((await api('/api/config')).demo, false);
  await api('/v1', null, null, 404);
  await api('/api/login', null, { demo: 'admin' }, 403);
  await api('/api/login', null, { username: 'admin', password: 'Deskflow123!' }, 401);
  const { token } = await api('/api/login', null, { username: 'admin', password: 'admin-test-password' });
  assert.equal((await api('/api/state', token)).users.length, 1);
});
test('Ticket timeline, reminders, cache and atomic account transfers', async (t) => {
  const api = await start(t, 'demo', 19383);
  const login = (demo) => api('/api/login', null, { demo });
  const a = await login('admin'),
    b = await login('it'),
    c = await login('it2'),
    d = await login('personel');
  const edit = '/api/users/' + b.user.id;
  await api('/api/users/' + a.user.id, a.token, { ...a.user, active: false }, 409);
  await api(edit, d.token, b.user, 403);
  const state = (token = a.token) => api('/api/state', token);
  const { etag } = await state();
  assert.ok(etag);
  await api('/api/state', a.token, null, 304, etag);
  await api('/api/state', b.token, null, 200, etag);
  const { id } = await api('/api/tickets', d.token, {
    title: 'VPN',
    category: 'Ağ',
    description: 'Hata',
    priority: 'Normal',
  });
  assert.notEqual((await state()).etag, etag);
  const act = (action, user, body = {}, status) =>
    api('/api/tickets/' + id + '/' + action, user.token, body, status);
  await act('claim', b);
  await act('message', b, { text: 'Gizli', internal: true });
  await act('wait', b, { waitingReason: 'Parça', reminderDate: '2027-02-30' }, 400);
  await act('wait', b, { waitingReason: 'Parça', reminderDate: '2027-02-20' });
  const disable = { ...b.user, active: false };
  await api(edit, a.token, disable, 409);
  await api(edit, a.token, { ...disable, reassignTo: d.user.id }, 409);
  await api(edit, a.token, { ...disable, reassignTo: c.user.id });
  await api('/api/state', b.token, null, 401);
  await api('/api/login', null, { demo: 'it' }, 401);
  const pending = (await state()).tickets[0];
  assert.equal(pending.assigneeId, c.user.id);
  assert.equal(pending.reminderDate, '2027-02-20');
  await act('resume', c);
  await act('close', c, { solution: 'Test' });
  await act('reopen', d);
  const ticket = (await state(d.token)).tickets[0];
  assert.deepEqual(
    ticket.events.map((e) => e.type),
    ['create', 'claim', 'wait', 'assign', 'resume', 'close', 'reopen'],
  );
  assert.equal(ticket.events.at(-2).solution, 'Test');
  assert.equal(ticket.messages.length, 0);
  assert.equal(ticket.reminderDate, '');
});

test('Only the first support view per open cycle is public and leaves the ticket untouched', async (t) => {
  const api = await start(t, 'demo', 19384);
  const login = (demo) => api('/api/login', null, { demo });
  const staff = await login('personel');
  const it = await login('it');
  const admin = await login('admin');
  const { id } = await api('/api/tickets', staff.token, {
    title: 'VPN', category: 'Ağ', description: 'Hata', priority: 'Normal',
  });
  const state = () => api('/api/state', staff.token);
  const act = (user, action = 'view', data = {}, status = 200) =>
    api('/api/tickets/' + id + '/' + action, user.token, data, status);
  await act(staff, 'view', {}, 403);
  const before = await state();
  await act(it);
  const after = await state();
  assert.notEqual(before.etag, after.etag);
  const { events, ...ticket } = after.tickets[0];
  assert.deepEqual({ ...ticket, events: events.slice(0, -1) }, before.tickets[0]);
  assert.equal(events.at(-1).type, 'view');
  assert.equal(events.at(-1).userId, it.user.id);
  assert.ok(events.at(-1).createdAt);
  await Promise.all([act(it), act(admin)]);
  assert.equal((await state()).etag, after.etag);
  await act(it, 'claim');
  await act(it, 'close', { solution: 'Tamamlandı' });
  const closed = await state();
  await act(admin);
  assert.equal((await state()).etag, closed.etag);
  await act(staff, 'reopen');
  await act(admin);
  await act(it);
  const views = (await state()).tickets[0].events.filter((e) => e.type === 'view');
  assert.deepEqual(views.map((e) => e.userId), [it.user.id, admin.user.id]);
});
