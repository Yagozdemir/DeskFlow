'use strict';
const { chromium } = require('playwright-core'),
  http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { once } = require('node:events');
async function test() {
  const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname.replace(/^\/DeskFlow\//, '') || 'index.html';
    if (!/^[\w-]+\.(html|css|js|svg)$/.test(name)) return res.writeHead(404).end();
    const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' };
    res.setHeader('Content-Type', mime[name.split('.').pop()] + '; charset=utf-8');
    fs.createReadStream(path.join(__dirname, '..', name))
      .on('error', () => res.writeHead(404).end())
      .pipe(res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let b;
  try {
    const url = process.env.PAGES_TEST_URL || 'http://127.0.0.1:' + server.address().port + '/DeskFlow/';
    b = await chromium.launch({
      executablePath:
        process.env.CHROME_PATH ||
        (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'chromium'),
    });
    const c = await b.newContext({
      viewport: { width: 1366, height: 870 },
      deviceScaleFactor: 0.55,
      reducedMotion: 'reduce',
    });
    const failures = [];
    c.on('request', (req) => {
      if (new URL(req.url()).pathname.includes('/api/')) failures.push(req.url());
    });
    async function login(role) {
      const p = await c.newPage();
      p.setDefaultTimeout(8500);
      p.on('pageerror', (e) => {
        failures.push(e.message);
        console.error(e.message);
      });
      await p.goto(url);
      await p.waitForSelector('#signin input[name=username]');
      assert.equal(await p.locator('#signin select').count(), 0);
      if (process.env.SHOTS && role === 'personel') await p.screenshot({ path: 'work/pageslogin.png' });
      await p.click('[data-demo=' + role + ']');
      await p.click('[data-skip]');
      return p;
    }
    const manual = await c.newPage();
    await manual.goto(url);
    await manual.fill('#signin [name=username]', 'it2');
    await manual.fill('#signin [name=password]', 'wrong');
    await manual.click('#signin .primary');
    await manual.waitForSelector('#toast:not([hidden])');
    await manual.fill('#signin [name=password]', 'Deskflow123!');
    await manual.click('#signin [data-do=eye]');
    assert.equal(await manual.getAttribute('#signin [name=password]', 'type'), 'text');
    await manual.click('#signin .primary');
    await manual.waitForSelector('[data-skip]');
    await manual.close();
    const staff = await login('personel'),
      it = await login('it');
    await staff.click('[data-do=create]');
    await staff.click('#panel [data-category="Ağ ve internet"]');
    for (const k of ['title', 'description', 'location'])
      await staff.fill('#create [name=' + k + ']', k === 'title' ? 'VPN bağlantısı' : 'Test ofisi');
    await staff.setInputFiles('#df-picker', {
      name: 'demo.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('demo'),
    });
    await staff.click('#create .primary');
    await staff.waitForSelector('#list .row');
    await it.click('#list .row');
    await staff.waitForSelector('.view-receipt');
    const download = it.waitForEvent('download');
    await it.locator('#df-saved .df-file-action').first().click();
    assert.equal(fs.readFileSync(await (await download).path(), 'utf8'), 'demo');
    await it.click('[data-do=claim]');
    await it.fill('#message textarea', 'İnceliyorum');
    await it.click('#message .primary');
    await it.waitForSelector('#thread article');
    await it.click('[data-do=resolve]');
    await it.fill('[name=solution]', 'Bağlantı düzeldi');
    await it.click('#resolve .primary');
    await staff.waitForSelector('#list .empty');
    await staff.reload();
    await staff.click('[data-page=closed]');
    await staff.click('#list .row');
    assert.match(await staff.innerText('.solution'), /Bağlantı düzeldi/);
    await staff.click('[data-do=reopen]');
    await staff.waitForSelector('.focus-ticket');
    assert.equal(await staff.locator('.view-receipt').count(), 0);
    const admin = await login('admin');
    await admin.click('[data-page=reports]');
    await admin.waitForSelector('.df-overview');
    await admin.click('[data-page=users]');
    await admin.click('[data-do=add]');
    for (const k of ['name', 'username', 'department']) await admin.fill('#add [name=' + k + ']', 'demo2');
    await admin.click('#add .primary');
    await admin.waitForSelector('#list :text("demo2")');
    assert.deepEqual(failures, []);
    console.log('Pages demo OK');
  } finally {
    await b?.close();
    server.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
