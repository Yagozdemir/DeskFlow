const { chromium } = require('playwright-core'),
  { spawn } = require('node:child_process'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const cwd = path.resolve(__dirname, '..');
const s = spawn(process.execPath, ['server.cjs'], {
  cwd,
  env: { ...process.env, DB_PATH: ':memory:', PORT: '19898' },
  windowsHide: true,
});
s.stderr.pipe(process.stderr);
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });
  try {
    const errors = [];
    const open = async (role) => {
      const p = await browser.newPage({
        viewport: { width: 1360, height: 920 },
        deviceScaleFactor: 0.7,
        acceptDownloads: true,
      });
      p.setDefaultTimeout(4300);
      p.on('pageerror', (e) => errors.push(e.message));
      await p.addInitScript(() => {
        window.notes = [];
        window.peaks = [];
        const old = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (...args) {
          notes.push([this.frequency.value, this.context.state]);
          return old.call(this, ...args);
        };
        const connect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (to, ...args) {
          if (to instanceof AudioDestinationNode) {
            const a = this.context.createAnalyser();
            a.fftSize = 16384;
            connect.call(this, a);
            const sample = new Float32Array(a.fftSize);
            setTimeout(() => {
              a.getFloatTimeDomainData(sample);
              peaks.push(Math.max(...sample));
            }, 330);
          }
          return connect.call(this, to, ...args);
        };
      });
      await p.goto('http://127.0.0.1:19898');
      await p.click('[data-demo=' + role + ']');
      await p.click('[data-skip]');
      await p.waitForSelector('nav');
      return p;
    };
    const it = await open('it'),
      staff = await open('personel');
    assert.equal(await staff.locator('.sound-btn').count(), 0);
    await it.click('[data-do=updates]');
    await it.waitForSelector('[data-mode="on"]');
    await it.click('[data-feed=settings]');
    await it.waitForFunction(() => document.querySelector('#stream-status').textContent.includes('Anlık'));

    await it.click('[data-do=dismiss]');
    const create = async (title) => {
      await staff.click('[data-do=create]');
      await staff.click('#panel [data-category="Ağ ve internet"]');
      for (const k of ['title', 'location', 'description'])
        await staff.fill('[name=' + k + ']', k === 'title' ? title : 'Muhasebe / 2. kat');
    };
    await create('VPN hatası');
    const txt = { name: 'İşlem kaydı.log', buffer: Buffer.from('Hata 12'), mimeType: 'text/plain' };
    await staff.setInputFiles('#df-picker', [txt, { ...txt, name: 'test.exe' }]);
    await staff.waitForSelector('#df-upload-error:not(:empty)');
    await staff.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 300;
      c.height = 160;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#6b38dc';
      ctx.fillRect(0, 0, 300, 160);
      ctx.fillStyle = 'white';
      ctx.font = '20px sans-serif';
      ctx.fillText('VPN bağlantısı kesildi', 32, 78);
      const blob = await new Promise((r) => c.toBlob(r));
      const dt = new DataTransfer();
      dt.items.add(new File([blob], 'Ekran görüntüsü.png', { type: 'image/png' }));
      document
        .querySelector('[name=description]')
        .dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      const dt2 = new DataTransfer();
      dt2.items.add(new File(['Kayıt'], 'rapor.txt', { type: 'text/plain' }));
      document
        .querySelector('#df-zone')
        .dispatchEvent(new DragEvent('drop', { dataTransfer: dt2, bubbles: true, cancelable: true }));
    });
    assert.equal(await staff.locator('#df-pending .df-file').count(), 3);
    await staff.locator('#df-pending .df-file-action').last().click();
    await staff.click('.impact-2 input');
    await staff.click('.edit-category');
    await staff.click('#panel [data-category="Yazılım"]');
    assert.equal(await staff.inputValue('[name=title]'), 'VPN hatası');
    assert.equal(await staff.inputValue('[name=priority]:checked'), 'İşimi engelliyor');
    await staff.waitForSelector('.df-thumb:enabled');
    await staff.click('[data-do=dismiss]');
    await staff.click('[data-do=create]');
    await staff.click('[data-do=continue]');
    assert.equal(await staff.locator('#df-pending .df-file').count(), 2);
    await staff.locator('#df-pending').scrollIntoViewIfNeeded();
    const start = Date.now();
    await staff.click('#create .primary');
    await it.waitForSelector('.row.unread');
    console.log('alert latency ms', Date.now() - start);
    await it.waitForFunction(() => window.peaks.length >= 2);
    assert(
      await it.evaluate(
        () => notes.length === 2 && notes.every((n) => n[1] === 'running') && peaks.some((n) => n > 0.001),
      ),
    );
    await it.click('.notice-open');
    await it.waitForSelector('#df-saved .df-thumb:enabled');
    await it.click('#df-saved .df-thumb');
    await it.waitForSelector('.df-enlarged');
    await it.click('.expand-image');
    await it.click('#image-viewer .zoom');
    await it.click('.exit-image');
    const download = it.waitForEvent('download');
    await it.locator('#df-saved .df-file-action').first().click();
    const f = await download;
    assert.equal(f.suggestedFilename(), txt.name);
    assert.equal(fs.readFileSync(await f.path(), 'utf8'), 'Hata 12');
    for (const width of [320, 390, 768, 850, 1400]) {
      await it.setViewportSize({ width, height: 880 });
      assert(
        await it.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth,
        ),
        'overflow ' + width,
      );
    }
    await it.click('[data-do=dismiss]');
    await it.click('[data-do=updates]');
    await it.click('.sound-btn');
    await it.click('[data-do=dismiss]');
    await create('E-posta');
    await staff.click('#create .primary');
    await it.waitForSelector('.row.unread');
    assert.equal(await it.evaluate(() => notes.length), 2);
    await it.reload();
    await it.click('[data-do=updates]');
    await it.waitForSelector('[data-mode=off]');
    assert.equal(await it.evaluate(() => notes.length), 0);
    await it.click('[data-feed=settings]');
    await it.selectOption('#audio-tone', 'pulse');
    await it.click('#test-tone');
    await it.waitForFunction(() => notes.length === 3);
    assert.deepEqual(errors, []);
    console.log('ALL OK');
  } finally {
    await browser.close();
    s.kill();
  }
})().catch((e) => {
  console.error(e);
  s.kill();
  process.exitCode = 1;
});
