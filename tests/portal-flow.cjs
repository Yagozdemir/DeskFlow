'use strict';
const { chromium } = require('playwright-core'),
  { spawn } = require('node:child_process'),
  { once } = require('node:events'),
  assert = require('node:assert/strict');
async function exercise(browser, company) {
  const port = company ? 19394 : 19393,
    url = 'http://127.0.0.1:' + port + '/';
  const child = spawn(process.execPath, [require.resolve('../server.cjs')], {
    env: {
      ...process.env,
      DB_PATH: ':memory:',
      DESKFLOW_MODE: company ? 'company' : 'demo',
      DESKFLOW_ADMIN_PASSWORD: 'local-test-only',
      PORT: String(port),
    },
    windowsHide: true,
  });
  child.stderr.pipe(process.stderr);
  const errors = [];
  const p = await browser.newPage({ viewport: { width: 1360, height: 900 }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(5500);
  p.on('pageerror', (e) => errors.push(e.message));
  const click = (sel) => p.locator(sel).first().click(),
    close = () => click('[data-do=dismiss]');
  try {
    await once(child.stdout, 'data');
    await p.goto(url);
    await p.waitForSelector('#signin');
    if (company) {
      assert.equal(await p.locator('[data-demo]').count(), 0);
      await p.fill('[name=username]', 'admin');
      await p.fill('[name=password]', 'local-test-only');
      await click('#signin .primary');
      await click('[data-skip]');
      await p.waitForSelector('.metrics');
      assert.equal(await p.locator('[data-do=preview]').count(), 0);
      assert.deepEqual(errors, []);
      return;
    }
    const post = async (path, token, data) => {
      const r = await fetch(url + 'api/' + path, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      assert(r.ok, path);
      return r.json();
    };
    const staff = (await post('login', '', { demo: 'personel' })).token;
    await click('[data-demo=it]');
    await click('[data-skip]');
    await p.waitForSelector('.metrics');
    for (let i = 1; i <= 21; i++)
      await post('tickets', staff, {
        title: 'Yazıcı ' + i,
        description: 'Kağıt sıkıştı',
        category: 'Donanım',
        location: 'Kat 3',
        priority: i === 21 ? 'İşimi engelliyor' : 'Normal',
      });
    await p.waitForFunction(() => document.querySelector('#unread-count')?.textContent === '21');
    assert.equal(await p.locator('#list .row').count(), 20);
    assert.equal(await p.locator('#list .row').first().getAttribute('data-id'), '21');
    await click('[data-do=more]');
    assert.equal(await p.locator('#list .row').count(), 21);
    await click('[data-do=updates]');
    assert.equal(await p.locator('#activity .feed-entry').count(), 21);
    await click('#activity [data-id="1"]');
    await close();
    assert.equal(await p.textContent('#unread-count'), '20');
    await click('[data-do=updates]');
    await click('[data-do=read-all]');
    await close();
    await p.fill('#search', 'deniz kaya');
    assert.equal(await p.locator('#list .row').count(), 20);
    await click('[data-take="21"]');
    await p.waitForSelector('#message');
    await p.fill('#message textarea', 'Herkese açık');
    await click('[data-note="1"]');
    await p.fill('#private-note textarea', 'Özel metin');
    await click('details:has(#assign) summary');
    await p.focus('#private-note textarea');
    await post('tickets/21/message', staff, { text: 'Yeni mesaj' });
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await p.waitForSelector('#thread article');
    assert.equal(await p.evaluate(() => document.activeElement.value), 'Özel metin');
    assert(await p.isVisible('#assign'));
    await click('#private-note .primary');
    await p.waitForSelector('#thread .note');
    assert.equal(await p.locator('#thread article').count(), 2);
    await click('[data-do=wait]');
    await p.selectOption('[name=waitingReason]', 'Parça');
    await p.fill('[name=reminderDate]', '2024-01-01');
    await click('#wait .primary');
    await p.waitForSelector('#panel .follow.due');
    await click('[data-do=resolve]');
    assert.match(await p.textContent('.ticket-context'), /Deniz Kaya/);
    await p.fill('[name=solution]', 'Kağıt çıkarıldı');
    await click('#resolve .primary');
    await p.waitForSelector('#list .closed');
    await click('#list .row');
    assert.equal((await p.textContent('#panel')).split('Kağıt çıkarıldı').length, 2);
    await close();
    await click('[data-do=logout]');
    await click('[data-demo=personel]');
    await click('[data-skip]');
    await click('[data-page=closed]');
    await click('#list .row');
    assert(!(await p.textContent('#panel')).includes('Özel metin'));
    assert.match(await p.textContent('#panel .view-receipt'), /IT görüntüledi.*Ece Aydın/);
    await click('[data-do=reopen]');
    await p.waitForSelector('.focus-ticket');
    await click('[data-do=create]');
    await click('#panel [data-category]');
    await p.fill('[name=title]', 'Taslak');
    await close();
    await click('[data-do=create]');
    await click('[data-do=confirm-new]');
    await click('[data-do=discard]');
    await click('#panel [data-category]');
    assert.equal(await p.inputValue('[name=title]'), '');
    await close();
    await click('[data-do=logout]');
    await click('[data-demo=admin]');
    await click('[data-skip]');
    await click('[data-page=users]');
    await click('[data-account="2"]');
    await p.fill('#edit-user [name=department]', 'Merkez');
    await click('#edit-user .primary');
    await p.waitForSelector('li:has-text("Merkez")');
    await click('[data-page=reports]');
    await p.waitForSelector('.df-report-kpis');
    assert.match(await p.textContent('.df-report-kpis'), /%100/);
    await click('[data-do=logout]');
    const returning = await browser.newPage({ reducedMotion: 'reduce' });
    returning.setDefaultTimeout(5500);
    try {
      await returning.goto(url);
      await returning.click('[data-demo=admin]');
      await returning.waitForSelector('.metrics');
      assert.equal(await returning.locator('.tour-card').count(), 0);
      await returning.click('.rail-help');
      await returning.getByRole('button', { name: 'Rehberi atla' }).click();
      await returning.waitForSelector('.tour-card', { state: 'detached' });
    } finally {
      await returning.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
    child.kill();
    if (errors.length) console.error(errors);
  }
}
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });
  try {
    await exercise(b, true);
    await exercise(b, false);
    console.log('Portal flow OK');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
