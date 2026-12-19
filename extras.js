'use strict';
// Audio is synthesized locally. Only a user gesture may unlock playback.
function createAlerts({ show, icon, notify, refresh, getState, getToken }) {
  const $ = (s) => document.querySelector(s);
  const title = document.title;
  const tones = {
    glass: ['Kristal', [659.25, 987.77]],
    soft: ['Yumuşak', [440, 554.37]],
    pulse: ['Üç nota', [523.25, 659.25, 783.99]],
  };
  let context,
    stream,
    retry,
    connected = false,
    preferences,
    account,
    known = new Set(),
    unread = new Set();
  const key = () => 'deskflow.alerts.' + account;
  const allowed = () => getState()?.user && getState().user.role !== 'staff';
  const readPrefs = () => {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(key())) || {};
    } catch {}
    return {
      tone: Object.hasOwn(tones, saved.tone) ? saved.tone : 'glass',
      enabled: saved.enabled !== false,
      volume: Number.isFinite(saved.volume) ? Math.max(1, Math.min(100, saved.volume)) : 54,
    };
  };
  const ready = () => context?.state === 'running';
  function unlock() {
    try {
      if (!context || context.state === 'closed') {
        context = new AudioContext();
        context.onstatechange = paint;
      }
      if (!ready()) context.resume().catch(paint);
    } catch {
      paint();
    }
  }
  const gesture = () => {
    if (allowed() && preferences?.enabled && !ready()) unlock();
  };
  document.addEventListener('click', gesture, true);
  document.addEventListener('keydown', gesture, true);
  function play() {
    if (!ready()) return false;
    const now = context.currentTime;
    tones[preferences.tone][1].forEach((hz, i) => {
      const start = now + 0.015 + i * 0.145;
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = hz;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(preferences.volume * 0.0019, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
      oscillator.connect(gain).connect(context.destination);
      oscillator.onended = () => {
        gain.disconnect();
        oscillator.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start + 0.52);
    });
    return true;
  }
  const soundLabel = () => (!preferences.enabled ? 'Ses kapalı' : ready() ? 'Ses açık' : 'Sesi etkinleştir');
  function paint() {
    if (!account) return;
    const b = $('[data-do="sound"]');
    if (b) {
      b.dataset.mode = !preferences.enabled ? 'off' : ready() ? 'on' : 'pending';
      b.title = preferences.enabled?'Sessize al':'Sesi aç';
      b.setAttribute('aria-label', b.title);
      b.innerHTML = icon(preferences.enabled ? 'speaker' : 'mute') + '<span>' + soundLabel() + '</span>';
    }
    const label = $('#audio-status');
    if (label)
      label.textContent = !preferences.enabled
        ? 'Yeni taleplerde yalnızca görsel bildirim alırsın.'
        : ready()
          ? 'Yeni talep geldiğinde bu sekmede ses çalar.'
          : 'Tarayıcı sesi bekletiyor. Etkinleştirmek için sesi dene.';
    const live = $('#stream-status');
    if (live) live.textContent = connected ? 'Anlık bağlantı açık' : 'Düzenli olarak kontrol ediliyor';
    const count = $('#unread-count');
    if (count) {
      count.textContent = unread.size || '';
      count.hidden = !unread.size;
    }
    document.title = (unread.size ? '(' + unread.size + ') ' : '') + title;
  }
  function actions() {
    if (!allowed()) return '';
    return '<button type="button" data-do="sound" class="sound-btn" aria-label="Bildirim ayarları"></button>';
  }
  function save() {
    localStorage.setItem(key(), JSON.stringify(preferences));
    paint();
  }
  function settings(tabs="") {
    if (!allowed()) return;
    show(
      'Bildirimler',tabs+`<section class="audio-card">
      <div class="audio-line"><div class="audio-symbol">${icon('speaker')}</div><div><h2>Yeni talep sesi</h2><small id="stream-status"></small></div>
      <label class="switch"><input id="audio-on" type="checkbox" role="switch" aria-label="Yeni talep sesi" ${preferences.enabled ? 'checked' : ''}><span></span></label></div>
      <p id="audio-status"></p>
      <label>Bildirim tonu<select id="audio-tone">${Object.entries(tones)
        .map(
          ([k, [label]]) => `<option value="${k}" ${k === preferences.tone ? 'selected' : ''}>${label}</option>`,
        )
        .join('')}</select></label>
      <label>Ses seviyesi <output id="audio-level">%${preferences.volume}</output><input type="range" min="1" max="100" value="${preferences.volume}" id="audio-volume"></label>
      <button type="button" id="test-tone" class="primary">${icon('play')} Sesi dene</button>
      <small>Tercihlerin bu tarayıcıda saklanır. Deneme sesi, bildirimler kapalıyken de çalar.</small>
    </section>
    <div class="sound-note">${icon('bell')}<p>Panel açıkken yeni talepleri izleriz. Sekme uykuya geçerse veya tarayıcı sesi engellerse bildirim gecikebilir.</p></div>`,
    );
    paint();
    $('#audio-on').onchange = (e) => {
      preferences.enabled = e.target.checked;
      if (preferences.enabled) unlock();
      save();
    };
    $('#audio-volume').oninput = (e) => {
      preferences.volume = Number(e.target.value);
      $('#audio-level').textContent = '%' + preferences.volume;
      save();
    };
    $('#audio-tone').onchange = (e) => {
      preferences.tone = e.target.value;
      save();
    };
    $('#test-tone').onclick = async (e) => {
      const b = e.currentTarget;
      unlock();
      if (context && !ready())
        await Promise.race([context.resume().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 500))]);
      if (!play()) return notify('Tarayıcı sesi başlatamadı. Sekmenin ses iznini kontrol et.');
      b.classList.remove('playing');
      void b.offsetWidth;
      b.classList.add('playing');
    };
  }

  let noticeTimer;
  function hideNotice() {
    clearTimeout(noticeTimer);
    $('#new-ticket')?.remove();
  }
  function announce(t, count) {
    hideNotice();
    if ($('#panel').open) {
      notify('Yeni talep · ' + t.title);
      return;
    }
    const card = document.createElement('div');
    card.id = 'new-ticket';
    card.setAttribute('role', 'status');
    card.innerHTML =
      '<button type="button" class="notice-open"><span>' +
      icon('bell') +
      '</span><span><small></small><strong></strong><em></em></span>' +
      icon('arrow') +
      '</button><button type="button" class="notice-hide" aria-label="Bildirimi kapat">' +
      icon('close') +
      '</button>';
    card.querySelector('small').textContent =
      (count > 1 ? count + ' yeni talep' : 'Yeni talep') + ' · #DF-' + String(t.id).padStart(4, '0');
    card.querySelector('strong').textContent = t.title;
    card.querySelector('em').textContent = t.category + ' · ' + t.priority;
    card.querySelector('.notice-open').dataset.id = t.id;
    card.querySelector('.notice-hide').onclick = hideNotice;
    card.addEventListener('mouseenter', () => clearTimeout(noticeTimer));
    card.addEventListener('focusin', () => clearTimeout(noticeTimer));
    card.addEventListener('mouseleave', () => {
      noticeTimer = setTimeout(hideNotice, 2800);
    });
    document.body.append(card);
    noticeTimer = setTimeout(hideNotice, 9000);
  }
  function stop() {
    hideNotice();
    clearTimeout(retry);
    stream?.abort();
    stream = null;
    connected = false;
    account = null;
    known.clear();knownEvents.clear();
    unread.clear();
    document.title = title;
    if (context) {
      context.close().catch(() => {});
      context = null;
    }
  }
  async function connect() {
    if (window.deskFlowDemo) return;
    if (!allowed()) return;
    const controller = (stream = new AbortController());
    try {
      const response = await fetch('/api/events', {
        headers: { Authorization: 'Bearer ' + getToken() },
        signal: controller.signal,
      });
      if (!response.ok || !response.body) throw Error('stream');
      connected = true;
      paint();
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      while (!controller.signal.aborted) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const chunks = buffer.split(/\r?\n\r?\n/);
        buffer = chunks.pop();
        if (chunks.some((c) => /^data:/m.test(c))) await refresh();
      }
    } catch {
      /* Polling remains available when the stream is interrupted. */
    } finally {
      if (stream === controller) {
        controller.abort();
        connected = false;
        paint();
        retry = setTimeout(connect, 6000);
      }
    }
  }
  function sync() {
    const {user,tickets} = getState();
    if (!account) {
      account = user.id;
      preferences = readPrefs();
      known = new Set(tickets.map((t) => t.id));
try{unread=new Set(JSON.parse(localStorage.getItem(key()+'.unread')||'[]').filter(id=>known.has(id)))}catch{unread=new Set()}
      for(const t of tickets)knownEvents.set(t.id,t.events?.at(-1)?.id);
connect();return;
    }
    const additions = tickets.filter((t) => !known.has(t.id));
    for (const t of additions) {
      known.add(t.id);if(t.ownerId!==user.id) unread.add(t.id);
    }
    for(const t of tickets){
 const last=t.events?.at(-1);
 if(last&&knownEvents.has(t.id)&&knownEvents.get(t.id)!==last.id&&last.userId!==user.id)unread.add(t.id);
 knownEvents.set(t.id,last?.id)
}
persistUnread();
if (!additions.length||!allowed()) return;
    const latest = additions[0];
    announce(latest, additions.length);
    if (preferences.enabled && ready()) {
      const storageKey = key() + '.played';
      const maxId = latest.createdAt + '-' + latest.id;
      const owner = account;
      const once = () => {
        if (owner !== account || !preferences.enabled || localStorage.getItem(storageKey) === maxId) return;
        if (play()) localStorage.setItem(storageKey, maxId);
      };
      if (navigator.locks) navigator.locks.request(storageKey, once).catch(once);
      else once();
    }
    return true;
  }
  const knownEvents=new Map();
