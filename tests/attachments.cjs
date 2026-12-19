'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const path = require('node:path');

test('Ticket attachments, authorization and real-time announcements', { timeout: 30000 }, async (t) => {
  const port = 19379;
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
  async function request(route, token, body, status = 200) {
    const res = await fetch('http://127.0.0.1:' + port + '/api/' + route, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    assert.equal(res.status, status, route);
    return res;
  }
  const json = async (...args) => (await request(...args)).json();
  const login = async (username) => (await json('login', null, { username, password: 'Deskflow123!' })).token;
  const [staff, it, admin] = await Promise.all(['personel', 'it', 'admin'].map(login));
  await json('users', admin, {
    username: 'other',
    password: 'Deskflow123!',
    role: 'staff',
    name: 'Other User',
    department: 'Test',
  });
  const other = await login('other');
  await json('events', null, null, 401);
  await json('events', staff, null, 403);
  const stream = async (token) => {
    const response = await request('events', token);
    assert.match(response.headers.get('content-type'), /^text\/event-stream/);
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    assert.equal((await reader.read()).value, ': ready\n\n');
    return reader;
  };
  const readers = await Promise.all([it, admin].map(stream));
  const ticket = { title: 'VPN', description: 'Bağlanamıyorum', category: 'Ağ', priority: 'Normal' };
  const submit = (attachments, status) => json('tickets', staff, { ...ticket, attachments }, status);
  const text = Buffer.from('Hata günlüğü');
  const log = { name: 'Kayıt.log', data: text.toString('base64') };
  const png = {
    name: 'test.PNG',
    data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQj8AAAAASUVORK5CYII=',
  };
  for (const name of [
    '../x.txt',
    'bad.exe',
    'fake.pdf',
    'fake.docx',
    'fake.png',
    'fake.webp',
    'fake.jpg',
    'x\n.txt',
  ]) {
    await submit([log, { ...log, name }], 400);
  }
  await submit([{ ...log, data: 'ab#' }], 400);
  await submit(Array(6).fill(log), 400);
  const big = { name: 'large.txt', data: Buffer.alloc(5 * 1024 * 1024, 'A').toString('base64') };
  await submit([big, big, log], 413);
  await submit([{ ...big, data: 'AAAA' + big.data }], 413);
  assert.equal((await json('state', staff)).tickets.length, 0);
  const { id } = await submit([log, png]);
  for (const reader of readers)
    assert.equal((await reader.read()).value, 'data: ' + JSON.stringify({ id }) + '\n\n');
  const files = (await json('state', staff)).tickets[0].attachments;
  assert.equal(files.length, 2);
  assert.deepEqual(files[0], { id: files[0].id, name: log.name, size: text.length, type: 'text/plain' });
  const route = 'attachments/' + files[0].id;
  await json(route, null, null, 401);
  await json(route, other, null, 404);
  for (const token of [staff, it, admin]) {
    const response = await request(route, token);
    assert.match(response.headers.get('content-disposition'), /^attachment;.*Kay%C4%B1t.log/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), text);
  }
  await json('tickets/' + id + '/claim', it, {});
  await json('logout', it, {});
  assert.equal((await readers[0].read()).done, true);
  await readers[1].cancel();
});
