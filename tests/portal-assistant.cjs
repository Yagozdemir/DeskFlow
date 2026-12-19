const { chromium } = require('playwright-core'),
  { spawn } = require('node:child_process'),
  assert = require('node:assert/strict');
const cwd = require('node:path').resolve(__dirname, '..'),
  url = 'http://127.0.0.1:19389/';
const s = spawn(process.execPath, ['server.cjs'], {
  cwd,
  env: { ...process.env, DESKFLOW_MODE: 'demo', DB_PATH: ':memory:', PORT: '19389' },
  windowsHide: true,
});
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    p.setDefaultTimeout(3500);
    const errors = [];
    p.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    await p.goto(url);
    let sent = 0;
    p.on('request', (r) => {
      if (r.url() === url + 'api/tickets') sent++;
    });
    const ask = async (text) => {
      await p.fill('.ask-input input', text);
      await p.press('.ask-input input', 'Enter');
    };
    await p.click('[data-demo=personel]');
    await p.click('[data-skip]');
    await p.click('.ask-launch');
    await ask('VPN çalışmıyor');
    await ask('Düzeldi');
    await ask('2. kat yazıcım çalışmıyor');
    await ask('Düzelmedi, hala E12 hata kodu var');
    await ask('evet');
    await p.waitForSelector('.ask-review');
    assert.equal(sent, 0);
    assert.match(await p.inputValue('.ask-review textarea'), /E12/);
    assert.equal(await p.inputValue('.ask-review [name=location]'), '2. kat');
    await p.selectOption('.ask-review [name=priority]', { index: 2 });
    await p.click('.ask-review .primary');
    await p.waitForSelector('#list .row');
    assert.equal(sent, 1);
    await p.click('.ask-close');
    await p.click('[data-do=logout]');
    await p.click('[data-demo=it]');
    await p.click('[data-skip]');
    await p.click('#list .row');
    assert.match(await p.textContent('#panel'), /E12/);
    assert.deepEqual(errors, []);
    console.log('Ticket flow OK');
  } finally {
    await b.close();
    s.kill();
  }
})();