function persistUnread(){localStorage.setItem(key()+'.unread',JSON.stringify([...unread]))}
function mark(id) {
    hideNotice();
    if (id) unread.delete(id);
    else unread.clear();persistUnread();
    paint();
  }
  window.addEventListener('storage', (e) => {
    if (account && e.key === key()) {
      preferences = readPrefs();
      paint();
    }
  });
  return {
    hideNotice,
    actions,
    paint,
    settings,
toggle(){if(!allowed())return;preferences.enabled=!preferences.enabled;if(preferences.enabled)unlock();save()},
    sync,
    stop,
    unlock,
    mark,
    isNew: (id) => unread.has(id),
    get connected() {
      return connected;
    },
  };
}

function startNightScene(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return () => {};
  const banner = canvas.classList.contains('sky-strip');
  const tau = 2 * Math.PI;
  let W, H, X, Y, R, scale, sky, orb, land, points, seed, observer;
  let stopped = false;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function layer(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const g = c.getContext('2d');
    g.scale(scale, scale);
    return g;
  }
  function gradient(g, a, b, c, d, colors) {
    const f = g.createLinearGradient(a, b, c, d);
    colors.forEach(([t, col]) => f.addColorStop(t, col));
    return f;
  }
  function glow(g, u, v, r, color, squash = 1) {
    g.save();
    g.translate(u, v);
    g.scale(1, squash);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    f.addColorStop(0, color);
    f.addColorStop(1, color.slice(0, 7) + '00');
    g.fillStyle = f;
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
  }
  function backdrop() {
    const g = layer(W, H);
    g.fillStyle = gradient(g, 0, 0, 0, H, [
      [0, '#02102c'],
      [0.19, '#082452'],
      [0.39, '#008ac4'],
      [0.54, '#88eeff'],
      [0.635, '#7befff'],
      [0.73, '#007ea7'],
      [1, '#001f2e'],
    ]);
    g.fillRect(0, 0, W, H);
    glow(g, W * 0.35, H * 0.62, W * 0.35, '#7befffba', 0.26);
    glow(g, W * 0.07, H * 0.35, W * 0.47, '#7befff6a', 0.8);
    glow(g, W * 0.56, H * 0.22, W * 0.4, '#7befff62', 0.7);
    g.globalCompositeOperation = 'screen';
    for (let j = 0; j < (banner ? 55 : 330); j++) {
      const q = rand(),
        h = 0.43 - 0.44 * q + 0.08 * Math.sin(q * 7) + 0.15 * (rand() - rand());
      glow(
        g,
        q * W,
        h * H,
        (0.013 + rand() * 0.093) * W,
        rand() < 0.5 ? '#7befff1a' : '#7befff10',
        0.18 + rand() * 0.5,
      );
    }
    for (let j = 0; j < (banner ? 0 : 3); j++) {
      for (let i = 0; i < 510; i++) {
        const f = i / 510;
        g.beginPath();
        g.moveTo(-0.02 * W, (0.38 + 0.065 * j + 0.15 * f) * H);
        g.bezierCurveTo(
          0.23 * W,
          (0.49 + 0.09 * f) * H,
          0.47 * W,
          (0.05 + 0.46 * f) * H,
          0.72 * W,
          (-0.14 + j * 0.07 + 0.15 * f) * H,
        );
        g.strokeStyle = 'rgba(0,194,255,' + (0.001 + 0.008 * Math.sin(Math.PI * f) ** 5) + ')';
        g.lineWidth = 2;
        g.stroke();
      }
    }
    points = [];
    for (let i = 0; i < Math.min(3400, (W * H) / 380); i++) {
      const a = rand() * W,
        b = rand() * H * 0.59,
        c = rand() ** 7;
      g.globalAlpha = (0.15 + rand() * 0.76) * (1 - b / H);
      g.fillStyle = '#e6fcff';
      g.beginPath();
      g.arc(a, b, 0.25 + c * 0.87, 0, tau);
      g.fill();
      if (c > 0.79) {
        glow(g, a, b, 6, '#e6fcff77');
        points.push([a, b, rand() * tau]);
      }
    }
    g.globalAlpha = 1;
    glow(g, X, Y, R * 1.75, '#7befff99');
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 115; i++) {
      const a = rand() * W,
        b = (0.465 + rand() * 0.17) * H,
        r = W * (0.003 + 0.095 * rand() ** 3);
      glow(g, a, b, r, '#e6fcff38', 0.017 + rand() * 0.065);
    }
    return g.canvas;
  }
  function planet() {
    const g = layer(R * 4.6, R * 3.3);
    g.translate(R * 2.3, R * 1.65);
    g.scale(R, R);
    g.rotate(-0.29);
    glow(g, 0, 0, 1.4, '#e6fcffbc');
    function ring(front) {
      const a = front ? 0 : Math.PI,
        b = a + Math.PI;
      for (let i = 0; i < 135; i++) {
        const r = 1.19 + i * 0.0065;
        const band = (r > 1.7 && r < 1.78) || r < 1.27 ? 0.11 : r > 1.88 ? 0.24 : 0.76;
        g.beginPath();
        g.ellipse(0, 0, r, r * 0.196, 0, a, b);
        g.lineWidth = 0.0024;
        g.globalAlpha = band * (0.22 + 0.78 * rand());
        g.strokeStyle = front ? '#e6fcff' : '#e6fcff';
        g.stroke();
      }
      g.globalAlpha = 1;
      for (const r of [1.29, 1.56, 1.68, 1.8, 2.13]) {
        g.beginPath();
        g.ellipse(0, 0, r, r * 0.196, 0, a, b);
        g.lineWidth = 0.003;
        g.strokeStyle = '#e6fcffad';
        g.stroke();
      }
    }
    ring(false);
    g.save();
    g.beginPath();
    g.arc(0, 0, 1, 0, tau);
    g.clip();
    g.fillStyle = gradient(g, -0.89, -0.55, 0.73, 0.71, [
      [0, '#e6fcff'],
      [0.08, '#e6fcff'],
      [0.26, '#7befff'],
      [0.5, '#00c2ff'],
      [0.75, '#007ea7'],
      [1, '#003e5c'],
    ]);
    g.fillRect(-1, -1, 2, 2);
    for (let i = 0; i < (banner ? 145 : 590); i++) {
      const offset = rand() * 2.4 - 1.35;
      const p = rand() * 2 - 1;
      const len = 0.03 + rand() ** 2 * 2;
      g.beginPath();
      for (let k = 0; k <= 50; k++) {
        const a = p + (k / 50) * len;
        const b =
          offset +
          0.15 * (1 - a * a) +
          0.011 * Math.sin(a * 12 + offset * 14) +
          0.005 * Math.sin(a * 27 + offset * 18);
        g.lineTo(a, b);
      }
      g.lineWidth = 0.001 + 0.029 * rand() ** 4;
      g.strokeStyle = rand() < 0.52 ? '#003e5c18' : '#e6fcff1a';
      g.stroke();
    }
    const shade = g.createRadialGradient(0.43, 0.48, 0.2, 0.4, 0.47, 1.65);
    shade.addColorStop(0, '#003e5cc9');
    shade.addColorStop(0.55, '#003e5c97');
    shade.addColorStop(0.8, '#003e5c11');
    shade.addColorStop(1, '#e6fcff44');
    g.fillStyle = shade;
    g.fillRect(-1, -1, 2, 2);
    const edge = g.createRadialGradient(0, 0, 0.81, 0, 0, 1);
    edge.addColorStop(0, '#7befff00');
    edge.addColorStop(0.89, '#7befff40');
    edge.addColorStop(1, '#e6fcffdb');
    g.fillStyle = edge;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
    ring(true);
    glow(g, -1.64, 0.32, 0.19, '#e6fcffb0');
    glow(g, -1.64, 0.32, 0.32, '#e6fcffcc', 0.032);
    return g.canvas;
  }
  function mountain() {
    const g = layer(W + 64, H + 38);
    g.translate(32, 16);
    function tree(a, b, h) {
      g.beginPath();
      g.moveTo(a, b - h);
      for (const dir of [-1, 1]) {
        g.moveTo(a, b - h);
        for (let i = 1; i <= 14; i++) {
          const f = i / 14;
          g.lineTo(a + dir * (0.04 + 0.1 * f) * h * (0.65 + 0.45 * rand()), b - h * (1 - f));
          g.lineTo(a + dir * 0.026 * h, b - h * (1 - f + 0.042));
        }
        g.lineTo(a, b + 1);
        g.closePath();
      }
      g.fill();
    }
    const palette = ['#47c5e8','#158fbf','#15649b','#0b497e','#0b395e','#092643','#041a31'];
    for (let k = 0; k < 7; k++) {
      const coords = [];
      const ridge = (a, b, c, d, n) => {
        if (n <= 0) {
          coords.push([a, b]);
          return;
        }
        const m = (a + c) / 2,
          h = (b + d) / 2 + (rand() - 0.5) * Math.min(H * 0.15, (c - a) * 0.38);
        ridge(a, b, m, h, n - 1);
        ridge(m, h, c, d, n - 1);
      };
      let a = -40,
        b = H * (0.48 + k * 0.052);
      while (a < W + 40) {
        const c = a + W * (0.07 + 0.1 * rand());
        const h = H * (0.573 + k * 0.051 + 0.11 * (rand() - 0.5) - Math.min(0.17, Math.abs(c / W - 0.33) * 0.51));
        ridge(a, b, c, h, 7);
        a = c;
        b = h;
      }
      g.beginPath();
      g.moveTo(-40, H + 35);
      for (const p of coords) g.lineTo(...p);
      g.lineTo(W + 40, H + 35);
      g.closePath();
      g.fillStyle = gradient(g, 0, H * 0.49, 0, H, [
        [0, palette[k]],
        [1, '#001f2e'],
      ]);
      g.fill();
      if(k<4 && !banner){
        g.save();
        g.clip();
        for(let n=0;n<coords.length;n+=7){
          const [sx,sy]=coords[n];
          const [nx,ny]=coords[Math.min(n+6,coords.length-1)];
          if(ny>=sy)continue;
          g.fillStyle=gradient(g,sx,sy,sx,sy+H*.08,[[0,'#adf7ff3b'],[1,'#69d8ff00']]);
          g.beginPath();g.moveTo(sx,sy);g.lineTo(nx,ny);g.lineTo(sx-H*.068,sy+H*.085);g.fill();
        }
        g.restore();
      }
      if (k >= 3) {
        let prev = -50;
        for (const [u, v] of coords) {
          if (u - prev < (k - 2) * 1.2) continue;
          prev = u;
          tree(u, v + 6, 7 + rand() ** 2 * (k - 2) ** 2 * 5);
        }
      }
    }
    g.fillStyle = gradient(g, 0, H * 0.52, 0, H, [
      [0, '#001f2e00'],
      [0.44, '#001f2eac'],
      [1, '#001f2eff'],
    ]);
    g.fillRect(-36, 0, W + 72, H + 30);
    return g.canvas;
  }
  function resize() {
    if (stopped || (W === canvas.clientWidth && H === canvas.clientHeight)) return;
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    seed = 754321;
    scale = Math.min(devicePixelRatio || 1, 1.65, 2500 / Math.max(W, H));
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    const mobile = W < 850 && !banner;
    X = W * (mobile ? 0.5 : 0.31);
    Y = H * (mobile ? 0.15 : 0.34);
    R = Math.min(W * (mobile ? 0.218 : 0.146), H * (mobile ? 0.11 : 0.224));
    if (banner) {
      X = W * (W < 550 ? 0.86 : canvas.closest('.operations') ? 0.56 : 0.66);
      Y = H * 0.38;
      R = Math.min(W * 0.088, H * 0.34);
    }
    sky = backdrop();
    orb = planet();
    land = mountain();
    draw();
  }
