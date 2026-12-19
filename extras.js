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
      b.title = soundLabel() + ' · Bildirim ayarları';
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
  function settings() {
    if (!allowed()) return;
    show(
      'Bildirim ayarları',
      `<section class="audio-card">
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
    known.clear();
    unread.clear();
    document.title = title;
    if (context) {
      context.close().catch(() => {});
      context = null;
    }
  }
  async function connect() {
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
    if (!allowed()) return;
    const { user, tickets } = getState();
    if (!account) {
      account = user.id;
      preferences = readPrefs();
      known = new Set(tickets.map((t) => t.id));
      connect();
      return;
    }
    const additions = tickets.filter((t) => !known.has(t.id));
    for (const t of additions) {
      known.add(t.id);
      unread.add(t.id);
    }
    if (!additions.length) return;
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
  function mark(id) {
    hideNotice();
    if (id) unread.delete(id);
    else unread.clear();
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
