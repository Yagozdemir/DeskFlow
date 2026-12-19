'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const path = require('node:path');

test('Local portal ticket lifecycle, visibility and concurrent claims', async (t) => {
  const port = 19378;
  const server = spawn(process.execPath, [path.resolve(__dirname, '../server.cjs')], {
    env: { ...process.env, PORT: String(port), DB_PATH: ':memory:' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Server failed');
    }),
  ]);
  async function api(route, token, data, status = 200) {
    const response = await fetch('http://127.0.0.1:' + port + '/api/' + route, {
      method: data ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await response.json();
    if (status) assert.equal(response.status, status, route + ' ' + (json.error || ''));
    return { ...json, status: response.status };
  }
  const login = async (username) => (await api('login', null, { username, password: 'Deskflow123!' })).token;
  const [staff, it, it2, admin] = await Promise.all(['personel', 'it', 'it2', 'admin'].map(login));
  await api('state', null, undefined, 401);
  const account = {
    name: 'Test Personel',
    username: 'test',
    password: 'Deskflow123!',
    role: 'staff',
    department: 'IK',
  };
  await api('users', staff, account, 403);
  await api('users', admin, account);
  const other = await login(account.username);
  const { id } = await api('tickets', staff, {
    title: 'Bağlantı',
    description: 'VPN açılmıyor',
    category: 'Ağ',
    priority: 'Normal',
  });
  const act = (action, token, data = {}, status = 200) => api('tickets/' + id + '/' + action, token, data, status);
  const state = async (token) => (await api('state', token)).tickets;
  assert.deepEqual(await state(other), []);
  await act('message', other, { text: 'test' }, 404);
  await act('claim', staff, {}, 403);
  const attempts = await Promise.all([it, it2].map((token) => act('claim', token, {}, 0)));
  assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 409]);
  const winner = attempts[0].status === 200 ? it : it2;
  const loser = winner === it ? it2 : it;
  await act('close', loser, { solution: 'test' }, 403);
  await act('message', winner, { text: 'IT', internal: true });
  await act('message', staff, { text: 'Personel' });
  assert.equal((await state(staff))[0].messages.length, 1);
  assert.equal((await state(admin))[0].messages.length, 2);
  await act('wait', winner);
  await act('resume', winner);
  await act('assign', admin, { assigneeId: (await api('state', loser)).user.id });
  await act('close', loser, { solution: '   ' }, 400);
  await act('close', loser, { solution: 'VPN düzeltildi' });
  assert.equal((await state(staff))[0].status, 'closed');
  await act('reopen', staff);
  assert.equal((await state(staff))[0].assigneeId, null);
  await api('logout', staff, {});
  await api('state', staff, undefined, 401);
});