const host=canvas.parentElement;
  const pilot=host.querySelector('.pilot');
  const layers=document.createElement('div');
  layers.className='sky-depth';
  layers.setAttribute('aria-hidden','true');
  canvas.after(layers);
  function draw(){
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.drawImage(sky,0,0,W,H);
    const shade=gradient(ctx,0,0,0,H*.52,[[0,'#020e2ee6'],[.5,'#091b5580'],[1,'#00225100']]);
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,W,H*.52);
    // Curtains of light above the horizon. Each band is baked once at viewport size.
    ctx.save();
    ctx.globalCompositeOperation='screen';
    for(let k=0;k<2;k++){
      const step=Math.max(1,W/1550);
      for(let a=0;a<W;a+=step){
        const t=a/W, wave=.072*Math.sin(t*12+k*.9)+.021*Math.sin(t*30+k);
        const base=H*(.39-.32*t+wave+k*.06);
        const reach=H*(.18+.11*Math.sin(t*14+k)**2);
        const color=k?'#32ffe0':'#5796ff';
        ctx.globalAlpha=(.3+.4*rand())*(.28+.61*Math.sin(9*t+1+k)**2);
        ctx.fillStyle=gradient(ctx,a,base-reach,a,base+H*.05,[[0,color+'00'],[.62,color+'4b'],[.8,color+'a6'],[1,color+'00']]);
        ctx.fillRect(a,base-reach,step+.3,reach+H*.05);
      }
    }
    ctx.restore();
    glow(ctx,X-R*.63,Y-R*.68,R*1.35,'#6beaff99');
    // A second, small moon lit by the same source as the main planet.
    if(!banner&&W>850){
      const a=X+R*1.7,b=Y-R*.84,r=R*.135;
      glow(ctx,a,b,r*2.5,'#83e5ff55');
      const moon=ctx.createRadialGradient(a-r*.7,b-r*.78,0,a,b,r*1.15);
      [[0,'#ffffff'],[.12,'#b8f6ff'],[.4,'#51b7e4'],[.65,'#1a5988'],[1,'#0c2a56']].forEach(([t,c])=>moon.addColorStop(t,c));
      ctx.fillStyle=moon;ctx.beginPath();ctx.arc(a,b,r,0,tau);ctx.fill();
    }
    const lights=document.createElement('div');
    lights.className='sky-lights';
    const motes=document.createElement('div');
    motes.className='forest-lights';
    for(const [a,b,p] of points.slice(0,22)){
      const spark=document.createElement('i');
      spark.style.cssText=`left:${a/W*100}%;top:${b/H*100}%;animation-delay:-${p}s`;
      lights.append(spark)
    }
    for(let i=0;i<(banner?12:20);i++){
      const spark=document.createElement('i');
      spark.style.cssText=`left:${rand()*100}%;top:${55+rand()*40}%;animation-delay:-${rand()*8}s;animation-duration:${5+rand()*6}s`;
      motes.append(spark)
    }
    orb.className='sky-world';
    orb.style.cssText=`width:${R*4.6}px;height:${R*3.3}px;left:${X-2.3*R}px;top:${Y-1.65*R}px`;
    land.className='sky-range';
    land.style.cssText=`width:${W+64}px;height:${H+38}px;left:-32px;top:-16px`;
    layers.replaceChildren(lights,orb,land,motes);
    if(!banner){
      const route=document.createElementNS('http://www.w3.org/2000/svg','svg');
      route.classList.add('sky-route');
      route.setAttribute('viewBox','0 0 1000 600');
      route.setAttribute('preserveAspectRatio','none');
      const path=W<850?'M-20 123 Q315 194 740 102':'M-30 380 C205 215 80 471 500 270';
      route.innerHTML=`<path d="${path}" pathLength="1"/><path d="${path}" pathLength="1"/>`;
      layers.append(route)
    }
    sky=null;
  }
  function pointer(e){
    if(!orb||canvas.dataset.paused==='true'||e.pointerType!=='mouse')return;
    const dx=e.clientX/innerWidth*2-1,dy=e.clientY/innerHeight*2-1;
    orb.style.translate=`${dx*11}px ${dy*7}px`;
    land.style.translate=`${-dx*10}px ${-dy*6}px`;
    if(pilot)pilot.style.translate=`${dx*16}px ${dy*12}px`
  }
  function dispose(){
    stopped=true;
    observer?.disconnect();
    window.removeEventListener('pointermove',pointer);
    layers.remove();
    sky=orb=land=null
  }
  window.addEventListener('pointermove',pointer,{passive:true});
  observer=new ResizeObserver(resize);
  observer.observe(canvas);
  return dispose;
}

function categoryArt(index, prefix) {
  const id = prefix + '-tile-' + index;
  const [light, mid, dark, deep] = [
    ['#e6fcff', '#7befff', '#00c2ff', '#003e5c'],
    ['#e6fcff', '#7befff', '#00c2ff', '#007ea7'],
    ['#e6fcff', '#00c2ff', '#007ea7', '#003e5c'],
    ['#e6fcff', '#7befff', '#00c2ff', '#007ea7'],
    ['#e6fcff', '#7befff', '#00c2ff', '#003e5c'],
  ][index];
  const grad = (name, stops, end = 'x2="85%" y2="100%"') =>
    `<linearGradient id="${id}-${name}" ${end}>${stops.map((color, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
  const face = `url(#${id}-face)`,
    edge = `url(#${id}-edge)`,
    glass = `url(#${id}-glass)`,
    chrome = `url(#${id}-chrome)`;
  const star = (x, y, r) =>
    `<path transform="translate(${x} ${y}) scale(${r / 10})" fill="${light}" d="M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z"/>`;
  const body = [
    `<path fill="${edge}" d="M39 83 66 75 88 81V86L58 93 39 88Z"/>
    <path fill="${chrome}" d="M39 83 69 77 88 81 58 88Z"/>
    <path fill="${edge}" d="M52 65H71L73 82 60 85 52 82Z"/>
    <path fill="${chrome}" d="M59 64H71L73 82 59 85Z"/>
    <g class="lift">
      <g transform="matrix(1 -.16 0 1 0 10)">
        <rect x="17" y="13" width="88" height="57" rx="8" fill="${edge}" stroke="${mid}"/>
        <rect x="23" y="16" width="88" height="57" rx="8" fill="${face}" stroke="${light}"/>
        <rect x="27" y="20" width="80" height="46" rx="5" fill="${glass}"/>
        <path d="M27 57Q43 29 64 45T107 30V61Q107 66 102 66H32Q27 66 27 61Z" fill="${face}"/>
        <path d="M27 58Q45 49 61 54T107 39V61Q107 66 102 66H32Q27 66 27 61Z" fill="${edge}" opacity=".68"/>
        <path d="M27 58Q45 49 61 54T107 39" fill="none" stroke="${light}" stroke-width="1.5"/>
        <path d="M32 20H69L41 66H32Q27 66 27 61V25Q27 20 32 20" fill="white" opacity=".09"/>
        <circle cx="88" cy="34" r="6" fill="${light}"/>
        <path d="M65 69.5h6" stroke="white" stroke-width="2"/>
      </g>
    </g>${star(14, 17, 6)}${star(105, 76, 5)}`,
    `<g transform="matrix(1 -.17 0 1 0 10)">
      <rect x="15" y="12" width="78" height="58" rx="9" fill="${edge}" stroke="${mid}"/>
      <rect x="19" y="15" width="78" height="58" rx="9" fill="${face}" stroke="${light}"/>
      <rect x="23" y="20" width="70" height="48" rx="6" fill="${dark}"/>
    </g>
    <g class="lift">
      <g transform="matrix(1 -.17 0 1 0 10)">
        <rect x="27" y="21" width="80" height="60" rx="9" fill="${edge}"/>
        <rect x="32" y="24" width="80" height="60" rx="9" fill="${face}" stroke="${light}"/>
        <path d="M35 39H109V75Q109 81 103 81H41Q35 81 35 75Z" fill="${glass}"/>
        <path fill="white" opacity=".1" d="M35 39H70L47 81H41Q35 81 35 75Z"/>
        <g fill="white"><circle cx="42" cy="32" r="2"/><circle cx="49" cy="32" r="2"/><circle cx="56" cy="32" r="2"/></g>
        <path d="M81 32H102" stroke="${light}" stroke-width="3"/>
        <path d="m57 50-11 10 11 10m31-20 11 10-11 10" fill="none" stroke="white" stroke-width="5"/>
        <path d="m78 46-11 28" stroke="${mid}" stroke-width="5"/>
      </g>
    </g>${star(108, 13, 6)}${star(17, 81, 5)}`,
    `<path fill="${edge}" d="M15 64H113V73Q113 76 108 77L51 91Q46 92 42 90L19 80Q15 78 15 75Z"/>
    <path fill="${face}" stroke="${light}" d="M19 61 77 48Q81 47 86 49L110 60Q116 63 109 65L51 79Q46 80 42 78L18 68Q11 64 19 61Z"/>
    <path d="M48 80 108 66Q112 65 113 64V73Q113 76 108 77L51 91 48 91Z" fill="${glass}"/>
    <path d="M57 83 63 81M70 80 76 78M83 77 89 75" stroke="${mid}" stroke-width="3"/>
    <ellipse cx="64" cy="63" rx="18" ry="5" fill="${deep}" opacity=".22"/>
    <g class="lift">
      <path id="${id}-signal" d="M32 28Q64 0 96 28M43 41Q64 22 85 41M54 54Q64 45 74 54" fill="none" stroke="${dark}" stroke-width="9" transform="translate(-2 3)"/>
      <path d="M32 28Q64 0 96 28M43 41Q64 22 85 41M54 54Q64 45 74 54" fill="none" stroke="${face}" stroke-width="9"/>
      <path d="M32 25Q64-3 96 25M43 38Q64 19 85 38M54 51Q64 42 74 51" fill="none" stroke="white" stroke-opacity=".65" stroke-width="1.5"/>
      <circle cx="64" cy="64" r="5" fill="${chrome}"/>
    </g>${star(17, 42, 6)}${star(105, 36, 5)}`,
    `<g class="lift">
      <path d="M42 49V32a21 21 0 0 1 42-4V44" fill="none" stroke="${deep}" stroke-width="15"/>
      <path d="M45 49V32a20 20 0 0 1 40-4V44" fill="none" stroke="${chrome}" stroke-width="12"/>
      <path d="M42 41V31Q43 13 63 10" fill="none" stroke="white" stroke-width="2"/>
    </g>
    <g transform="matrix(1 -.15 0 1 0 10)">
      <rect x="26" y="36" width="67" height="46" rx="10" fill="${edge}" stroke="${mid}"/>
      <rect x="35" y="40" width="67" height="46" rx="10" fill="${face}" stroke="${light}" stroke-width="1.5"/>
      <path d="M37 49Q38 42 46 42H75L51 84H45Q37 84 37 76Z" fill="white" opacity=".18"/>
      <path fill="${glass}" stroke="${light}" d="M64 65a8 8 0 1 1 9 0L75 75H62Z"/>
      <path d="M43 48H54" stroke="white" stroke-width="2" opacity=".75"/>
    </g>${star(20, 23, 6)}${star(109, 24, 8)}`,
    `<g transform="matrix(1 .13 0 1 0 -8)">
      <path fill="${edge}" stroke="${mid}" d="M58 37H97Q111 37 111 51V65Q111 74 102 77L105 87 85 77H58Q44 77 44 64V50Q44 37 58 37Z"/>
      <path fill="${face}" d="M95 45H101Q108 45 108 55V63Q108 69 100 71L101 78 88 71H59L89 60Z"/>
    </g>
    <g class="lift">
      <g transform="matrix(1 -.12 0 1 0 6)">
        <path id="${id}-chat" fill="${edge}" d="M36 14H73Q91 14 91 32V49Q91 67 73 67H55L31 80V65Q16 62 16 47V33Q16 14 36 14Z"/>
        <path fill="${face}" stroke="${light}" stroke-width="1.5" d="M42 17H79Q97 17 97 35V52Q97 70 79 70H61L36 83 38 68Q22 65 22 50V36Q22 17 42 17Z"/>
        <path d="M30 33Q32 23 44 23H62" fill="none" stroke="white" stroke-width="2.5" opacity=".72"/>
        <path d="M27 39Q28 22 42 22H77L49 64H42Q27 64 27 50Z" fill="white" opacity=".13"/>
        <path d="M42 47h.01M60 47h.01M78 47h.01" stroke="${dark}" stroke-width="11"/>
        <path d="M43 45h.01M61 45h.01M79 45h.01" stroke="white" stroke-width="10"/>
      </g>
    </g>${star(107, 15, 7)}${star(15, 74, 5)}`,
  ][index];
  return `<svg width="128" height="100" viewBox="0 0 128 100" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      ${grad('face', [light, mid, dark])}
      ${grad('glass', [dark, deep])}
      ${grad('edge', [mid, dark, deep, dark], 'x2="88%" y2="18%"')}
      ${grad('chrome', ['#e6fcff', light, mid, light, '#e6fcff', mid], 'x2="100%" y2="35%"')}
      <radialGradient id="${id}-shadow"><stop stop-color="${dark}" stop-opacity=".52"/><stop offset="1" stop-color="${dark}" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="64" cy="88" rx="54" ry="12" fill="url(#${id}-shadow)"/>
    ${body}
  </svg>`;
}

function setPortalTheme(theme) {
  const light=theme==='light';
  document.documentElement.dataset.theme=theme;
  document.querySelector('meta[name="theme-color"]').content=light?'#ffffff':'#001f2e';
  const btn=document.querySelector('#theme-toggle');
  if(!btn)return;
  btn.title=light?'Koyu temaya geç':'Açık temaya geç';
  btn.setAttribute('aria-label',btn.title);
  btn.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(light?'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>')+'</svg>';
}
function mountTheme(){
 const target=document.querySelector('.head-tools, .sky-tools');
 if(!target)return;
 target.insertAdjacentHTML('beforeend','<button type="button" id="theme-toggle"></button>');
 setPortalTheme(document.documentElement.dataset.theme);
 const btn=target.lastElementChild;
 btn.onclick=()=>{
   const theme=document.documentElement.dataset.theme==='light'?'dark':'light';
   const change=()=>{setPortalTheme(theme);localStorage.setItem('deskflow.theme',theme)};
   if((document.documentElement.classList.contains('quiet-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches))return change();
   if(!document.startViewTransition){change();document.body.animate([{opacity:.55},{opacity:1}],{duration:280});return}
   const r=btn.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
   const transition=document.startViewTransition(change);
   transition.ready.then(()=>document.documentElement.animate({
      clipPath:[0,radius].map(n=>'circle('+n+'px at '+x+'px '+y+'px)')
    },{duration:550,easing:'cubic-bezier(.2,.68,.32,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
 };
}
setPortalTheme(localStorage.getItem('deskflow.theme')==='light'?'light':'dark');
window.addEventListener('storage',e=>{if(e.key==='deskflow.theme')setPortalTheme(e.newValue==='light'?'light':'dark')});
