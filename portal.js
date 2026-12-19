'use strict';
(() => {
  const browserDemo = window.deskFlowDemo;
  const $ = (s) => document.querySelector(s);
  const root = $('#root'),
    panel = $('#panel');
  const icons = {
    inbox: '<path d="M3 13 6 5h12l3 8v6H3zM3 13h5l2 3h4l2-3h5"/>',
    notifications: '<path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9M10 21h4"/>',
    'my-tickets': '<circle cx="12" cy="7" r="3"/><path d="M4 20v-2a6 6 0 0 1 6-6h2m3 5 2 2 4-4"/>',
    'ticket-detail': '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="2.5"/>',
    'ticket-priority': '<path d="M5 20V4m0 1h14l-3 4 3 4H5"/>',
    sla: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    assets: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    users: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
    teams:
      '<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
    incidents: '<path d="M12 3 2 20h20zM12 9v4m0 3h.01"/>',
    requests: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2m-6 7 2 2 4-4m-6 7h6"/>',
    catalog:
      '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
    activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    access: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    network:
      '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4m-6 4v-4h12v4"/>',
    software: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18m-12 4-2 2 2 2m6-4 2 2-2 2"/>',

    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    knowledge: '<path d="M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14Z"/>',
    speaker: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    play: '<path d="M6 4l13 8-13 8z"/>',
    clip: '<path d="m20 11-9 9a6 6 0 0 1-8-8l10-10a4 4 0 0 1 6 6l-10 10a2 2 0 0 1-3-3l9-9"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    shield: '<path d="M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    logout: '<path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/>',
    viewed: '<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    check: '<path d="m4 12 6 6L20 6"/>',
    bell: '<path d="M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0"/>',
  };
  const icon = (key) =>
    `<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`;
  const esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const statuses = { new: 'Yeni', active: 'İşlemde', waiting: 'Beklemede', closed: 'Kapatıldı' };
  const roles = { staff: 'Personel', it: 'IT Destek', admin: 'Yönetici' };
  const date = (v) =>
    new Date(v).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const name = (id) => esc(state.users.find((u) => u.id === id)?.name || 'Atanmadı');
  const number = (t) => '#DF-' + String(t.id).padStart(4, '0');
  const status = (t) => `<span class="badge ${t.status}">${statusIcon(t.status)}${statuses[t.status]}</span>`;
  icons.more = '<circle cx="4" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="20" cy="12" r="1"/>';
  icons.hold = '<path d="M8 6v12m8-12v12" stroke-width="3"/>';
  icons.processing = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>';
  function statusIcon(key) {
    return icon({ new: 'inbox', active: 'processing', waiting: 'hold', closed: 'check' }[key]);
  }

  function mountWorkspaceTools() {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const paused = () => localStorage.getItem('dfMotion') === 'paused' || media.matches;
    const motion = document.createElement('button');
    motion.type = 'button';
    motion.id = 'workspace-motion';
    function paintMotion() {
      const quiet = paused();
      $('.sky-strip').dataset.paused = String(quiet);
      document.documentElement.classList.toggle('quiet-motion', quiet);
      motion.title = media.matches
        ? 'Cihazda hareket azaltma açık'
        : quiet
          ? 'Animasyonları aç'
          : 'Hareketi azalt';
      motion.setAttribute('aria-label', motion.title);
      motion.disabled = media.matches;
      motion.innerHTML = icon(quiet ? 'play' : 'hold');
    }
    motion.onclick = () => {
      localStorage.setItem('dfMotion', paused() ? 'active' : 'paused');
      paintMotion();
    };
    $('.head-tools').insertBefore(motion, $('#theme-toggle'));
    paintMotion();

    if (me.role === 'staff') return;
    const entries = pages();
    const main = { dashboard: 'Genel bakış', pool: 'Havuz', mine: 'İşlerim' };
    const others = Object.keys(entries).filter((key) => !(key in main));
    const active = (key) => (page === key ? 'aria-current="page"' : '');
    const dock = document.createElement('div');
    dock.className = 'mobile-dock';
    dock.setAttribute('role', 'navigation');
    dock.setAttribute('aria-label', 'Ana menü');
    dock.innerHTML =
      Object.entries(main)
        .map(
          ([key, label]) =>
            '<button data-page="' + key + '" ' + active(key) + '>' + icon(entries[key][1]) + label + '</button>',
        )
        .join('') +
      '<button aria-haspopup="dialog" class="' +
      (others.includes(page) ? 'current' : '') +
      '">' +
      icon('more') +
      'Diğer</button>';
    dock.lastElementChild.onclick = () => {
      show(
        'Diğer sayfalar',
        '<div class="more-pages">' +
          others
            .map(
              (key) =>
                '<button data-destination="' +
                key +
                '" ' +
                active(key) +
                '>' +
                icon(entries[key][1]) +
                entries[key][0] +
                icon('arrow') +
                '</button>',
            )
            .join('') +
          '</div>',
      );
      $('.more-pages').onclick = (event) => {
        const item = event.target.closest('[data-destination]');
        if (!item) return;
        event.stopPropagation();
        dismiss();
        $('aside [data-page="' + item.dataset.destination + '"]').click();
      };
    };
    $('.operations').append(dock);
  }

  let forcing = false,
    demoMode = false,
    excludeSelf = false,
    limit = 20,
    feedMode = 'unread',
    feedLimit = 25;
  const normalizeText = (s) =>
    String(s).toLocaleLowerCase('tr').replaceAll('ı', 'i').normalize('NFD').replace(/\p{M}/gu, '').trim();
  function matcher(value) {
    const q = normalizeText(value),
      people = new Map(state.users.map((u) => [u.id, u.name]));
    return (t) =>
      normalizeText(
        [number(t), t.title, t.category, people.get(t.ownerId), people.get(t.assigneeId)].join(' '),
      ).includes(q);
  }
  const selectedTicket = () => state.tickets.find((t) => t.id === selected);
  function elapsed(s) {
    const m = Math.max(0, Math.floor((Date.now() - Date.parse(s)) / 60000));
    return m < 1
      ? '1 dk’dan az'
      : m < 60
        ? m + ' dk'
        : m < 1440
          ? Math.floor(m / 60) + ' sa ' + (m % 60) + ' dk'
          : Math.floor(m / 1440) + ' gün ' + (Math.floor(m / 60) % 24) + ' sa';
  }
  function due(t) {
    return t.status === 'waiting' && t.reminderDate && new Date(t.reminderDate + 'T00:00:00') <= new Date();
  }
  function waitInfo(t) {
    if (t.status !== 'waiting') return '';
    return `<small class="follow ${due(t) ? 'due' : ''}">${esc(t.waitingReason || 'Beklemede')}${t.reminderDate ? ' · ' + (due(t) ? 'Takip zamanı geldi' : 'Takip') + ' · ' + esc(t.reminderDate.split('-').reverse().join('.')) : ''}</small>`;
  }
  function ranking(t) {
    if (page === 'dashboard' && t.status === 'new' && t.priority === urgency[2]) return 0;
    if (due(t)) return 1;
    if (page === 'dashboard' && t.status === 'new') return 2;
    if (me.role === 'staff' && t.waitingReason === 'Personelden yanıt') return 2;
    return 3;
  }
  function staffFocus() {
    const active = state.tickets.filter((t) => t.status !== 'closed');
    if (!active.length) return `<div class="category-grid home-grid">${categoryCards('home')}</div>`;
    const t =
      active.find((t) => t.waitingReason === 'Personelden yanıt') ||
      active.find((t) => t.messages.some((m) => m.userId !== me.id)) ||
      active[0];
    const reply = t.messages.findLast((m) => m.userId !== me.id && !m.internal);
    return `<button class="focus-ticket" data-id="${t.id}"><span>${status(t)} ${number(t)}</span><strong>${esc(t.title)}</strong>
 <span>${reply ? `Son yanıt · ${name(reply.userId)} · ${esc(reply.text.slice(0, 150))}` : t.assigneeId ? name(t.assigneeId) + ' ilgileniyor' : firstView(t) ? receipt(t) : 'IT ekibinin üstlenmesi bekleniyor'}</span>
 <b>${t.waitingReason === 'Personelden yanıt' ? 'Yanıtın bekleniyor' : 'Talebi incele'} ${icon('arrow')}</b></button>`;
  }

  function firstView(t) {
    const last = t.events?.findLast((e) => e.type === 'view' || e.type === 'reopen');
    return last?.type === 'view' ? last : null;
  }
  function receipt(t, compact = false) {
    if (me.role !== 'staff') return '';
    const view = firstView(t);
    if (!view) return '';
    return `<span class="view-receipt">${icon('viewed')}<span>IT görüntüledi</span>${compact ? '' : `<span>${name(view.userId)}</span>`}<time datetime="${esc(view.createdAt)}">${date(view.createdAt)}</time></span>`;
  }
  function ticketRow(t, inFinder = false) {
    const claim = t.status === 'new' && me.role !== 'staff' && !inFinder;
    const person = state.users.find((u) => u.id === t.ownerId);
    return `<div class="ticket-item" data-key="${t.id}"><button class="row ${alerts.isNew(t.id) ? 'unread' : ''}" data-id="${t.id}"><span class="code">${number(t)}</span><span class="subject"><strong>${esc(t.title)}</strong>${t.attachments?.length ? '<span class="has-files" aria-label="Ek sayısı">' + icon('clip') + t.attachments.length + '</span>' : ''}<small>${esc(t.category)} · <span class="${t.priority === urgency[2] ? 'urgent' : ''}">${esc(t.priority)}</span> · ${name(t.ownerId)}</small>${claim ? `<small>${esc([person?.department, t.location].filter(Boolean).join(' · '))} · Bekleme · <time datetime="${esc(t.createdAt)}" data-age>${elapsed(t.createdAt)}</time></small>` : waitInfo(t)}${!inFinder && t.status !== 'closed' ? receipt(t, true) : ''}</span>${status(t)}<span>${name(t.assigneeId)}<small>${date(t.updatedAt)}</small></span>${icon('arrow')}</button>${claim ? `<button class="take" data-take="${t.id}">Üzerime al</button>` : ''}</div>`;
  }
  const eventNames = {
    create: 'Talep açıldı',
    view: 'IT görüntüledi',
    claim: 'Üstlenildi',
    assign: 'Görev atandı',
    wait: 'Beklemeye alındı',
    resume: 'Çalışma sürdürüldü',
    close: 'Kapatıldı',
    reopen: 'Yeniden açıldı',
    message: 'Yeni mesaj',
  };
  function eventText(e) {
    return [
      e.internal ? 'Dahili not' : eventNames[e.type],
      e.userId ? name(e.userId) : '',
      e.type === 'assign' && e.assigneeId ? 'Yeni sorumlu ' + name(e.assigneeId) : '',
      date(e.createdAt),
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function historyMarkup(t) {
    const events = t.events || [],
      last = events.findLast((e) => e.type === 'close');
    return (
      waitInfo(t) +
      `<details class="history"><summary>İşlem geçmişi</summary>${events
        .slice()
        .reverse()
        .map(
          (e) =>
            `<p>${eventText(e)}${e.solution && (t.status !== 'closed' || e !== last) ? `<span class="copy">${esc(e.solution)}</span>` : ''}</p>`,
        )
        .join('')}</details>`
    );
  }
  function contextMarkup() {
    const t = selectedTicket();
    return `<div class="ticket-context"><small>${number(t)} · ${name(t.ownerId)}</small><strong>${esc(t.title)}</strong></div>`;
  }
  function waiting() {
    show(
      'Beklemeye al',
      contextMarkup() +
        form(
          'wait',
          select('Bekleme nedeni', 'waitingReason', options(['Personelden yanıt', 'Parça', 'Dış destek'])) +
            '<label>Takip tarihi (isteğe bağlı)<input type="date" name="reminderDate"></label>',
          'Beklemeye al',
        ) +
        button('back', 'Geri dön'),
    );
  }
  function compose(staff) {
    return `<section class="composer">${staff ? '' : `<div class="switches"><button type="button" data-note="0" aria-pressed="true">Personele yanıt</button><button type="button" data-note="1" aria-pressed="false">${icon('lock')} Dahili not</button></div>`}
 ${form('message', area(staff ? 'IT ekibine mesaj' : 'Personelin göreceği yanıt', 'text'), 'Gönder')}
 ${staff ? '' : `<div hidden id="private-area">${form('private-note', `<strong>${icon('lock')} Yalnızca IT ekibi görebilir</strong>` + area('Dahili not', 'text'), 'Notu kaydet')}</div>`}</section>`;
  }
  function toggleNote(privateMode) {
    $('#message').hidden = privateMode;
    $('#private-area').hidden = !privateMode;
    panel
      .querySelectorAll('[data-note]')
      .forEach((el) => el.setAttribute('aria-pressed', String(!!Number(el.dataset.note) === privateMode)));
    $(privateMode ? '#private-note textarea' : '#message textarea').focus({ preventScroll: true });
  }
  function openInbox(mode) {
    feedMode = mode || ([...state.tickets].some((t) => alerts.isNew(t.id)) ? 'unread' : 'all');
    feedLimit = 25;
    const tabs = `<div class="switches" id="inbox">${[['unread', 'Okunmamış'], ['all', 'Tümü'], ...(me.role === 'staff' ? [] : [['settings', 'Ayarlar']])].map(([v, l]) => `<button data-feed="${v}" aria-pressed="${v === feedMode}">${l}</button>`).join('')}</div>`;
    if (feedMode === 'settings') return alerts.settings(tabs);
    show(
      'Bildirimler',
      tabs +
        `<div class="feed-head">${alerts.actions()}${button('read-all', 'Tümünü okundu işaretle')}</div><div id="activity"></div>`,
    );
    alerts.paint();
    paintFeed();
  }
  function paintFeed() {
    if (!$('#activity')) return;
    const events = state.tickets
      .flatMap((t) =>
        (t.events || [])
          .filter((e) => feedMode === 'all' || (alerts.isNew(t.id) && e === t.events.at(-1)))
          .map((e) => ({ e, t })),
      )
      .sort((a, b) => b.e.createdAt.localeCompare(a.e.createdAt) || b.e.id - a.e.id);
    $('#activity').innerHTML =
      events
        .slice(0, feedLimit)
        .map(
          ({ t, e }) =>
            `<button data-id="${t.id}" class="feed-entry ${alerts.isNew(t.id) ? 'unread' : ''}"><small>${eventText(e)}</small><strong>${number(t)} · ${esc(t.title)}</strong></button>`,
        )
        .join('') || '<p>Yeni bildirim yok.</p>';
    if (events.length > feedLimit)
      $('#activity').insertAdjacentHTML('beforeend', button('feed-more', 'Daha fazla göster'));
    $('[data-do=read-all]').disabled = !state.tickets.some((t) => alerts.isNew(t.id));
  }

  let startNew;
  function newRequest(category, title) {
    const begin = () => {
      create(category);
      if (title) {
        const f = $('#create');
        f.elements.title.value = title;
        f.elements.title.dispatchEvent(new Event('input', { bubbles: true }));
        f.elements.location.focus({ preventScroll: true });
      }
    };
    if (!sessionStorage.getItem(draftKey()) && !pendingFiles.length) return begin();
    startNew = begin;
    const draft = JSON.parse(sessionStorage.getItem(draftKey()) || '{}');
    show(
      'Kaydedilmiş taslak',
      `<section class="draft-prompt"><strong>${esc(draft.title || draft.category || 'Başlıksız talep')}</strong><p>${pendingFiles.length} ek · Yeni talebe başlamak için mevcut taslağı silmen gerekir.</p>${button('continue', 'Taslağa devam', 'primary')}${button('confirm-new', 'Yeni talep')}</section>`,
    );
  }
  function handleFlow(b, a) {
    if (b.dataset.note !== undefined) toggleNote(b.dataset.note === '1');
    else if (b.dataset.feed) openInbox(b.dataset.feed);
    else if (b.dataset.take) run(b, () => update('claim', {}, Number(b.dataset.take)));
    else if (a === 'wait') waiting();
    else if (a === 'feed-more') {
      feedLimit += 25;
      paintFeed();
    } else if (a === 'read-all') {
      alerts.mark();
      document.querySelectorAll('.unread').forEach((el) => el.classList.remove('unread'));
      paintFeed();
    } else if (a === 'toggle-tips') {
      localStorage.setItem('dfTips.' + me.id, tipsOff() ? 'on' : 'off');
      dismiss();
      render();
    } else if (a === 'confirm-new')
      show(
        'Taslak silinsin mi?',
        `<section class="draft-prompt"><p>Yazdığın metin ve göndermediğin ekler silinecek.</p>${button('discard', 'Taslağı sil ve başla', 'primary')}${button('continue', 'Taslağa dön')}</section>`,
      );
    else if (a === 'discard') {
      sessionStorage.removeItem(draftKey());
      clearUploads();
      startNew();
    } else if (a === 'more') {
      limit += 20;
      list();
    } else if (b.dataset.scope) {
      excludeSelf = b.dataset.scope === 'others';
      document.querySelectorAll('[data-scope]').forEach((el) => el.setAttribute('aria-pressed', String(el === b)));
      limit = 20;
      list();
    } else return false;
    return true;
  }
  const tipsOff = () => localStorage.getItem('dfTips.' + me.id) === 'off';
  function syncRows(box, html) {
    const next = document.createElement('template');
    next.innerHTML = html;
    const old = new Map([...box.querySelectorAll('[data-key]')].map((el) => [el.dataset.key, el]));
    let anchor = box.firstElementChild;
    for (const el of [...next.content.children]) {
      const prev = old.get(el.dataset.key);
      const node = prev?.isEqualNode(el) ? prev : el;
      if (node !== anchor) box.insertBefore(node, anchor);
      else anchor = anchor.nextElementSibling;
      if (prev && node !== prev) {
        if (anchor === prev) anchor = prev.nextElementSibling;
        prev.remove();
      }
    }
    while (anchor) {
      const n = anchor.nextElementSibling;
      anchor.remove();
      anchor = n;
    }
  }
  function liveRefresh() {
    if ($('#ticket-find')) $('#ticket-find').dispatchEvent(new Event('input'));
    const top = window.scrollY;
    const nav = pages();
    for (const el of document.querySelectorAll('[data-page] small')) {
      const filter = nav[el.closest('[data-page]').dataset.page]?.[2];
      if (filter && !preview) el.textContent = state.tickets.filter(filter).length;
    }
    const fragment = document.createElement('template');
    function patch(markup, selectors) {
      fragment.innerHTML = markup;
      for (const sel of selectors) {
        const old = root.querySelector(sel),
          next = fragment.content.querySelector(sel);
        if (old && next && !old.isEqualNode(next)) old.replaceWith(next);
      }
    }
    if (page === 'dashboard' && !preview)
      patch(dashboard(), [
        '.welcome span',
        '.charts',
        ...Object.keys(groups).map((key) => `[data-filter="${key}"] strong`),
      ]);
    if (me.role === 'staff') {
      patch(staffRail(), ['.rail-links']);
      if (page === 'mine') patch(intro(true, ''), ['.home h1', '.focus-ticket,.home-grid']);
    }
    if (!$('#report-start') || !$('.df-dates:focus-within')) list();
    paintFeed();
    if (stopGuide) updateGuide?.();
    alerts.paint();
    if (window.scrollY !== top) window.scrollTo(0, top);
  }
  function refreshDetail(t, prior) {
    if (!panel.querySelector('.track')) return;
    if (
      prior &&
      t.events.length > prior.events.length &&
      t.events.slice(prior.events.length).every((e) => e.type === 'message' || e.type === 'view')
    ) {
      const scroll = panel.scrollTop;
      const history = $('.history');
      const opened = history.open;
      const content = document.createElement('template');
      content.innerHTML = historyMarkup(t);
      history.replaceWith(content.content.querySelector('.history'));
      $('.history').open = opened;
      if (me.role === 'staff' && firstView(t) && !firstView(prior)) {
        $('.track').insertAdjacentHTML('afterend', receipt(t));
      }
      const thread = $('#thread');
      if (t.messages.length !== prior.messages.length) thread.innerHTML = messagesMarkup(t);

      const fields = panel.querySelectorAll('.facts dd');
      fields[fields.length - 1].textContent = date(t.updatedAt);
      alerts.mark(t.id);
      document.querySelectorAll('[data-id="' + t.id + '"]').forEach((el) => el.classList.remove('unread'));
      panel.scrollTop = scroll;
      return;
    }
    const old = panel.scrollTop;
    const active = document.activeElement;
    const fields = [...panel.querySelectorAll('textarea,select')].map((el) => [
      el.closest('form').id,
      el.value,
      el === active,
      el.selectionStart,
      el.selectionEnd,
    ]);
    const opened = [...panel.querySelectorAll('details')].map((d) => d.open);
    const privateMode = $('#private-area') && !$('#private-area').hidden;
    detail(t.id);
    panel.querySelectorAll('details').forEach((d, i) => (d.open = !!opened[i]));
    if (privateMode && $('#private-area')) toggleNote(true);
    for (const [id, value, focused, start, end] of fields) {
      const el = panel.querySelector(`#${id} textarea,#${id} select`);
      if (!el) continue;
      if (el.tagName !== 'SELECT' || [...el.options].some((o) => o.value === value)) el.value = value;
      if (focused) {
        el.focus({ preventScroll: true });
        if (start != null) el.setSelectionRange(start, end);
      }
    }
    panel.scrollTop = old;
  }

  icons.lock = '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>';
  const button = (action, label, style = '') =>
    `<button type="button" class="${style}" data-do="${action}">${label}</button>`;
  const field = (label, key, max = 100, type = 'text') =>
    `<label>${label}<input name="${key}" required maxlength="${max}" type="${type}"></label>`;
  const area = (label, key) =>
    `<label>${label}<textarea required maxlength="2000" name="${key}" rows="4"></textarea></label>`;
  const select = (label, key, items) =>
    `<label>${label}<select name="${key}">${Object.entries(items)
      .map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`)
      .join('')}</select></label>`;
  const options = (list) => Object.fromEntries(list.map((k) => [k, k]));
  let token = sessionStorage.dfPortal,
    state,
    me,
    page,
    selected,
    timer,
    query = '',
    revision = 0;
  const pendingFiles = [];
  const uploadExtensions = ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'txt', 'log', 'csv', 'docx', 'xlsx', 'pptx'];
  const fileURLs = new Set();
  let fileRequests;
  const fileSize = (size) =>
    size < 1024
      ? size + ' bayt'
      : size < 1048576
        ? Math.ceil(size / 1024) + ' KB'
        : (size / 1048576).toLocaleString('tr', { maximumFractionDigits: 2 }) + ' MB';
  const pendingSize = () => pendingFiles.reduce((n, file) => n + file.size, 0);
  const fileExtension = (file) => /\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase();
  function releaseFiles() {
    $('#image-viewer')?.close();
    fileRequests?.abort();
    for (const url of fileURLs) URL.revokeObjectURL(url);
    fileURLs.clear();
  }
  function clearUploads() {
    releaseFiles();
    pendingFiles.length = 0;
  }
  function uploadMarkup() {
    return `<section class="df-files" aria-label="Dosya ekleri">
      <div class="df-file-head"><strong>Dosya ekle</strong><small id="df-total" role="status"></small></div>
      <input type="file" id="df-picker" hidden multiple accept="${uploadExtensions.map((x) => '.' + x).join(',')}">
      <button type="button" id="df-zone" aria-describedby="df-limits">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5"/></svg>
        <span>Dosya seç veya buraya sürükle</span>
        <small>Ekran görüntüsünü Ctrl + V ile yapıştırabilirsin.</small>
      </button>
      <small id="df-limits">En fazla 5 dosya · Dosya başına 5 MB · Toplam 10 MB<br>PNG, JPG, WEBP, PDF, TXT, LOG, CSV, DOCX, XLSX, PPTX</small>
      <div id="df-upload-error" role="alert"></div>
      <div id="df-pending"></div>
      <small id="df-volatile" hidden>Sayfa yenilenirse ekleri tekrar seçmen gerekir.</small>
    </section>`;
  }
  function fileMarkup(file, i, local) {
    const ext = fileExtension(file);
    const image = ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
    const name = esc(file.name);
    return `<div class="df-file" data-file-index="${i}">
      ${image ? `<button type="button" class="df-thumb" disabled aria-label="${name} önizle" aria-expanded="false"><span>${icon('ticket-detail')}</span></button>` : `<span class="df-ext">${esc(ext?.toUpperCase())}</span>`}
      <div class="df-file-name"><strong>${name}</strong><small>${fileSize(file.size)}</small></div>
      <button type="button" class="df-file-action" aria-label="${name} ${local ? 'kaldır' : 'indir'}">${local ? icon('close') : 'İndir'}</button>
    </div>`;
  }
  function fileThumb(row, blob) {
    const btn = row.querySelector('.df-thumb');
    if (!btn || !row.isConnected) return;
    const url = URL.createObjectURL(blob);
    fileURLs.add(url);
    const img = new Image();
    img.alt = '';
    img.onload = () => {
      btn.replaceChildren(img);
      btn.disabled = false;
    };
    img.onerror = () => {
      btn.title = 'Önizleme açılamadı';
    };
    img.src = url;
    btn.onclick = () => {
      const expanded = row.classList.toggle('df-enlarged');
      btn.setAttribute('aria-expanded', String(expanded));
      if (expanded) {
        btn.scrollIntoView({ block: 'nearest' });
        const expand = document.createElement('button');
        expand.type = 'button';
        expand.className = 'expand-image';
        expand.textContent = 'Tam ekran';
        expand.onclick = () => openImage(url, row.querySelector('.df-file-name strong').textContent);
        row.append(expand);
      } else row.querySelector('.expand-image')?.remove();
    };
  }
  function openImage(url, name) {
    const viewer = document.createElement('dialog');
    viewer.id = 'image-viewer';
    viewer.setAttribute('aria-label', 'Ekran görüntüsü');
    viewer.innerHTML =
      '<header><strong></strong><button type="button" class="zoom">Büyüt</button><button type="button" class="exit-image" aria-label="Önizlemeyi kapat">' +
      icon('close') +
      '</button></header><div><img></div>';
    viewer.querySelector('strong').textContent = name;
    const img = viewer.querySelector('img');
    img.src = url;
    img.alt = name;
    const zoom = viewer.querySelector('.zoom');
    img.onclick = zoom.onclick = () => {
      zoom.textContent = viewer.classList.toggle('zoomed') ? 'Sığdır' : 'Büyüt';
    };
    viewer.querySelector('.exit-image').onclick = () => viewer.close();
    viewer.onclose = () => viewer.remove();
    document.body.append(viewer);
    viewer.showModal();
  }
  function initUpload() {
    const rootForm = $('#create'),
      picker = $('#df-picker'),
      zone = $('#df-zone'),
      list = $('#df-pending');
    const busy = () => rootForm.querySelector('.primary').disabled;
    function draw() {
      releaseFiles();
      $('#df-total').textContent = pendingFiles.length + ' / 5 · ' + fileSize(pendingSize());
      $('#df-volatile').hidden = !pendingFiles.length;
      list.innerHTML = pendingFiles.map((file, i) => fileMarkup(file, i, true)).join('');
      Array.from(list.children).forEach((item, i) => {
        fileThumb(item, pendingFiles[i]);
        item.querySelector('.df-file-action').onclick = () => {
          if (busy()) return;
          pendingFiles.splice(i, 1);
          $('#df-upload-error').textContent = '';
          draw();
          (list.children[i]?.querySelector('.df-file-action') || zone).focus();
        };
      });
    }
    function addFiles(files) {
      if (busy()) return;
      const errors = new Set();
      for (const file of files) {
        if (pendingFiles.length >= 5) {
          errors.add('En fazla 5 dosya ekleyebilirsin.');
          break;
        }
        if (!uploadExtensions.includes(fileExtension(file))) errors.add('Dosya türü desteklenmiyor.');
        else if (!file.size) errors.add('Boş dosya eklenemez.');
        else if (file.size > 5 * 1048576) errors.add('Dosya boyutu 5 MB sınırını aşıyor.');
        else if (pendingSize() + file.size > 10 * 1048576) errors.add('Eklerin toplamı 10 MB sınırını aşıyor.');
        else pendingFiles.push(file);
      }
      draw();
      if (pendingFiles.length)
        sessionStorage.setItem(draftKey(), JSON.stringify(Object.fromEntries(new FormData(rootForm))));
      $('#df-upload-error').textContent = Array.from(errors).join(' ');
      if (errors.size) notify(Array.from(errors)[0]);
    }
    zone.onclick = () => {
      if (!busy()) picker.click();
    };
    picker.onchange = () => {
      addFiles(picker.files);
      picker.value = '';
    };
    rootForm.ondragover = (e) => {
      if (e.dataTransfer.types.includes('Files')) {
        e.preventDefault();
        zone.classList.add('df-drag');
      }
    };
    rootForm.ondragleave = (e) => {
      if (!rootForm.contains(e.relatedTarget)) zone.classList.remove('df-drag');
    };
    rootForm.ondrop = (e) => {
      e.preventDefault();
      zone.classList.remove('df-drag');
      addFiles(e.dataTransfer.files);
    };
    rootForm.onpaste = (e) => {
      if (e.clipboardData?.files.length) {
        e.preventDefault();
        addFiles(e.clipboardData.files);
        list.scrollIntoView({ block: 'nearest' });
      }
    };
    draw();
  }
  async function attachmentPayload() {
    return Promise.all(
      pendingFiles.map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, data: reader.result.split(',')[1] });
            reader.onerror = () => reject(new Error('Ek okunamadı. Lütfen dosyayı tekrar seç.'));
            reader.readAsDataURL(file);
          }),
      ),
    );
  }
  function attachmentList(t) {
    return t.attachments?.length
      ? `<section class="df-files" id="df-saved"><div class="df-file-head"><strong>Ekler · ${t.attachments.length}</strong>${t.attachments.some((f) => /^image\//.test(f.type)) ? '<small>Görsele dokunarak büyüt</small>' : ''}</div>${t.attachments.map((f, i) => fileMarkup(f, i, false)).join('')}</section>`
      : '';
  }
  function initAttachmentList(t) {
    releaseFiles();
    if (!t.attachments?.length) return;
    fileRequests = new AbortController();
    const signal = fileRequests.signal;
    panel.querySelectorAll('#df-saved .df-file').forEach((row, i) => {
      const file = t.attachments[i];
      let loading;
      function getBlob() {
        return (loading ||= (
          browserDemo
            ? browserDemo.attachment(file.id)
            : fetch('/api/attachments/' + encodeURIComponent(file.id), {
                headers: { Authorization: 'Bearer ' + token },
                signal,
              })
        )
          .then((res) => {
            if (!res.ok) throw new Error('Dosya alınamadı.');
            return res.blob();
          })
          .catch((e) => {
            loading = null;
            throw e;
          }));
      }
      const thumb = row.querySelector('.df-thumb');
      if (thumb)
        getBlob()
          .then((blob) => {
            if (!signal.aborted) fileThumb(row, blob);
          })
          .catch(() => {
            thumb.title = 'Önizleme yüklenemedi';
          });
      const button = row.querySelector('.df-file-action');
      button.onclick = async () => {
        button.disabled = true;
        button.textContent = '…';
        try {
          const blob = await getBlob();
          if (signal.aborted) return;
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = file.name;
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        } catch {
          if (!signal.aborted) notify('Dosya indirilemedi. Tekrar dene.');
        } finally {
          button.disabled = false;
          button.textContent = 'İndir';
        }
      };
    });
  }

  const alerts = createAlerts({ show, icon, notify, refresh, getState: () => state, getToken: () => token });
  function notify(message) {
    const node = $('#toast');
    (panel.open ? panel : document.body).append(node);
    node.textContent = message;
    node.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (node.hidden = true), 4200);
  }
  function dismiss() {
    releaseFiles();
    document.body.append($('#toast'));
    panel.close();
    panel.replaceChildren();
    selected = null;
    stopGuide?.();
  }
  panel.oncancel = (e) => {
    if ($('#create[aria-busy]')) e.preventDefault();
    else dismiss();
  };
  let disposeSky,
    entered = false,
    boarding = false;
  function login() {
    alerts.stop();
    clearUploads();
    revision++;
    dismiss();
    token = null;
    delete sessionStorage.dfPortal;
    clearTimeout(timer);
    $('#toast').hidden = true;
    if (me) sessionStorage.removeItem(draftKey());
    startNew = null;
    resetFilters();
    state = me = page = null;
    stateTag = '';
    preview = false;
    segment = 'open';
    query = '';
    root.replaceChildren($('#login').content.cloneNode(true));
    if (!demoMode) root.querySelectorAll('.roles,.divider').forEach((el) => el.remove());
    else if (browserDemo) {
      const select = $('#signin select');
      $('#signin .divider').textContent = 'Hızlı giriş';
      api('accounts')
        .then((users) => {
          select.replaceChildren(...users.map((u) => new Option(u.name + ' · @' + u.username, u.username)));
          for (const b of root.querySelectorAll('[data-demo]'))
            b.disabled = !users.some((u) => u.username === b.dataset.demo);
        })
        .catch(() => notify('Demo için tarayıcı depolamasını etkinleştirin.'));
    } else $('#signin').querySelector('.divider').textContent = 'Yerel demo · Test hesabıyla giriş';
    root.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
    const sky = $('#night-sky'),
      toggle = $('#motion-switch');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    function motion(paused) {
      document.documentElement.classList.toggle('quiet-motion', paused);
      sky.dataset.paused = String(paused);
      if (paused) sky.closest('.night-login').classList.remove('launch');
      toggle.setAttribute('aria-label', paused ? 'Animasyonu başlat' : 'Animasyonu duraklat');
      toggle.title = toggle.getAttribute('aria-label');
      toggle.innerHTML = paused
        ? icon('play')
        : '<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="3" height="12" rx="1"/><rect x="11" y="3" width="3" height="12" rx="1"/></svg>';
    }
    motion(localStorage.getItem('dfMotion') === 'paused' || reduce.matches);
    toggle.disabled = reduce.matches;
    toggle.onclick = () => {
      motion(sky.dataset.paused !== 'true');
      localStorage.setItem('dfMotion', sky.dataset.paused === 'true' ? 'paused' : 'active');
    };
    disposeSky?.();
    mountTheme();
    if (typeof mountLanguage === 'function') mountLanguage();
    const scene = $('.night-login');
    const streaks = Array.from(
      { length: 44 },
      (_, i) => '<i style="--a:' + i * 137.51 + 'deg;--r:' + (40 + ((i * 73) % 320)) + 'px"></i>',
    ).join('');
    sky.insertAdjacentHTML(
      'afterend',
      '<div class="streaks" aria-hidden="true">' +
        streaks +
        '</div><div class="pilot" aria-hidden="true">' +
        flowBot +
        '</div><i class="meteor" aria-hidden="true"></i>',
    );
    if (!entered && !reduce.matches && sky.dataset.paused !== 'true') scene.classList.add('launch');
    entered = true;
    disposeSky = startNightScene(sky);
  }
  let stateTag = '';
  async function api(path, data, conditional = false) {
    if (browserDemo) {
      try {
        return await browserDemo.api(path, data, token, conditional ? stateTag : '');
      } catch (err) {
        if (err.status === 401) login();
        throw err;
      }
    }
    const r = await fetch('/api/' + path, {
      method: data ? 'POST' : 'GET',
      headers: {
        ...(conditional && stateTag ? { 'If-None-Match': stateTag } : {}),
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + (token || ''),
      },
      body: JSON.stringify(data),
    });
    if (r.status === 304) return null;
    const result = await r.json();
    if (path === 'state' && r.ok) Object.defineProperty(result, 'tag', { value: r.headers.get('etag') });
    if (!r.ok) {
      if (r.status === 401 && path !== 'login') login();
      throw Object.assign(Error(result.error || 'İşlem başarısız.'), { status: r.status });
    }
    return result;
  }
  let segment = 'open',
    preview = false;
  const groups = {
    open: ['Açık talepler', 'requests', (t) => t.status !== 'closed'],
    mine: ['Üzerimdeki talepler', 'my-tickets', (t) => t.status !== 'closed' && t.assigneeId === me.id],
    pool: ['Atama bekleyenler', 'inbox', (t) => t.status === 'new'],
    closed: ['Kapanan talepler', 'check', (t) => t.status === 'closed'],
  };
  function examples() {
    const subjects = [
      'VPN bağlantısı kesiliyor',
      'Yazıcı çevrimdışı görünüyor',
      'E-posta hesabı kilitlendi',
      'İkinci ekran algılanmıyor',
      'Ortak klasöre erişemiyorum',
      'Dizüstü bilgisayar yavaşladı',
      'Kablosuz ağa bağlanamıyorum',
    ];
    return Array.from({ length: 26 }, (_, i) => {
      const created = new Date();
      created.setDate(created.getDate() - [0, 1, 2, 3, 4, 5, 6, 2, 1, 3, 4, 1, 5][i % 13]);
      const status = ['new', 'active', 'waiting', 'closed', 'closed', 'active', 'closed', 'new', 'closed'][i % 9];
      const updated = new Date(created);
      if (status === 'closed' && created.toDateString() !== new Date().toDateString())
        updated.setDate(updated.getDate() + 1);
      return {
        id: 1000 + i,
        title: subjects[i % 7],
        category: ['Ağ', 'Donanım', 'Hesap', 'Donanım', 'Erişim', 'Donanım', 'Ağ'][i % 7],
        priority: 'Normal',
        status,
        assigneeId: status === 'new' ? null : i % 3 === 2 ? -1 : me.id,
        createdAt: created.toISOString(),
        updatedAt: updated.toISOString(),
      };
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  const records = () => (preview ? examples() : state.tickets);
  function dashboard() {
    const tickets = records(),
      today = new Date();
    const days = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(today);
      day.setDate(day.getDate() + i - 6);
      const same = (v) => new Date(v).toDateString() === day.toDateString();
      return [
        day.toLocaleDateString('tr-TR', { weekday: 'short' }),
        tickets.filter((t) => same(t.createdAt)).length,
        preview
          ? tickets.filter((t) => t.status === 'closed' && same(t.updatedAt)).length
          : tickets.reduce(
              (n, t) => n + t.events.filter((e) => e.type === 'close' && same(e.createdAt)).length,
              0,
            ),
      ];
    });
    const max = Math.max(4, ...days.flatMap((d) => d.slice(1)));
    let offset = 0;
    const counts = Object.keys(statuses).map((k) => tickets.filter((t) => t.status === k).length);
    const rings = counts
      .map((c, i) => {
        const pct = (100 * c) / (tickets.length || 1),
          start = offset;
        offset += pct;
        return c
          ? `<circle class="series s${i}" cx="60" cy="60" r="51" pathLength="100" stroke-dasharray="${pct} 100" stroke-dashoffset="-${start}"/>`
          : '';
      })
      .join('');
    return `<section class="welcome panorama">
      <div><small>${today.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}</small>
      <h1>Merhaba, ${esc(me.name.split(' ')[0])}</h1>
      <span>${preview ? 'Örnek verileri görüntülüyorsun.' : counts[0] ? counts[0] + ' talep havuzda atama bekliyor.' : 'Havuzda atama bekleyen talep yok.'}</span></div>
      ${demoMode ? button('preview', preview ? 'Gerçek verilere dön' : 'Örnek görünüm', 'demo-toggle') : ''}
    </section>
    <div class="metrics">${Object.entries(groups)
      .map(
        ([k, [label, key, test]], i) => `
     <button class="metric s${[1, 0, 2, 3][i]}" data-filter="${k}" aria-pressed="${segment === k}">
      <span>${metricArt(i)}</span><b>${label}</b><strong>${tickets.filter(test).length}</strong>${icon('arrow')}
     </button>`,
      )
      .join('')}</div>
    <div class="charts">
      <section class="chart"><div class="chart-title"><h2>Talep hareketleri</h2><small>Son 7 gün</small></div>
      <div class="legend"><span class="s0">Yeni talep</span><span class="s3">Kapatma işlemi</span></div>
      <div class="plot">${days.map(([day, a, c], i) => `<div style="--i:${i}" class="day" tabindex="0" role="img" aria-label="${day} · ${a} açılan, ${c} kapanan" data-summary="${a} açılan · ${c} kapanan"><div>${[a, c].map((n, j) => `<div class="bar s${j ? 3 : 0}" style="height:${(n * 85) / max}%"><b>${n || ''}</b></div>`).join('')}</div><small>${day}</small></div>`).join('')}
      ${days.every((d) => !d[1] && !d[2]) ? '<span class="no-data">Son 7 günde hareket yok</span>' : ''}</div></section>
      <section class="chart"><div class="chart-title"><h2>Durum dağılımı</h2><small>Tüm zamanlar</small></div>
      <div class="distribution"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51"/>${rings}</svg><strong>${tickets.length}</strong><small>Toplam</small></div>
      <div class="keys">${Object.values(statuses)
        .map(
          (label, i) =>
            `<span class="s${i}">${statusIcon(Object.keys(statuses)[i])}${label}<b>${counts[i]}</b></span>`,
        )
        .join('')}</div></div></section>
    </div>
    <div class="queue-title"><h2 id="queue-name">${groups[segment][0]}</h2><input id="search" type="search" aria-label="Talep ara" placeholder="Listede numara, başlık, kişi, kategori…" value="${esc(query)}"></div>`;
  }
  function pages() {
    const open = (t) => t.status !== 'closed';
    const entries =
      me.role === 'staff'
        ? { mine: ['Taleplerim', 'requests', open] }
        : {
            dashboard: ['Genel bakış', 'catalog'],
            pool: ['Talep havuzu', 'inbox', (t) => open(t) && !t.assigneeId],
            mine: ['Üzerimdeki talepler', 'my-tickets', (t) => open(t) && t.assigneeId === me.id],
            team: ['Ekip işleri', 'teams', (t) => open(t) && t.assigneeId],
          };
    entries.closed = ['Kapatılanlar', 'check', (t) => !open(t)];
    if (me.role === 'admin') {
      entries.users = ['Personel', 'users'];
      entries.reports = ['Raporlar', 'activity'];
    }
    return entries;
  }
  let priority = '',
    order = 'smart';
  const categories = {
    Donanım: 'assets',
    Yazılım: 'software',
    'Ağ ve internet': 'network',
    'Hesap ve erişim': 'access',
    Diğer: 'requests',
  };
  const urgency = ['Normal', 'İşimi yavaşlatıyor', 'İşimi engelliyor'];
  const draftKey = () => 'dfTicketDraft-' + me.id;
  const flowBot = `<svg class="flow-bot" viewBox="0 0 240 210" aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="shell-glass" x2=".7" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#efffff"/><stop offset=".77" stop-color="#99def8"/><stop offset="1" stop-color="#3090bd"/></linearGradient>
<linearGradient id="bot-trim" x2=".2" y2="1"><stop stop-color="#aaffff"/><stop offset=".42" stop-color="#00c2ff"/><stop offset="1" stop-color="#005998"/></linearGradient>
<linearGradient id="visor" x2=".25" y2="1"><stop stop-color="#006189"/><stop offset=".4" stop-color="#002640"/><stop offset="1" stop-color="#001225"/></linearGradient>
<radialGradient id="thrust"><stop stop-color="white"/><stop offset=".35" stop-color="#7befff"/><stop offset="1" stop-color="#00c2ff" stop-opacity="0"/></radialGradient>
</defs>
<g transform="rotate(-10 120 100)">
<ellipse class="jet" cx="124" cy="172" rx="14" ry="32" fill="url(#thrust)"/>
<path d="M107 146l5 14q13 5 25 0l3-16" fill="url(#bot-trim)" stroke="#004669" stroke-width="3"/>
<path d="M88 109Q87 159 125 155Q157 153 155 105Z" fill="url(#shell-glass)" stroke="#b4f6ff" stroke-width="2"/>
<path d="M113 128h10a7 7 0 010 14h-10v-5h10a2 2 0 000-4h-10Z" fill="#007ea7"/>
<g class="wave-hand" stroke="#d2fcff" stroke-width="2">
<path d="M85 122Q73 115 65 105" stroke="#004762" stroke-width="12" stroke-linecap="round"/>
<rect width="26" height="39" rx="13" transform="rotate(-27 56 99)" x="43" y="78" fill="url(#shell-glass)"/>
<path d="M38 76l-8-6m19-2-3-10m-15 31-11-1" stroke-linecap="round" stroke="#7befff" stroke-width="3"/>
</g>
<rect x="158" y="108" width="23" height="41" rx="12" transform="rotate(-32 170 128)" fill="url(#shell-glass)" stroke="#b4f6ff" stroke-width="2"/>
<path d="M132 44l9-22" stroke="#8eeeff" stroke-width="4"/>
<circle cx="142" cy="21" r="7" fill="url(#bot-trim)" stroke="#fff" stroke-width="2"/>
<rect x="69" y="36" width="112" height="86" rx="41" fill="url(#shell-glass)" stroke="#eaffff" stroke-width="2"/>
<rect x="66" y="61" width="17" height="35" rx="9" fill="url(#bot-trim)"/>
<rect x="76" y="49" width="89" height="61" rx="29" fill="url(#visor)" stroke="#55bfe4" stroke-width="3"/>
<path d="M86 72Q91 55 112 56H135" stroke="white" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>
<g stroke="#7befff" stroke-linecap="round" class="bot-face">
<path class="blink" d="M101 74v9m35-9v9" stroke-width="7"/>
<path d="M113 91q6 6 12 0" stroke-width="3"/>
</g>
<path d="M174 85q0 25-33 20" stroke="#00668b" stroke-width="4"/>
<rect x="132" y="100" width="14" height="8" rx="4" fill="#00c2ff"/>
<rect x="165" y="61" width="22" height="37" rx="11" fill="url(#bot-trim)" stroke="#b4f6ff" stroke-width="2"/>
<path d="M179 72v12" stroke="white" stroke-width="3" stroke-linecap="round"/>
</g></svg>`;
  const flight = `<svg class="df-plane" xmlns="http://www.w3.org/2000/svg" width="220" height="110" viewBox="0 0 220 110" aria-hidden="true" focusable="false" fill="none">
  <defs>
    <linearGradient id="dfFold" x2=".65" y2="1">
      <stop stop-color="white"/><stop offset=".42" stop-color="var(--wing)"/><stop offset="1" stop-color="var(--edge)"/>
    </linearGradient>
    <linearGradient id="dfWing" x1=".25" y1=".14" x2=".74" y2="1">
      <stop stop-color="white"/><stop offset=".35" stop-color="var(--wing)"/><stop offset=".98" stop-color="var(--tip)"/>
    </linearGradient>
    <radialGradient id="dfVapor">
      <stop stop-color="var(--edge)" stop-opacity=".38"/><stop offset="1" stop-color="var(--edge)" stop-opacity="0"/>
    </radialGradient>
    <path id="dfSpark" d="M0 -7 Q.8 -.8 6 0 Q.8 .8 0 7 Q-.8 .8 -6 0 Q-.8 -.8 0 -7"/>
  </defs>
  <ellipse cx="133" cy="50" rx="86" ry="49" fill="url(#dfVapor)" opacity=".68"/>
  <ellipse cx="134" cy="95" rx="41" ry="5" fill="url(#dfVapor)"/>
  <path class="df-route" d="M7 72C36 97 78 74 63 57C51 43 30 72 60 83Q84 92 114 66" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="4 6" opacity=".78"/>
  <g fill="currentColor">
    <use href="#dfSpark" x="74" y="24" class="df-star"/>
    <use href="#dfSpark" x="184" y="54" class="df-star"/>
    <use href="#dfSpark" x="165" y="86" class="df-star"/>
    <circle cx="33" cy="43" r="2"/><circle cx="93" cy="63" r="1.5"/><circle cx="195" cy="34" r="1.6"/><circle cx="50" cy="94" r="1.3"/>
  </g>
  <g class="df-flight" stroke-linejoin="round" stroke-width="1.1">
    <path d="M112 56L116 79L173 13Z" fill="var(--tip)" stroke="var(--edge)"/>
    <path d="M116 79L140 66L173 13L122 59Z" fill="var(--edge)" stroke="var(--edge)"/>
    <path d="M83 42L173 13L112 56Z" fill="url(#dfFold)" stroke="var(--rim)"/>
    <path d="M122 59L173 13L151 83Z" fill="url(#dfWing)" stroke="var(--rim)"/>
    <path d="M112 56L173 13L122 59L116 79L119 58L165 20Z" fill="var(--wing)"/>
    <path d="M92 42L132 30M151 76L163 39" stroke="white" stroke-opacity=".74" stroke-linecap="round"/>
  </g>
</svg>`;
  function intro(staff, title) {
    const tips = {
      pool: 'Henüz kimseye atanmayan talepler burada. Bir talebi açıp “Üzerime al” ile çalışmaya başla.',
      mine: staff
        ? 'Açık taleplerini takip et veya IT ekibine yeni bir sorun bildir.'
        : 'Üstlendiğin talepleri takip et. Çözüm hazır olduğunda talebi açıp kapatabilirsin.',
      team: 'Menüdeki ekip sayısına senin üzerindeki açık talepler de dahildir.',
      closed: staff
        ? 'Çözüm notuna bakmak veya sorun sürüyorsa talebi yeniden açmak için bir kayıt seç.'
        : 'Çözüm notlarını incele. Yeniden açılan talepler ortak havuza döner.',
      users: 'Hesapları ve erişim rollerini buradan yönet.',
      reports: 'Ekipteki iş dağılımını ve en sık karşılaşılan sorunları incele.',
    };
    const home = staff && page === 'mine';
    return `<section class="page-banner panorama ${home ? 'home' : ''}"><div>
    <small>${home ? 'Merhaba, ' + esc(me.name.split(' ')[0]) : staff ? 'Destek geçmişi' : roles[me.role]}</small>
    <h1>${home ? (state.tickets.some((t) => t.status !== 'closed') ? 'Aktif taleplerin' : 'Nasıl yardımcı olabiliriz?') : title}</h1><p>${tips[page]}</p></div>
    ${page === 'users' ? button('add', icon('plus') + ' Personel ekle', 'primary') : ''}</section>
    ${home ? staffFocus() : ''}
    ${
      page === 'reports'
        ? ''
        : `<div class="queue-title"><h2>${home ? 'Taleplerim' : page === 'users' ? 'Hesaplar' : 'Talep listesi'}</h2>
      <input id="search" type="search" aria-label="Ara" placeholder="${page === 'users' ? 'Personel ara…' : 'Listede numara, başlık, kişi, kategori…'}" value="${esc(query)}"></div>`
    }`;
  }
  function controls() {
    return `${page === 'team' ? '<div class="switches"><button data-scope="everyone" aria-pressed="' + !excludeSelf + '">Tüm ekip</button><button data-scope="others" aria-pressed="' + excludeSelf + '">Ben hariç</button></div>' : ''}<div class="tools"><select id="priority" aria-label="Aciliyet"><option value="">Tüm aciliyetler</option>${urgency.map((x) => `<option ${priority === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
    <select id="order" aria-label="Sıralama"><option value="smart">Önerilen sıra</option><option value="recent" ${order === 'recent' ? 'selected' : ''}>Son güncellenen</option><option value="old" ${order === 'old' ? 'selected' : ''}>En eski talep</option><option value="urgent" ${order === 'urgent' ? 'selected' : ''}>Önce acil işler</option></select>
    <small id="result-count" role="status"></small></div>`;
  }
  let stopGuide, updateGuide;
  function guide() {
    if (panel.open) return;
    const staff = me.role === 'staff';
    const home = staff ? 'mine' : 'dashboard';
    const session = {
      page,
      segment,
      query,
      priority,
      order,
      excludeSelf,
      limit,
      preview,
      top: scrollY,
      rail: $('aside').scrollTop,
    };
    const steps = staff
      ? [
          [
            'mine',
            '.rail-create',
            'Yeni talep aç',
            'Buradan sorununu IT ekibine iletebilirsin. Kaydedilmiş bir taslağın varsa devam etme seçeneği de burada.',
          ],
          ['mine', '.home-grid .category-tile, .focus-ticket', '', ''],
          [
            'mine',
            '#search',
            'Talebini bul',
            'Talep numarasını, başlığı veya kategoriyi yaz. Alttaki filtrelerden aciliyeti ve sıralamayı değiştirebilirsin.',
          ],
          [
            'mine',
            '#list .ticket-item, #list .empty > div',
            'Yanıtları takip et',
            'Açık talebini seçerek son durumu görebilir ve Yazışmalar bölümünden IT ekibine mesaj gönderebilirsin.',
          ],
          [
            'closed',
            'nav [data-page=closed]',
            'Çözümleri incele',
            'Kapatılanlar bölümünden çözüm notunu okuyabilirsin. Sorun devam ediyorsa talebi yeniden açabilirsin.',
          ],
        ]
      : [
          [
            'dashboard',
            '[data-filter=open]',
            'Açık talepleri gör',
            'Bu kartlar alttaki listeyi süzer. Atama bekleyenleri, üzerindeki işleri ve kapanan talepleri ayrı ayrı görebilirsin.',
          ],
          [
            'dashboard',
            '.rail-create',
            'Tüm taleplerde ara',
            'Buradan veya Ctrl + K ile her sayfada numara, başlık, kişi ya da kategori arayabilirsin.',
          ],
          [
            'pool',
            '[data-page=pool]',
            'Havuzu kontrol et',
            'Henüz atanmamış talepler burada toplanır. Önerilen sırada işi engelleyen talepleri önce görürsün.',
          ],
          [
            'pool',
            '#list .take, #list .empty > div',
            'Talebi üstlen',
            'Talep geldiğinde satırdaki Üzerime al düğmesiyle çalışmaya başla. Talep senin listene geçer.',
          ],
          [
            'mine',
            '[data-page=mine]',
            'Yanıt yaz veya not bırak',
            'Üstlendiğin talebi aç. Personele yanıt bölümünü talep sahibi de görür. Dahili notları yalnızca IT ekibi okur.',
          ],
          [
            'mine',
            '#list .row, #list .empty > div',
            'Takip et ve kapat',
            'Talep detayında bekleme nedeni ve takip tarihi seçebilirsin. Sorun çözülünce Talebi kapat ile çözümünü kaydet.',
          ],
          [
            'team',
            '.switches',
            'Ekip işlerini ayır',
            'Tüm ekip sana atanmış işleri de içerir. Yalnızca diğer çalışanları görmek için Ben hariç seçeneğini kullan.',
          ],
          [
            'dashboard',
            '.chart',
            'Haftayı incele',
            'Bu grafikte son yedi günün yeni talepleri ve kapatma işlemleri yer alır. Yeniden açılan bir talebin önceki kapanışı sayılmaya devam eder.',
          ],
          ...(me.role === 'admin'
            ? [
                [
                  'users',
                  '[data-do=add]',
                  'Personel hesabı oluştur',
                  'Yeni çalışan için kullanıcı adı, departman ve yetki belirle. Mobilde Personel ve Raporlar sayfalarını Diğer menüsünde bulabilirsin.',
                ],
                [
                  'users',
                  '[data-account]',
                  'Hesapları düzenle',
                  'Düzenle ile rolü değiştirebilir veya hesabı pasifleştirebilirsin. Açık görev varsa yeni sorumlusunu seç.',
                ],
                [
                  'reports',
                  '.df-dates',
                  'Dönem seç',
                  'Burada seçtiğin tarihler arasında açılan taleplerin ilk yanıt süresini, yeniden açılma oranını ve iş dağılımını inceleyebilirsin.',
                ],
              ]
            : []),
        ];
    steps.push(
      [
        home,
        '[data-do=updates]',
        'Bildirimleri takip et',
        staff
          ? 'Yeni yanıtları buradan açabilirsin. Bir bildirimi okumak diğerlerini etkilemez.'
          : 'Okunmamış hareketleri burada bulabilirsin. Ayarlar sekmesinde yeni talep sesini seçebilir ve deneyebilirsin.',
      ],
      [
        home,
        '#workspace-motion, #theme-toggle',
        'Görünümü kişiselleştir',
        'Hareketi duraklatabilir ve güneş ya da ay simgesiyle temayı değiştirebilirsin. Tercihlerin bu tarayıcıda saklanır.',
      ],
    );
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let index = 0,
      frameId;
    alerts.hideNotice();
    panel.classList.add('tour');
    panel.setAttribute('aria-label', 'DeskFlow kullanım rehberi');
    panel.innerHTML = `<div class="tour-frame" aria-hidden="true"></div><section class="tour-card">
 <div class="tour-top"><b></b><button data-do="dismiss" aria-label="Rehberi kapat">${icon('close')}</button></div>
 <div class="tour-meter"><i></i></div>
 <div aria-live="polite" aria-atomic="true"><h2></h2><p></p></div>
 <button data-do="toggle-tips">${tipsOff() ? 'İpuçlarını göster' : 'İpuçlarını gizle'}</button>
 <div class="tour-actions"><button data-skip data-do="dismiss">Rehberi atla</button><button data-back>Geri</button><button class="primary" data-next>İleri</button></div></section>`;
    const card = $('.tour-card'),
      frame = $('.tour-frame'),
      next = $('[data-next]'),
      back = $('[data-back]');
    panel.showModal();
    function target() {
      return (
        [...root.querySelectorAll(steps[index][1])].find((el) => el.getClientRects().length) || $('.panorama')
      );
    }
    function position() {
      const r = target().getBoundingClientRect(),
        gap = 16;
      const w = innerWidth,
        h = innerHeight;
      let left = Math.max(5, r.left - 6),
        top = Math.max(5, r.top - 6);
      let right = Math.min(w - 5, r.right + 6),
        bottom = Math.min(h - 5, r.bottom + 6);
      const cw = card.offsetWidth,
        ch = card.offsetHeight;
      let x = (left + right - cw) / 2,
        y = bottom + gap;
      if (right + gap + cw < w - 8) {
        x = right + gap;
        y = (top + bottom - ch) / 2;
      } else if (left - gap - cw > 8) {
        x = left - gap - cw;
        y = (top + bottom - ch) / 2;
      } else if (top > h - bottom) {
        y = Math.max(10, top - gap - ch);
        top = Math.max(top, y + ch + gap);
      } else {
        y = Math.min(h - ch - 10, bottom + gap);
        bottom = Math.min(bottom, y - gap);
      }
      Object.assign(frame.style, {
        left: left + 'px',
        top: top + 'px',
        width: right - left + 'px',
        height: bottom - top + 'px',
      });
      card.style.left = Math.max(10, Math.min(w - cw - 10, x)) + 'px';
      card.style.top = Math.max(10, Math.min(h - ch - 10, y)) + 'px';
    }
    function layout() {
      cancelAnimationFrame(frameId);
      const el = target();
      const rect = el.getBoundingClientRect();
      if (!el.closest('.mobile-dock')) {
        const full = rect.width + card.offsetWidth + 48 > innerWidth;
        const align =
          full && rect.top > innerHeight * 0.28 && rect.bottom < innerHeight * 0.72 ? 'start' : 'nearest';
        el.scrollIntoView({ block: align, inline: 'nearest', behavior: 'instant' });
      }
      position();
      frameId = requestAnimationFrame(position);
    }
    function step() {
      let [dest, , title, copy] = steps[index];
      if (dest !== page || index === 0) {
        page = dest;
        preview = false;
        segment = 'open';
        resetFilters();
        render();
        window.scrollTo(0, 0);
      }
      if (!title) {
        const active = !!$('.focus-ticket');
        title = active ? 'Son yanıtı gör' : 'Bir kategori seç';
        copy = active
          ? 'Güncel talebini bu karttan açabilirsin. Yeni bir sorun için Yeni talep düğmesini kullan.'
          : 'Sorununa en yakın kartı seç. Açılan formda dosya ekleyebilir veya Ctrl + V ile ekran görüntüsü yapıştırabilirsin.';
      }
      $('.tour-top b').textContent = `Kullanım rehberi · ${index + 1} / ${steps.length}`;
      $('.tour-meter i').style.width = ((index + 1) / steps.length) * 100 + '%';
      card.querySelector('h2').textContent = title;
      card.querySelector('p').textContent = copy;
      card.querySelector('[data-do=toggle-tips]').hidden = index !== steps.length - 1;
      next.textContent = index === steps.length - 1 ? 'Bitir' : 'İleri';
      back.disabled = !index;
      card.querySelector('[data-skip]').hidden = index === steps.length - 1;
      card.scrollTop = 0;
      layout();
    }
    updateGuide = layout;
    stopGuide = () => {
      stopGuide = null;
      updateGuide = null;
      controller.abort();
      cancelAnimationFrame(frameId);
      panel.classList.remove('tour');
      ({ page, segment, query, priority, order, excludeSelf, limit, preview } = session);
      render();
      window.scrollTo(0, session.top);
      $('aside').scrollTop = session.rail;
      const trigger = [...root.querySelectorAll('.rail-help,.head-tools [data-do=guide]')].find(
        (el) => el.getClientRects().length,
      );
      trigger?.focus({ preventScroll: true });
    };
    next.onclick = () => {
      if (index === steps.length - 1) return dismiss();
      index++;
      step();
    };
    back.onclick = () => {
      if (index) {
        index--;
        step();
        if (!index) next.focus({ preventScroll: true });
      }
    };
    panel.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          (e.key === 'ArrowRight' ? next : back).click();
        }
      },
      options,
    );
    window.addEventListener('resize', layout, options);
    window.addEventListener('scroll', position, options);

    step();
    next.focus({ preventScroll: true });
  }
  function metricArt(index) {
    const id = 'df-stat-' + index;
    const grad = (key, stops, direction = 'x2=".35" y2="1"') =>
      `<linearGradient id="${id}-${key}" ${direction}>${stops.map((color, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="var(--${color})"/>`).join('')}</linearGradient>`;
    const metal = `url(#${id}-metal)`,
      glass = `url(#${id}-glass)`,
      rim = `url(#${id}-rim)`,
      shade = `url(#${id}-shade)`;
    const spark = (x, y, size) =>
      `<g transform="translate(${x} ${y}) scale(${size})"><path class="stat-spark" fill="var(--ice)" d="M0-6Q.6-.6 5 0Q.6.6 0 6Q-.6.6-5 0Q-.6-.6 0-6"/></g>`;
    const shapes = [
      `<g transform="rotate(-12 50 40)">
      <rect x="24" y="12" width="53" height="39" rx="6" fill="${rim}" stroke="var(--glint)"/>
      <rect x="20" y="17" width="54" height="39" rx="6" fill="${metal}"/>
      <path d="M22 21h54q5 0 5 5v9a6 6 0 0 0 0 12v9q0 6-6 6H22q-6 0-6-6v-9a6 6 0 0 0 0-12v-8q0-6 6-6Z" fill="${shade}" transform="translate(1 4)"/>
      <path d="M22 21h54q5 0 5 5v9a6 6 0 0 0 0 12v9q0 6-6 6H22q-6 0-6-6v-9a6 6 0 0 0 0-12v-8q0-6 6-6Z" fill="${glass}" stroke="${metal}" stroke-width="2"/>
      <path d="M61 24v36" stroke="var(--ice)" stroke-dasharray="2 4" stroke-width="2"/>
      <path d="M31 35h19m-19 8h13" stroke="var(--ice)" stroke-width="4"/>
      <path d="M31 51h21" stroke="var(--glint)" stroke-width="2"/>
      <path d="M20 31v-3q0-4 4-4h18" stroke="white" stroke-opacity=".8" stroke-width="1.5"/>
    </g>`,
      `<g transform="rotate(-9 50 40)">
      <path d="M22 45V36a28 28 0 0 1 56 0v9" stroke="${shade}" stroke-width="10"/>
      <path d="M22 41v-7a28 28 0 0 1 56 0v7" stroke="${metal}" stroke-width="7"/>
      <path d="M20 29Q23 10 43 5" stroke="white" stroke-opacity=".85" stroke-width="1.7"/>
      <path d="M75 47q2 18-21 18" stroke="${rim}" stroke-width="4"/>
      <rect x="44" y="61" width="17" height="8" rx="4" fill="${metal}"/>
      ${[0, 1]
        .map(
          (side) => `<g transform="${side ? 'translate(100 0) scale(-1 1)' : 'translate(0 0)'}">
        <rect x="13" y="34" width="20" height="23" rx="9" fill="${rim}"/>
        <rect x="20" y="29" width="16" height="32" rx="7" fill="${shade}" stroke="${rim}"/>
        <rect x="18" y="28" width="14" height="31" rx="6" fill="${glass}" stroke="${metal}" stroke-width="1.5"/>
        <path d="M21 42v-8q0-3 4-3" stroke="white" stroke-opacity=".86" stroke-width="2"/>
      </g>`,
        )
        .join('')}
    </g>`,
      `<path d="M14 42l14-18 42-5 16 18-2 21-59 7Z" fill="${shade}" stroke="${rim}" stroke-width="3"/>
    <path d="M14 42l14-18 42-5 16 18" stroke="${metal}" stroke-width="3"/>
    <path d="M14 42l20-2 8 8 19-2 6-9 19-1v20q0 5-6 6l-58 6q-8 0-8-7Z" fill="${glass}" stroke="${rim}" stroke-width="2"/>
    <path d="M15 42l19-2 8 8 19-2 6-9 18-1M18 47v11" stroke="var(--ice)" stroke-width="2"/>
    <path d="M27 57l9-1" stroke="var(--glint)" stroke-width="3"/>
    <g class="stat-spark"><path d="M44 7l12-1v16l10-1-16 19-16-16 10-1Z" fill="${shade}" transform="translate(1 3)"/>
    <path d="M44 7l12-1v16l10-1-16 19-16-16 10-1Z" fill="${metal}" stroke="var(--ice)" stroke-width="1.4"/></g>`,
      `<g transform="rotate(15 50 39)">
      <ellipse cx="55" cy="37" rx="27" ry="32" fill="${shade}" stroke="${rim}" stroke-width="2"/>
      <ellipse cx="49" cy="37" rx="27" ry="32" fill="${rim}" stroke="${metal}" stroke-width="2.5"/>
      <ellipse cx="49" cy="37" rx="23" ry="27" fill="${glass}" stroke="var(--glint)" stroke-width="1.2"/>
      <path d="M26 31Q30 12 45 9" stroke="white" stroke-width="2" opacity=".8"/>
      <path d="M35 39l11 9 15-24" stroke="${shade}" stroke-width="8" transform="translate(1 3)"/>
      <path d="M35 39l11 9 15-24" stroke="var(--ice)" stroke-width="7"/>
    </g>`,
    ];
    return `<svg class="stat-art" viewBox="0 0 100 80" fill="none" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">
    <defs>${grad('metal', ['ice', 'glint', 'gem'])}${grad('glass', ['glint', 'gem', 'depth'], 'x2=".7" y2="1"')}${grad('rim', ['glint', 'gem', 'depth', 'glint'], 'x2="1" y2=".3"')}${grad('shade', ['gem', 'depth', 'depth'])}
    <radialGradient id="${id}-shadow"><stop stop-color="var(--gem)" stop-opacity=".55"/><stop offset="1" stop-color="var(--gem)" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="50" cy="74" rx="33" ry="5" fill="url(#${id}-shadow)"/>
    ${shapes[index]}${spark(12, 19, 0.8)}${spark(87, 13, 0.58)}${spark(90, 57, 0.45)}
  </svg>`;
  }
  function progress(t) {
    const pos = t.status === 'new' ? 0 : t.status === 'closed' ? 2 : 1;
    return `<ol class="track">${['Açıldı', t.status === 'waiting' ? 'Beklemede' : 'İşlemde', 'Kapatıldı'].map((label, i) => `<li ${i === pos ? 'aria-current="step"' : ''} class="${i <= pos ? 'reached' : ''}">${i < pos ? icon('check') : '<span></span>'}${label}</li>`).join('')}</ol>`;
  }
  function resetFilters() {
    query = '';
    priority = '';
    order = 'smart';
    excludeSelf = false;
    limit = 20;
  }
  function entrance() {
    const el = $('.content');
    if (
      el &&
      !(
        document.documentElement.classList.contains('quiet-motion') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      )
    ) {
      el.animate(
        [
          { opacity: 0.4, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 240, easing: 'ease-out' },
      );
      el.querySelectorAll('.metric,.chart,.queue-title,.tools,.df-overview,.focus-ticket').forEach((card, i) =>
        card.animate(
          [
            { opacity: 0, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 270, delay: Math.min(i * 36, 170), fill: 'backwards', easing: 'ease-out' },
        ),
      );
    }
  }
  const quickIssues = [
    ['network', 'VPN bağlantısı', 2, 'VPN bağlantısı kuramıyorum'],
    ['access', 'Hesap erişimi', 3, 'Hesabıma giriş yapamıyorum'],
    ['assets', 'Yazıcı sorunu', 0, 'Yazıcıdan çıktı alamıyorum'],
  ];
  const staffTips = [
    ['Ekran görüntüsü ekle', 'Talep formunda <kbd>Ctrl</kbd> + <kbd>V</kbd> ile ekran görüntüsünü yapıştır.', 1],
    ['IT ekibine yaz', 'Talebini açıp Yazışmalar bölümünden yeni bilgi paylaş.', 4],
    ['Sorun devam mı ediyor?', 'Kapatılanlar bölümünde ilgili talebi yeniden açabilirsin.', 0],
  ];
  const itTips = [
    ['Talebi üstlen', 'Havuzdaki talebi açıp Üzerime al ile kendi listene taşı.', 0],
    ['Dahili not bırak', 'Yalnızca IT ekibiyle paylaşacağın mesajlarda Dahili not seçeneğini kullan.', 4],
    ['Sesi ayarla', 'Yeni talep sesini Bildirimler içindeki Ayarlar sekmesinden değiştirebilirsin.', 2],
  ];
  const managerTips = [
    ['İş yükünü incele', 'Raporlar bölümünde ekipteki açık ve kapanan görevleri karşılaştır.', 1],
    ['Ekibe katılanlar', 'Personel bölümünden hesap açabilir ve erişim rolünü seçebilirsin.', 3],
    ['Görevi devret', 'Talep detayında Görevi ata veya devret ile sorumluyu değiştirebilirsin.', 4],
  ];
  function operationsRail() {
    return `<section class="rail-tips" aria-label="Destek ipuçları">${sideTip()}</section>
      <button type="button" data-do="rail-guide" class="rail-help">${icon('knowledge')}Kullanım rehberi${icon('arrow')}</button>`;
  }
  function findTickets() {
    if (!me || me.role === 'staff' || panel.open) return;
    const en = document.documentElement.lang === 'en';
    const tr = (a, b) => (en ? b : a);
    show(
      tr('Talep ara', 'Search tickets'),
      `
      <label class="finder-label">${icon('search')}
        <input id="ticket-find" type="search" aria-label="${tr('Tüm taleplerde ara', 'Search all tickets')}" placeholder="${window.innerWidth < 450 ? tr('Talep ara…', 'Search tickets…') : tr('Numara, başlık, kişi veya kategori…', 'Ticket ID, title, person or category…')}" autocomplete="off" autofocus aria-controls="matches">
      </label>
      <button class="clear-query" type="button">${tr('Temizle', 'Clear')}</button>
      <div class="lookup-tools"><div class="finder-tabs">${(en ? ['All', 'Open', 'Urgent', 'Closed'] : ['Tümü', 'Açık', 'Acil', 'Kapalı']).map((s, i) => `<button type="button" aria-pressed="${i === 0}">${s}</button>`).join('')}</div><small id="match-count" role="status"></small></div>
      <div id="matches"></div>
      <footer class="lookup-keys"><span><kbd>↑</kbd><kbd>↓</kbd> ${tr('Gezin', 'Navigate')}</span><span><kbd>Enter</kbd> ${tr('Talebi aç', 'Open ticket')}</span><span><kbd>Esc</kbd> ${tr('Kapat', 'Close')}</span></footer>`,
    );
    const input = $('#ticket-find'),
      box = $('#matches'),
      tabs = [...panel.querySelectorAll('.finder-tabs button')];
    let filter = 0,
      limit = 16,
      index = 0;
    panel.querySelector('.clear-query').onclick = () => {
      input.value = '';
      search();
      input.focus();
    };
    function selectRow(i, scroll = true) {
      const rows = box.querySelectorAll('[data-id]');
      if (!rows.length) return;
      index = Math.min(rows.length - 1, Math.max(0, i));
      const row = rows[index];
      box.querySelector('.picked')?.classList.remove('picked');
      row.classList.add('picked');
      input.setAttribute('aria-describedby', row.id);
      if (scroll) row.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    function search(reset = true) {
      if (reset) {
        limit = 16;
        index = 0;
        box.scrollTop = 0;
      }
      const result = state.tickets.filter(matcher(input.value)).filter((t) => {
        const open = t.status !== 'closed';
        return [true, open, open && t.priority === urgency[2], !open][filter];
      });
      $('#match-count').textContent =
        (preview ? tr('Gerçek kayıtlar · ', 'Live data · ') : '') +
        result.length +
        tr(' talep', result.length === 1 ? ' ticket' : ' tickets');
      input.removeAttribute('aria-describedby');
      box.innerHTML = result
        .slice(0, limit)
        .map(
          (t, i) => `<button id="lookup-${t.id}" class="lookup-row" data-id="${t.id}" type="button">
        <span class="lookup-kind">${icon(categories[t.category] || 'requests')}</span><span class="subject"><strong>${esc(t.title)}</strong><small>${number(t)} · ${name(t.ownerId)} · ${esc(t.category)}</small></span>${status(t)}${icon('arrow')}</button>`,
        )
        .join('');
      if (!result.length) {
        const filtered = filter || input.value.trim();
        box.innerHTML = `<div class="lookup-empty"><span class="radar">${icon('search')}</span>
          <strong>${filtered ? tr('Eşleşen talep yok', 'No matching tickets') : tr('Henüz talep yok', 'No tickets yet')}</strong>
          <p>${filtered ? tr('Başka bir kelime dene veya filtreleri temizle.', 'Try another keyword or reset the filters.') : tr('İlk talep geldiğinde burada görünecek.', 'New tickets will appear here.')}</p>
          ${filtered ? `<button type="button" class="lookup-reset">${tr('Filtreleri temizle', 'Reset filters')}</button>` : ''}</div>`;
        if (filtered)
          box.querySelector('.lookup-reset').onclick = () => {
            input.value = '';
            tabs[0].click();
          };
      }
      if (result.length > limit) {
        const more = document.createElement('button');
        more.className = 'lookup-next';
        more.type = 'button';
        more.textContent = tr('Daha fazla göster', 'Show more');
        more.onclick = () => {
          const start = limit;
          limit += 16;
          search(false);
          selectRow(start);
          input.focus({ preventScroll: true });
        };
        box.append(more);
      }
      selectRow(index, false);
    }
    tabs.forEach(
      (b, i) =>
        (b.onclick = () => {
          filter = i;
          tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
          search();
          input.focus({ preventScroll: true });
        }),
    );
    input.oninput = () => search();
    input.onkeydown = (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        box.querySelector('.picked')?.click();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (e.key === 'ArrowDown' && index === limit - 1 && box.querySelector('.lookup-next'))
          box.querySelector('.lookup-next').click();
        else selectRow(index + (e.key === 'ArrowDown' ? 1 : -1));
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        dismiss();
      }
    };
    box.onpointermove = (e) => {
      const row = e.target.closest('[data-id]');
      if (row && e.pointerType === 'mouse' && !row.classList.contains('picked'))
        selectRow([...box.children].indexOf(row), false);
    };
    search();
    input.focus();
  }
  panel.addEventListener('pointerdown', (e) => {
    if (e.target !== panel || !$('#ticket-find')) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      e.preventDefault();
      dismiss();
    }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && me && me.role !== 'staff' && !panel.open) {
      e.preventDefault();
      findTickets();
    }
  });

  let tipIndex = 0;
  function sideTip() {
    const tips = me.role === 'staff' ? staffTips : me.role === 'admin' ? managerTips : itTips;
    const [heading, copy, art] = tips[tipIndex];
    return `<div class="tip-top"><button title="İpuçlarını gizle" aria-label="İpuçlarını gizle" data-do="toggle-tips">${icon('close')}</button><span>İPUCU</span><div class="tip-art">${categoryArt(art, 'sidebar')}</div></div>
    <div class="tip-text" aria-live="polite"><strong>${heading}</strong><p>${copy}</p></div>
    <div class="tip-controls">${tips.map((t, i) => `<button type="button" data-tip="${i}" aria-label="${t[0]}" aria-pressed="${tipIndex === i}"></button>`).join('')}
    <button type="button" aria-label="Sonraki ipucu" data-tip="${(tipIndex + 1) % tips.length}" class="next-tip">${icon('arrow')}</button></div>`;
  }
  function staffRail() {
    const recent = state.tickets.slice(0, 3);
    return `<section class="rail-links"><h2>${recent.length ? 'Son talepler' : 'Hızlı başlangıç'}</h2>
      ${
        recent.length
          ? recent
              .map(
                (t) => `<button class="recent-link" data-id="${t.id}" title="${esc(t.title)}">
      <span class="rail-dot ${t.status}"></span><span><strong>${esc(t.title)}</strong><small>${number(t)} · ${statuses[t.status]}</small></span></button>`,
              )
              .join('')
          : quickIssues
              .map(
                ([i, label], k) =>
                  `<button data-issue="${k}"><span class="issue-mark">${icon(i)}</span>${label}${icon('arrow')}</button>`,
              )
              .join('')
      }
    </section>
    <section class="rail-tips" aria-label="DeskFlow ipuçları">${sideTip()}</section>
    <button class="rail-help" type="button" data-do="guide">${icon('knowledge')}Kullanım rehberi${icon('arrow')}</button>`;
  }

  document.addEventListener(
    'pointermove',
    (event) => {
      if (document.documentElement.classList.contains('quiet-motion') || event.pointerType !== 'mouse') return;
      const tile = event.target.closest('.category-tile,.operations .metric');
      if (!tile) return;
      const rect = tile.getBoundingClientRect();
      tile.style.setProperty('--px', event.clientX - rect.left + 'px');
      tile.style.setProperty('--py', event.clientY - rect.top + 'px');
    },
    { passive: true },
  );
  function mountHelper() {
    const widget = document.createElement('div');
    widget.id = 'df-helper';
    const staff = me.role === 'staff',
      admin = me.role === 'admin';
    const lang = (tr, en) => (document.documentElement.lang === 'en' ? en : tr);
    const robot = flowBot
      .replace('rotate(-10 120 100)', 'rotate(9 120 100)')
      .replace('M113 91q6 6 12 0', 'M109 90q10 10 20 0')
      .replace(
        '</g></svg>',
        '<g class="helper-tablet"><rect x="70" y="124" width="96" height="51" rx="10" fill="#003855" stroke="#9beeff" stroke-width="4"/><path d="M89 142h52m-52 14h30" stroke="#72eeff" stroke-width="5" stroke-linecap="round"/><ellipse cx="75" cy="149" rx="11" ry="14" fill="url(#shell-glass)"/><ellipse cx="165" cy="149" rx="11" ry="14" fill="url(#shell-glass)"/></g></g></svg>',
      )
      .replaceAll('id="', 'id="helper-')
      .replaceAll('url(#', 'url(#helper-');
    widget.innerHTML = `<button type="button" class="ask-launch" aria-controls="ask-window" aria-expanded="false">${robot}</button>
    <section id="ask-window" role="region" aria-labelledby="ask-heading" hidden>
      <div class="ask-top"><div><strong id="ask-heading"></strong><small></small></div><button type="button" class="ask-close">${icon('close')}</button></div>
      <div class="ask-log" role="log" aria-live="polite" aria-relevant="additions"></div>
      <form class="ask-input"><input required maxlength="360" autocomplete="off"><button class="primary">${icon('arrow')}</button></form>
    </section>`;
    $('.support').append(widget);
    const get = (s) => widget.querySelector(s),
      launch = get('.ask-launch'),
      win = get('section'),
      log = get('.ask-log'),
      input = get('input');
    const employee = () => me.name.trim().split(/\s+/)[0];
    const choose = (tr, en, action) => [lang(tr, en), action];
    const pageLink = (tr, en, key) => choose(tr, en, () => $(`aside [data-page="${key}"]`)?.click());
    const createLink = choose('Yeni talep', 'New ticket', () => newRequest());
    const guideLink = choose('Rehberi aç', 'Start tour', guide);
    const mine = pageLink('Taleplerimi göster', 'My tickets', 'mine');
    const pool = pageLink('Havuza git', 'Open queue', 'pool');
    const closed = pageLink('Kapatılanlar', 'Closed tickets', 'closed');
    const fixes = [
      [
        /yazici|printer|cikti alam|baski alam|print etm|can't print|cannot print/,
        0,
        'Yazıcıyı birlikte kontrol edelim.\n1. Ekranda hata var mı? Kâğıt ve toner seviyesine bak.\n2. Yazdırırken doğru yazıcıyı seçtiğinden emin ol.\n3. USB kablosunu veya ağ bağlantısını kontrol et. Kendi bekleyen belgeni iptal edip tek sayfa dene.',
        'Let’s check the printer.\n1. Check the display, paper and toner.\n2. Confirm you selected the right printer.\n3. Check the cable or network. Cancel your own stuck job and try one page.',
      ],
      [
        /vpn/,
        2,
        'Önce internet bağlantını kontrol et. VPN uygulamasını kapatıp aç ve kurum profilini yeniden seç. Hata kodu varsa yazabilirsin.',
        'Check your internet connection, reopen the VPN app and reselect your work profile. Note any error code.',
      ],
      [
        /internet|wi[ -]?fi|ag baglanti|network|kablosuz/,
        2,
        'Uçak modunun kapalı olduğunu kontrol et. Kurum ağına yeniden bağlan. Kablolu bağlantıda kablonun iki ucunu kontrol et. Başka bir siteyi açmayı dene.',
        'Check airplane mode is off. Reconnect to your work network or check both ends of the cable. Try another website.',
      ],
      [
        /outlook|e-?posta|mail/,
        1,
        'İnternete bağlı olduğunu kontrol et. Çevrimdışı çalışma modunu kapat. Gönderilmeyen ileti varsa giden kutusuna bak ve web sürümünü dene.',
        'Check your connection, disable offline mode, check the outbox and try webmail.',
      ],
      [
        /monitor|ekran(im)? (gelmiyor|acilmiyor|karar|siyah|calis)|goruntu yok|display|black screen/,
        0,
        'Monitörün güç ışığını ve görüntü kablosunu kontrol et. Giriş kaynağını kabloya göre HDMI veya DisplayPort seç. Windows’ta Win + P ile görüntü modunu kontrol et.',
        'Check monitor power and the display cable. Select the matching HDMI or DisplayPort input. On Windows, check projection with Win + P.',
      ],
      [
        /bilgisayar|laptop|computer|donuyor|yavasladi/,
        0,
        'Güç ve şarj bağlantısını kontrol et. Ekran yanıt veriyorsa dosyalarını kaydet, kullanmadığın uygulamaları kapat ve yeniden başlat.',
        'Check the power supply. If the device responds, save your work, close unused apps and restart.',
      ],
      [
        /excel|word\b|uygulama|program|software|app crash/,
        1,
        'Çalışmanı kaydet. Uygulamayı kapatıp yeniden aç. Sorunun tek bir dosyada mı yoksa her dosyada mı oluştuğunu kontrol et.',
        'Save your work and reopen the app. Check whether the issue affects one file or all files.',
      ],
    ];
    let issue = null;
    const chip = (tr, en) => [lang(tr, en), () => ask(lang(tr, en)), true];
    function clearActions() {
      log.querySelectorAll('.ask-answer button').forEach((b) => b.remove());
    }
    function offer() {
      issue.stage = 'offer';
      bubble(
        lang(
          'Sorun devam ediyor. Konuşmamızdan senin için bir IT talebi hazırlayayım mı? Göndermeden önce inceleyebilirsin.',
          'Still having trouble? Shall I prepare a ticket from this chat? You can review it before sending.',
        ),
        [chip('Evet, hazırla', 'Yes, prepare it'), chip('Vazgeç', 'Cancel')],
      );
    }
    function previewIssue() {
      const summary = issue.lines.join('\n');
      const location =
        summary.match(
          /(?:\d+\.?\s*kat(?:ta)?(?:[ ,]+(?:oda\s*)?\d+)?|oda\s*\d+|kat\s*\d+|uzaktan|evden|remote|room\s*\d+|floor\s*\d+)/iu,
        )?.[0] || '';
      const impact = /engelliyor|calisamiyorum|blocked|can't work/.test(normalizeText(summary))
        ? 2
        : /yavaslat|slow/.test(normalizeText(summary))
          ? 1
          : 0;
      const review = document.createElement('form');
      review.className = 'ask-review';
      const choices = (values, english, index) =>
        values
          .map(
            (v, i) =>
              `<option value="${esc(v)}" ${index === i ? 'selected' : ''}>${esc(lang(v, english[i]))}</option>`,
          )
          .join('');
      review.innerHTML = `<strong>${lang('Talep önizlemesi', 'Review ticket')}</strong>
        <label>${lang('Başlık', 'Title')}<input name="title" required maxlength="140"></label>
        <label>${lang('Kategori', 'Category')}<select name="category">${choices(Object.keys(categories), ['Hardware', 'Software', 'Network', 'Access', 'Other'], issue.category)}</select></label>
        <label>${lang('Sorun ve ek bilgiler', 'Issue and details')}<textarea name="description" rows="3" required maxlength="2000"></textarea></label>
        <label>${lang('Konum', 'Location')}<input name="location" required maxlength="100" placeholder="${lang('Kat, oda veya uzaktan', 'Floor, room or remote')}"></label>
        <label>${lang('İşine etkisi', 'Impact')}<select name="priority">${choices(urgency, ['Normal', 'Slows me down', 'Blocks my work'], impact)}</select></label>
        <small role="status">${lang('Yalnızca bu formdaki bilgiler IT ekibine gidecek.', 'Only these fields will be sent to IT.')}</small>
        <div><button type="button">${lang('Vazgeç', 'Cancel')}</button><button class="primary">${lang('Talebi gönder', 'Submit ticket')}</button></div>`;
      review.elements.title.value = issue.lines[0].slice(0, 140);
      review.elements.description.value = summary.slice(0, 2000);
      review.elements.location.value = location;
      const composer = get('.ask-input');
      log.hidden = composer.hidden = true;
      win.append(review);
      const finish = () => {
        review.remove();
        log.hidden = composer.hidden = false;
        issue = null;
        input.focus({ preventScroll: true });
      };
      review.querySelector('button').onclick = () => {
        finish();
        bubble(lang('İptal ettim. Talep gönderilmedi.', 'Cancelled. No ticket was sent.'), suggestions());
      };
      let sending = false;
      review.onsubmit = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (sending) return;
        const payload = Object.fromEntries(new FormData(review));
        const notice = review.querySelector('small');
        if (![payload.title, payload.description, payload.location].every((v) => v.trim())) {
          notice.textContent = lang(
            'Başlık, açıklama ve konumu doldur.',
            'Enter a title, description and location.',
          );
          return;
        }
        sending = true;
        review.inert = true;
        notice.textContent = lang('Gönderiliyor…', 'Sending…');
        let created;
        try {
          created = await api('tickets', payload);
        } catch (error) {
          notice.textContent = error.message;
          review.inert = false;
          sending = false;
          return;
        }
        if (!widget.isConnected) return;
        finish();
        bubble(
          lang(`${number(created)} numaralı talebini IT ekibine ilettim.`, `${number(created)} sent to IT.`),
          [
            choose('Talebi incele', 'View ticket', async () => {
              await refresh().catch(() => {});
              if (state?.tickets.some((t) => t.id === created.id)) detail(created.id);
              else notify(lang('Liste yenilenemedi.', 'Could not refresh the list.'));
            }),
          ],
        );
        await refresh().catch(() => {});
      };
      review.elements.location.focus({ preventScroll: true });
    }
    function troubleshoot(text, q) {
      if (!staff) return false;
      const fix = fixes.find(([pattern]) => pattern.test(q));
      if (!issue && !fix) return false;
      if (issue?.stage === 'check' && /^(evet|yes)[.!]?$/.test(q)) {
        clearActions();
        issue = null;
        bubble(lang('Harika, talep açmadım.', 'Great, no ticket was created.'), suggestions());
        return true;
      }
      clearActions();
      if (/iptal|vazgec|istemiyorum|cancel|no thanks|acma\b/.test(q)) {
        issue = null;
        bubble(lang('Tamam, talep açmadım.', 'Okay, no ticket was created.'), suggestions());
        return true;
      }
      if (
        issue &&
        !/duzelmedi|olmadi|cozulmedi|calismiyor/.test(q) &&
        /^(duzeldi|cozuldu|oldu|calisiyor|evet duzeldi|fixed|it works|resolved)\b/.test(q)
      ) {
        issue = null;
        bubble(lang('Harika, talep açmaya gerek kalmadı.', 'Great, no ticket needed.'), suggestions());
        return true;
      }
      if (issue && /^(hayir|no)\b/.test(q) && issue.stage === 'offer') {
        issue = null;
        bubble(lang('Tamam, talep açmadım.', 'Okay, no ticket was created.'), suggestions());
        return true;
      }
      if (
        issue &&
        (/talep (ac|olustur|hazirla)|ticket (ac|olustur)|create (a )?ticket/.test(q) ||
          (issue.stage === 'offer' && /^(evet|olur|tamam|hazirla|yes|ok|sure|ac\b)/.test(q)))
      ) {
        previewIssue();
        return true;
      }
      if (fix && (!issue || issue.fix !== fix)) {
        issue = { fix, category: fix[1], lines: [text], stage: 'check' };
        bubble(lang(fix[2], fix[3]) + '\n\n' + lang('Sorun düzeldi mi?', 'Did that help?'), [
          chip('Düzeldi', 'Fixed'),
          chip('Düzelmedi', 'Still not working'),
        ]);
        return true;
      }
      if (!issue) return false;
      if (/rehber|rapor|bildirim|theme|guide|report|notification|^#|^df-/.test(q)) {
        issue = null;
        return false;
      }
      if (/sifre|password|parola|dogrulama kod/.test(q)) {
        bubble(lang('Parolanı veya doğrulama kodunu paylaşma.', 'Never share passwords or verification codes.'));
        return true;
      }
      if (!/^(hayir|no|duzelmedi|still not working|olmadi)[.!]?$/.test(q)) issue.lines.push(text);
      if (issue.stage === 'check' && /duzelmedi|olmadi|devam|hala|hayir|cozulmedi|still|not working|^no/.test(q))
        issue.lines.push(
          lang('Önerilerden sonra sorun devam ediyor.', 'Issue still unresolved after suggestions.'),
        );
      offer();
      return true;
    }
    function answer(text) {
      const q = normalizeText(text);
      if (troubleshoot(text, q)) return;
      const opening = staff ? createLink : pool;
      const reply = (tr, en, ...actions) => bubble(lang(tr, en), actions);
      const id = q.match(/(?:#|df[- ]?|talep\s*|ticket\s*)?(\d{1,9})\b/);
      if (id && (/#|df[- ]|talep|ticket|durum|status/.test(q) || /^\d+$/.test(q))) {
        const t = state.tickets.find((t) => t.id === Number(id[1]));
        if (!t)
          return reply(
            'Bu numarada erişebildiğin bir talep bulamadım. Numarayı kontrol eder misin?',
            'I can’t find that number among the tickets you can access. Check the number.',
            mine,
          );
        const owner = state.users.find((u) => u.id === t.assigneeId)?.name;
        return reply(
          `${number(t)} · ${statuses[t.status]}. ${owner ? 'Sorumlu ekip üyesi ' + owner + '.' : 'Henüz atanmadı.'}`,
          `${number(t)} · ${{ new: 'New', active: 'In progress', waiting: 'On hold', closed: 'Closed' }[t.status]}. ${owner ? 'Assigned to ' + owner + '.' : 'Unassigned.'}`,
          choose('Talebi aç', 'View ticket', () => detail(t.id)),
        );
      }
      if (/rehber|tur\b|guide|tour/.test(q))
        return reply(
          'Rehber her adımda ilgili alanı çerçeveyle gösterir. Ok tuşlarıyla ilerleyebilirsin.',
          'The tour highlights each control. Use the arrow keys to navigate.',
          guideLink,
        );
      if (/bildirim|ses|notification|mute|sound/.test(q))
        return reply(
          staff
            ? 'Sağ üstteki zilden yanıtları ve talep geçmişini görebilirsin.'
            : 'Sağ üstteki zile bas. Ayarlar sekmesinde yeni talep sesini açabilir, değiştirebilir ve deneyebilirsin.',
          staff
            ? 'Open the bell at the top to see replies and ticket activity.'
            : 'Open the bell and choose Settings to change or test the new ticket sound.',
          choose('Bildirimleri aç', 'Notifications', () => openInbox(staff ? 'all' : 'settings')),
        );
      if (/tema|karanlik|ayd(inlik)?\b|theme|dark mode|animasyon|dil|language/.test(q))
        return reply(
          'Üst çubukta TR ve EN ile dili, güneş veya ay ile temayı değiştir. Duraklat düğmesi hareketleri durdurur.',
          'Use TR and EN in the header to switch languages. The sun or moon changes the theme. Pause stops animations.',
        );
      if (/rapor|report|istatistik|kullanici|hesap ekle|personel ekle|add staff/.test(q)) {
        const reports = /rapor|report|istatistik/.test(q);
        if (!admin)
          return reply(
            'Bu işlem için yönetici yetkisi gerekiyor. Kurumundaki DeskFlow yöneticisine başvurabilirsin.',
            'Only admins can do this. Contact your DeskFlow administrator.',
          );
        return reports
          ? reply(
              'Raporlar sayfasında başlangıç ve bitiş tarihi seç. O dönemde açılan taleplerin yanıt sürelerini ve ekip yükünü görebilirsin.',
              'Choose dates under Reports to review response times and workload.',
              pageLink('Raporları aç', 'Reports', 'reports'),
            )
          : reply(
              'Personel sayfasında Personel ekle ile hesap oluştur. Rol değiştirmek için kişinin satırında Düzenle seçeneğini kullan.',
              'Use Add staff on the Staff page to create an account. Choose Edit to change a role.',
              pageLink('Personel', 'Staff', 'users'),
            );
      }
      if (/yeniden ac|tekrar ac|reopen|sorun devam/.test(q))
        return reply(
          'Kapatılanlar sayfasından kaydı seçip Yeniden aç düğmesine bas. Önceki çözüm geçmişte kalır.',
          'Open a closed ticket and choose Reopen. Previous solutions remain in the history.',
          closed,
        );
      if (/dosya|ekran gor|fotograf|resim|upload|attach|screenshot|file/.test(q))
        return staff
          ? reply(
              'Yeni talepte kategori seç. Dosya ekle alanına sürükle veya ekran görüntüsünü Ctrl + V ile yapıştır. En fazla 5 dosya, dosya başına 5 MB ve toplam 10 MB ekleyebilirsin.',
              'Choose a category and drag files into the form or paste a screenshot with Ctrl + V. Up to 5 files, 5 MB each and 10 MB total.',
              createLink,
            )
          : reply(
              'Talebi aç. Personelin gönderdiği ekler açıklamanın altında görünür. Görsele tıklayarak büyütebilir veya İndir ile kaydedebilirsin.',
              'Open a ticket to view attachments below the description. Click an image to enlarge it or choose Download.',
              mine,
            );
      if (/sifre|parola|password/.test(q))
        return reply(
          'Parolanı buraya yazma. Erişim sorunu için kurumundaki IT ekibine ulaş.',
          'Never enter your password here. Contact your IT team for account access.',
          opening,
        );
      if (!staff && /devret|ata\b|transfer|assign\b|bekle|hold|kapat|clos|not\b|note|cozum|resolve/.test(q))
        return reply(
          'Üzerindeki talebi aç. Görevi ata veya devret ile sorumluyu değiştir. Dahili notu yalnızca IT görür. Beklemeye al ile takip tarihi seçebilir veya Talebi kapat ile çözümünü kaydedebilirsin.',
          'Open a ticket assigned to you. Transfer it to another agent, add an IT-only internal note, set a follow-up date on hold or close it with a solution.',
          mine,
        );
      if (/takip|durum|talebim|taleplerim|yanit|mesaj|kim bak|status|my ticket|reply|track/.test(q))
        return reply(
          'Listeden talebi açarak durumunu, sorumluyu ve yazışmaları inceleyebilirsin. Buraya #DF-0001 gibi bir numara da yazabilirsin.',
          'Open a ticket to see its status, assignee and replies. You can also enter a number like #DF-0001 here.',
          mine,
          closed,
        );
      if (
        /talep|ticket|destek|ariza|bilgisayar|yazici|internet|vpn|havuz|ustlen|uzerime|claim|problem|support|printer|computer/.test(
          q,
        )
      )
        return staff
          ? reply(
              'Yeni talep düğmesine basıp bir kategori seç. Başlık, konum ve sorunu yaz. İşine etkisini seçip Talebi gönder düğmesine bas.',
              'Select New ticket and choose a category. Enter the title, location and issue. Choose the impact and submit.',
              createLink,
            )
          : reply(
              'Talep havuzundan bir kayıt seç. Üzerime al ile sana atanır. Sonra Üzerimdeki talepler bölümünden devam edebilirsin.',
              'Choose a ticket in the queue and click Claim. Continue from Assigned to me.',
              pool,
              mine,
            );
      if (/tesekkur|sag ol|thanks/.test(q)) return reply('Rica ederim!', 'You’re welcome!');
      return reply(
        'Talep işlemleri konusunda yardımcı olabilirim. Talep numaranı yazabilir veya aşağıdan bir konu seçebilirsin.',
        'I can help with DeskFlow tickets. Enter your ticket number or choose a topic below.',
        ...suggestions(),
      );
    }
    function suggestions() {
      const topics = staff
        ? [
            ['Yazıcım çalışmıyor', 'My printer is not working'],
            ['Talep nasıl açılır?', 'How do I submit a ticket?'],
            ['Dosya ekleme', 'Attach a file'],
            ['Talebim nerede?', 'My ticket status'],
          ]
        : [
            ['Talep nasıl üstlenilir?', 'How do I claim a ticket?'],
            ['Bildirim sesi', 'Notification sound'],
            admin ? ['Raporlar', 'Reports'] : ['Talep kapatma', 'Close a ticket'],
          ];
      return topics.map(([tr, en]) => [lang(tr, en), () => ask(lang(tr, en)), true]);
    }
    function bubble(text, actions = [], own = false) {
      const item = document.createElement('div');
      item.className = own ? 'ask-me' : 'ask-answer';
      const body = document.createElement('p');
      body.textContent = text;
      item.append(body);
      for (const [label, action, keepOpen] of actions) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.onclick = () => {
          if (!keepOpen) toggle(false);
          action();
        };
        item.append(b);
      }
      log.append(item);
      while (log.children.length > 40) log.firstChild.remove();
      log.scrollTop = log.scrollHeight;
    }
    function ask(q) {
      if (!q.trim()) return;
      input.value = '';
      bubble(q, [], true);
      answer(q);
      if (!get('.ask-review')) input.focus({ preventScroll: true });
    }
    function toggle(open) {
      win.hidden = !open;
      launch.setAttribute('aria-expanded', String(open));
      if (open) {
        (get('.ask-review input[name=location]') || input).focus({ preventScroll: true });
        log.scrollTop = log.scrollHeight;
      } else launch.focus({ preventScroll: true });
    }
    function labels() {
      const title = lang('DeskFlow Asistanı', 'DeskFlow Assistant');
      get('#ask-heading').textContent = title;
      launch.title = title;
      launch.setAttribute('aria-label', title);
      get('.ask-top small').textContent = lang('Otomatik yanıt · Bu oturumda', 'Automated replies · This session');
      get('.ask-close').setAttribute('aria-label', lang('Sohbeti kapat', 'Close chat'));
      input.placeholder = lang('Bir soru veya talep numarası yaz', 'Ask a question or enter a ticket ID');
      input.setAttribute('aria-label', input.placeholder);
      get('.ask-input button').setAttribute('aria-label', lang('Gönder', 'Send'));
      if (issue || get('.ask-review')) return;
      log.replaceChildren();
      bubble(
        lang(
          'Merhaba ' + employee() + '! DeskFlow’da ne yapmak istiyorsun?',
          'Hi ' + employee() + '! What would you like to do in DeskFlow?',
        ),
        suggestions(),
      );
    }
    labels();
    launch.onclick = () => toggle(win.hidden);
    get('.ask-close').onclick = () => toggle(false);
    widget.onkeydown = (e) => {
      if (e.key === 'Escape') toggle(false);
    };
    widget.onclick = (e) => e.stopPropagation();
    get('form').onsubmit = (e) => {
      e.preventDefault();
      e.stopPropagation();
      ask(input.value);
    };
    root.querySelector('.language-switch')?.addEventListener('click', labels);
  }
  function render() {
    disposeSky?.();
    disposeSky = null;
    const nav = pages();
    page ||= Object.keys(nav)[0];
    const staff = me.role === 'staff';
    root.innerHTML = `<div class="shell support ${staff ? 'staff' : 'operations ' + me.role}"><aside><div class="brand"><img src="favicon.svg" alt="">DeskFlow</div>
 ${staff ? button('create', icon('plus') + ' Yeni talep', 'primary rail-create') : button('find', icon('search') + ' Talep ara <kbd>Ctrl K</kbd>', 'primary rail-create')}
 <nav aria-label="Ana menü">${staff ? '<h2>Destek</h2>' : '<h2>Çalışma alanı</h2>'}${Object.entries(nav)
   .map(
     ([k, [title, i, test]]) =>
       `${k === 'users' ? '<h2>Yönetim</h2>' : ''}<button ${page === k ? 'aria-current="page"' : ''} data-page="${k}" class="${page === k ? 'current' : ''}">${icon(i)}${title}${test && !preview ? '<small>' + state.tickets.filter(test).length + '</small>' : ''}</button>`,
   )
   .join('')}</nav>
 ${staff ? staffRail() : operationsRail()}
 <div class="profile"><span class="avatar">${esc(
   me.name
     .split(' ')
     .map((w) => w[0])
     .join('')
     .slice(0, 2),
 )}</span><strong>${esc(me.name)}</strong><small>${roles[me.role]}</small><button data-do="logout" aria-label="Çıkış yap" title="Çıkış yap">${icon('logout')}</button></div></aside>
 <section class="content"><header><span>Destek Merkezi <b class="crumb"> / ${nav[page][0]}</b></span><div class="head-tools">${button('guide', 'Rehber')}<button data-do="updates" aria-label="Bildirimler">${icon('bell')}<span>Bildirimler</span><b id="unread-count" hidden></b></button></div></header>
 ${page === 'dashboard' ? dashboard() : intro(staff, nav[page][0])}
 ${page === 'dashboard' || nav[page][2] ? controls() : ''}
 <div id="list"></div></section></div>`;
    list();
    mountTheme();
    if (typeof mountLanguage === 'function') mountLanguage();
    alerts.paint();
    const hero = $('.panorama');
    hero.insertAdjacentHTML('afterbegin', '<canvas class="sky-strip" aria-hidden="true"></canvas>');
    if (!staff || hero.classList.contains('home')) hero.insertAdjacentHTML('beforeend', flowBot);
    mountWorkspaceTools();
    mountHelper();
    disposeSky = startNightScene($('.sky-strip'));
    $('.rail-tips').hidden = tipsOff();
    if (page === 'dashboard') $('.content').append($('.charts'));
  }
  const reportPeriods = new Map();
  function adminEdit(user, assigned) {
    const last =
      user.role === 'admin' &&
      user.active &&
      state.users.filter((u) => u.active && u.role === 'admin').length === 1;
    const lock = last;
    const recipients = state.users.filter((u) => u.id !== user.id && u.active && u.role !== 'staff');
    show(
      'Hesabı düzenle',
      form(
        'edit-user',
        `<p class="hint">@${esc(user.username)} · ${assigned} açık görev</p>` +
          field('Ad soyad', 'name', 120) +
          field('Departman', 'department', 120) +
          select('Yetki', 'role', roles) +
          select('Hesap durumu', 'active', { true: 'Aktif', false: 'Pasif' }) +
          (lock ? `<p class="hint">Son aktif yöneticinin yetkisi ve durumu korunur.</p>` : '') +
          `<div class="handover" hidden><label>${assigned} açık görevi devret<select name="reassignTo"><option value="">Ekip üyesi seç</option>${recipients.map((u) => `<option value="${u.id}">${esc(u.name)} · @${esc(u.username)}</option>`).join('')}</select></label>${!recipients.length ? '<p>Önce aktif bir IT hesabı oluştur.</p>' : ''}</div>
<p class="hint" id="account-change" role="status"></p>`,
        'Değişiklikleri kaydet',
      ),
    );
    const f = $('#edit-user'),
      fields = f.elements;
    f.dataset.account = user.id;
    for (const key of ['name', 'department', 'role', 'active']) fields[key].value = String(user[key]);
    fields.role.disabled = fields.active.disabled = lock;
    function review() {
      const disabling = fields.active.value === 'false';
      const transfer = assigned > 0 && (disabling || fields.role.value === 'staff');
      f.querySelector('.handover').hidden = !assigned;
      fields.reassignTo.required = transfer;
      fields.reassignTo.options[0].text = transfer ? 'Ekip üyesi seç' : 'Devretme';
      fields.reassignTo.disabled = !assigned;
      f.querySelector('#account-change').textContent =
        user.id === me.id && (disabling || fields.role.value !== 'admin')
          ? 'Kaydettiğinde oturumun kapanacak.'
          : disabling && user.active
            ? 'Bu hesap oturum açamayacak. Geçmiş kayıtları korunacak.'
            : fields.role.value !== user.role
              ? 'Yeni yetki kaydettiğinde geçerli olacak.'
              : '';
    }
    f.addEventListener('change', review);
    review();
  }
  async function saveUser(f, d) {
    await api('users/' + f.dataset.account, {
      ...d,
      active: f.elements.active.value === 'true',
      role: f.elements.role.value,
      reassignTo: d.reassignTo ? Number(d.reassignTo) : undefined,
    });
    dismiss();
    if (
      Number(f.dataset.account) === me.id &&
      (f.elements.active.value === 'false' || f.elements.role.value !== 'admin')
    )
      return login();
    await refresh(true);
    notify('Hesap güncellendi.');
  }
  function reportStats(tickets) {
    const samples = [],
      done = new Set(),
      reopened = new Set(),
      pending = [];
    for (const t of tickets) {
      const events = t.events || [];
      if (events.some((e) => e.type === 'close') || t.status === 'closed') done.add(t.id);
      if (events.some((e) => e.type === 'reopen')) {
        reopened.add(t.id);
        done.add(t.id);
      }
      const response = events.find(
        (e) => e.type === 'close' || (e.type === 'message' && !e.internal && ['it', 'admin'].includes(e.role)),
      );
      if (response) samples.push(Math.max(0, Date.parse(response.createdAt) - Date.parse(t.createdAt)));
      if (t.status === 'new' || t.status === 'waiting') {
        const start =
          events.findLast((e) => e.type === (t.status === 'new' ? 'reopen' : 'wait'))?.createdAt ||
          (t.status === 'new' ? t.createdAt : null);
        if (start) pending.push({ t, start });
      }
    }
    pending.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
    samples.sort((a, b) => a - b);
    const i = Math.floor(samples.length / 2);
    const median = samples.length % 2 ? samples[i] : (samples[i - 1] + samples[i]) / 2;
    const duration = (ms) =>
      ms < 60000
        ? '<1 dk'
        : ms < 3600000
          ? Math.floor(ms / 60000) + ' dk'
          : ms < 86400000
            ? Math.floor(ms / 3600000) + ' sa ' + Math.floor((ms / 60000) % 60) + ' dk'
            : Math.floor(ms / 86400000) + ' gün ' + Math.floor((ms / 3600000) % 24) + ' sa';
    const oldest = pending[0];
    return `<div class="df-report-kpis">
<section class="df-panel"><h2>Ortanca ilk yanıt</h2><strong>${samples.length ? esc(duration(median)) : '—'}</strong><p>${samples.length} talep · İlk herkese açık IT mesajına veya çözüme kadar geçen süre.</p></section>
<section class="df-panel"><h2>Yeniden açılma</h2><strong>${done.size ? '%' + ((100 * reopened.size) / done.size).toLocaleString('tr', { maximumFractionDigits: 1 }) : '—'}</strong><p>En az bir kez kapanan ${done.size} talepten ${reopened.size} tanesi tekrar açıldı.</p></section>
<section class="df-panel"><h2>En uzun bekleyen</h2><strong>${oldest ? esc(duration(Date.now() - Date.parse(oldest.start))) : '—'}</strong>${oldest ? `<button type="button" class="report-link" data-id="${oldest.t.id}">${number(oldest.t)} · ${esc(oldest.t.title)}</button>` : '<p>Bekleme süresi bilinen yeni veya beklemedeki talep yok.</p>'}</section>
</div>`;
  }
  function renderAdmin(box) {
    const { users } = state;
    const period = reportPeriods.get(me.id) || { start: '', end: '' };
    const tickets =
      page === 'users'
        ? state.tickets
        : state.tickets.filter((t) => {
            const day = new Date(t.createdAt).toLocaleDateString('sv-SE');
            return (!period.start || day >= period.start) && (!period.end || day <= period.end);
          });
    const open = tickets.filter((t) => t.status !== 'closed');
    const identity = (u) => {
      const initials = u.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => Array.from(w)[0])
        .join('')
        .toLocaleUpperCase('tr');
      return `<div class="df-identity"><span class="df-avatar df-kind-${u.role}" aria-hidden="true">${esc(initials)}</span>
        <div><strong>${esc(u.name)}</strong><small>@${esc(u.username)}</small></div></div>`;
    };
    if (page === 'users') {
      const normalize = (value) => value.toLocaleLowerCase('tr').replaceAll('ı', 'i');
      const matches = users.filter((u) =>
        normalize(
          [u.name, u.username, u.department, roles[u.role], u.active ? 'aktif' : 'pasif'].join(' '),
        ).includes(normalize(query.trim())),
      );
      box.innerHTML = `<section class="df-admin df-panel">
        <div class="df-admin-head"><h2>Personel dizini</h2><span role="status">${matches.length} / ${users.length} kişi</span></div>
        ${
          matches.length
            ? `<ul>${matches
                .map((u) => {
                  const staff = u.role === 'staff';
                  const count = open.filter((t) => (staff ? t.ownerId : t.assigneeId) === u.id).length;
                  return `<li class="df-account df-managed">${identity(u)}<span>${esc(u.department)}${u.active ? '' : ' · Pasif'}</span>
            <span class="df-role df-kind-${u.role}">${icon(staff ? 'users' : u.role === 'admin' ? 'shield' : 'assets')}${roles[u.role]}</span>
            <span class="df-count">${count} ${staff ? 'açık talep' : 'aktif görev'}</span><button type="button" class="report-link" data-account="${u.id}" aria-label="${esc(u.name)} hesabını düzenle">Düzenle</button></li>`;
                })
                .join('')}</ul>`
            : '<p>Bu aramayla eşleşen hesap yok. Ad, kullanıcı adı, departman veya rol ile tekrar dene.</p>'
        }
      </section>`;
      for (const b of box.querySelectorAll('button[data-account]'))
        b.onclick = () => {
          const user = state.users.find((u) => u.id === Number(b.dataset.account));
          adminEdit(user, state.tickets.filter((t) => t.assigneeId === user.id && t.status !== 'closed').length);
        };
      return;
    }

    const team = users
      .filter((u) => u.role !== 'staff')
      .map((user) => {
        const assigned = tickets.filter((t) => t.assigneeId === user.id);
        const active = assigned.filter((t) => t.status !== 'closed').length;
        return { user, active, closed: assigned.length - active };
      })
      .sort((a, b) => b.active - a.active || b.closed - a.closed);
    const categories = new Map();
    for (const ticket of tickets) categories.set(ticket.category, (categories.get(ticket.category) || 0) + 1);
    const max = Math.max(1, ...team.map((member) => member.active + member.closed));
    const track = (active, closed, scale) =>
      `<div class="df-track" aria-hidden="true"><span style="width:${(100 * active) / scale}%"></span><span style="width:${(100 * closed) / scale}%"></span></div>`;
    const unassigned = open.filter((t) => !t.assigneeId).length;
    const totals = [
      ['Toplam talep', tickets.length, 'requests'],
      ['Açık', open.length, 'activity'],
      ['Atama bekleyen', unassigned, 'inbox'],
      ['Kapanan', tickets.length - open.length, 'check'],
    ];
    box.innerHTML = `<div class="df-admin">
      <section class="df-panel df-dates">
<div><h2>Açılış tarihi</h2><p>Seçilen dönemde açılan taleplerin bugünkü durumu ve tüm geçmişi.</p></div>
<label>Başlangıç<input type="date" value="${period.start}" id="report-start"></label>
<label>Bitiş<input type="date" value="${period.end}" id="report-end"></label>
<button type="button" class="report-link" id="all-periods">Tüm zamanlar</button>
</section>
<section class="df-overview df-panel" aria-label="Talep özeti" aria-live="polite">${totals.map(([label, value, key]) => `<div>${icon(key)}<span>${label}</span><strong>${value}</strong></div>`).join('')}</section>
      ${reportStats(tickets)}<div class="df-report">
        <section class="df-panel">
          <h2>Ekip iş yükü</h2>
          <p>Çubuklar, her çalışana atanmış açık ve kapanan talepleri karşılaştırır. Atama bekleyenler ve eski ekip üyeleri dahil edilmez.</p>
          <ul>${team
            .map(
              ({ user, active, closed }) => `<li>
            <div class="df-admin-head">${identity(user)}<div class="df-values"><span>${active} açık</span><span>${closed} kapanan</span></div></div>
            ${track(active, closed, max)}</li>`,
            )
            .join('')}</ul>
        </section>
        <section class="df-panel"><h2>Kategori dağılımı</h2>
          <p>Seçili dönemde her kategorinin payı.</p>
          ${
            tickets.length
              ? `<ul>${[...categories]
                  .sort((a, b) => b[1] - a[1])
                  .map(
                    ([category, n]) => `<li>
            <div class="df-admin-head"><strong>${esc(category)}</strong><span>${n} talep · %${((100 * n) / tickets.length).toLocaleString('tr', { maximumFractionDigits: 1 })}</span></div>
            ${track(n, 0, tickets.length)}</li>`,
                  )
                  .join('')}</ul>`
              : `<div class="df-no-stats">${icon('activity')}<strong>Henüz talep yok</strong><p>İlk talep açıldığında kategorisi burada görünecek.</p></div>`
          }
        </section>
      </div></div>`;
    const start = $('#report-start'),
      end = $('#report-end');
    start.onchange = end.onchange = () => {
      end.setCustomValidity(end.value && start.value > end.value ? 'Bitiş başlangıçtan önce olamaz.' : '');
      if (!start.reportValidity() || !end.reportValidity()) return;
      reportPeriods.set(me.id, { start: start.value, end: end.value });
      const id = document.activeElement.id;
      renderAdmin(box);
      if (id === start.id || id === end.id) document.getElementById(id).focus({ preventScroll: true });
    };
    $('#all-periods').onclick = () => {
      reportPeriods.delete(me.id);
      renderAdmin(box);
      $('#all-periods').focus({ preventScroll: true });
    };
  }

  function list() {
    const box = $('#list');
    if (page === 'users' || page === 'reports') return renderAdmin(box);
    const items = records()
      .filter(page === 'dashboard' ? groups[segment][2] : pages()[page][2])
      .filter((t) => !priority || t.priority === priority)
      .filter(matcher(query))
      .filter((t) => page !== 'team' || !excludeSelf || t.assigneeId !== me.id);
    if (order === 'smart')
      items.sort(
        (a, b) =>
          ranking(a) - ranking(b) ||
          (due(a) && due(b)
            ? a.reminderDate.localeCompare(b.reminderDate)
            : (page === 'dashboard' && segment !== 'closed') || page === 'pool'
              ? a.createdAt.localeCompare(b.createdAt)
              : 0),
      );
    if (order === 'old') items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (order === 'urgent') items.sort((a, b) => urgency.indexOf(b.priority) - urgency.indexOf(a.priority));
    $('#result-count').textContent =
      (page === 'team' ? (excludeSelf ? 'Ben hariç' : 'Tüm ekip') + ' · ' : '') + items.length + ' talep';
    let html =
      items
        .slice(0, limit)
        .map((t) =>
          preview
            ? `<div class="row"><span class="code">${number(t)}</span><span class="subject"><strong>${t.title}</strong><small>Örnek · ${t.category}</small></span>${status(t)}<span>${!t.assigneeId ? 'Atanmadı' : t.assigneeId === me.id ? 'Ben' : 'IT ekibi'}<small>${date(t.updatedAt)}</small></span></div>`
            : ticketRow(t),
        )
        .join('') ||
      `<div class="empty">${flight}<div><h3>${query || priority ? 'Eşleşen talep yok' : page === 'mine' && me.role === 'staff' ? 'Henüz açık talebin yok' : 'Burada henüz talep yok'}</h3>${query || priority ? button('clear', 'Filtreleri temizle') : page === 'pool' ? '<p>Yeni talepler otomatik olarak burada görünecek.</p>' : page === 'mine' && me.role === 'staff' ? '<p>Bir sorun mu var? IT ekibine ilet, gelişmeleri buradan takip et.</p>' + button('create', 'Talep oluştur', 'primary') : ''}</div></div>`;
    if (items.length > limit) html += button('more', 'Daha fazla göster · ' + (items.length - limit));
    syncRows(box, html);
  }
  function show(title, html) {
    alerts.hideNotice();
    releaseFiles();
    document.body.append($('#toast'));
    panel.innerHTML = `<header><strong>${title}</strong><button data-do="dismiss" aria-label="Kapat">${icon('close')}</button></header>${html}`;
    panel.setAttribute('aria-label', panel.querySelector('header').textContent.trim());
    panel.scrollTop = 0;
    if (!panel.open) panel.showModal();
  }
  function form(id, body, label) {
    return `<form id="${id}">${body}<button class="primary">${label}</button></form>`;
  }
  const categoriesInfo = [
    [
      'Bilgisayar, ekran, yazıcı',
      'İkinci ekranım görüntü vermiyor',
      'Hangi cihazı kullanıyorsun? Sorun başladığında ne oldu?',
    ],
    ['Uygulama, kurulum, lisans', 'Excel açılırken kapanıyor', 'Hangi uygulamada, hangi adımda sorun yaşıyorsun?'],
    ['Wi-Fi, VPN, bağlantı', 'VPN bağlantısı sürekli kopuyor', 'Hangi ağa bağlanıyorsun? Ne sıklıkla kesiliyor?'],
    [
      'Şifre, e-posta, yetki',
      'Ortak klasöre erişemiyorum',
      'Hangi sisteme erişmek istiyorsun? Şifreni veya doğrulama kodunu paylaşma.',
    ],
    [
      'Farklı bir konuda destek',
      'Toplantı odası için teknik destek',
      'Neye ihtiyacın var? Ne zaman ve nerede destek gerekiyor?',
    ],
  ];
  function categoryCards(prefix) {
    return Object.keys(categories)
      .map(
        (c, i) => `<button type="button" class="category-tile c${i}" data-category="${c}">
    <span class="cat-art">${categoryArt(i, prefix)}</span>
    <strong>${c}</strong><small>${categoriesInfo[i][0]}</small><span class="tile-arrow">${icon('arrow')}</span></button>`,
      )
      .join('');
  }
  function creatorStep(details) {
    return `<div class="path-steps" aria-label="Talep adımları">
    <span class="${details ? 'done' : 'here'}"><b>${details ? icon('check') : 1}</b>Kategori</span><span class="connector"></span>
    <span class="${details ? 'here' : ''}"><b>2</b>Detaylar</span></div>`;
  }
  function create(category, choose = false) {
    const saved = sessionStorage.getItem(draftKey());
    const draft = saved ? JSON.parse(saved) : {};
    if (!choose && !category && Object.hasOwn(categories, draft.category)) category = draft.category;
    if (!category) {
      show(
        'Yeni destek talebi',
        `<div class="choice-body">
       ${creatorStep(false)}<h2>Hangi konuda destek istiyorsun?</h2>
       <p>Sorununa en yakın kategoriyi seç. Emin değilsen Diğer ile devam edebilirsin.</p>
       <div class="category-grid">${categoryCards('picker')}</div>
       ${saved ? button('continue', 'Taslağa dön ' + icon('arrow'), 'resume-draft') : ''}</div>`,
      );
      return;
    }
    const i = Object.keys(categories).indexOf(category);
    if (i < 0) return;
    const [hint, example, question] = categoriesInfo[i];
    show(
      'Yeni destek talebi',
      `<form id="create">
       <section class="ticket-side c${i}">
        <div class="picked-art">${categoryArt(i, 'chosen')}</div>
        <div><h2>${category}</h2><p>${hint}</p></div>
        ${button('categories', 'Kategori değiştir', 'edit-category')}
        <div class="ticket-user">${icon('users')}<div><strong>${esc(me.name)}</strong><small>${esc(me.department)}</small></div></div>
       </section>
       <section class="ticket-input">
       ${creatorStep(true)}
       <input type="hidden" name="category" value="${category}">
       <div class="line-pair">
        <label>Başlık<input name="title" maxlength="140" placeholder="${example}" required></label>
        <label>Konum<input name="location" maxlength="100" placeholder="Kat, oda veya uzaktan" required></label>
       </div>
       <label>Sorunu anlat<textarea name="description" rows="3" maxlength="2000" placeholder="${question}" required></textarea></label>
       <fieldset class="impact"><legend>İşini ne kadar etkiliyor?</legend>
        ${urgency.map((v, k) => `<label class="impact-${k}"><input type="radio" name="priority" value="${v}" ${k === 0 ? 'checked' : ''}><span><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">${[0, 1, 2].map((j) => `<rect fill="currentColor" x="${j * 5 + 2}" y="${11 - j * 4}" height="${5 + j * 4}" width="3" rx="1" opacity="${j <= k ? 1 : 0.23}"/>`).join('')}</svg>${v}</span></label>`).join('')}
       </fieldset>
       ${uploadMarkup()}
       <footer><small class="draft-chip" role="status" title="Metin bu sekmede korunur." hidden>${icon('check')}<span id="draft-state"></span></small><button class="primary">Talebi gönder ${icon('arrow')}</button></footer>
       </section></form>`,
    );
    initUpload();
    const f = $('#create');
    for (const k of ['title', 'description', 'location', 'priority']) {
      if (draft[k]) f.elements.namedItem(k).value = draft[k];
    }
    if (saved) {
      $('#draft-state').parentElement.hidden = false;
      $('#draft-state').textContent = 'Taslak geri yüklendi';
    }
    if (saved || pendingFiles.length)
      sessionStorage.setItem(draftKey(), JSON.stringify(Object.fromEntries(new FormData(f))));
    if (matchMedia('(pointer: fine)').matches) f.elements.title.focus({ preventScroll: true });
    else panel.focus({ preventScroll: true });
  }

  function add() {
    show(
      'Personel ekle',
      form(
        'add',
        '<p class="hint">Personel kendi taleplerini görür. IT Destek ortak havuza erişir. Yönetici ayrıca hesap açabilir ve raporları inceleyebilir.</p>' +
          field('Ad soyad', 'name') +
          field('Departman', 'department') +
          field('Kullanıcı adı', 'username') +
          (browserDemo ? '' : field('Şifre (en az 8 karakter)', 'password', 100, 'password')) +
          select('Yetki', 'role', roles),
        'Hesap oluştur',
      ),
    );
  }
  function messagesMarkup(t) {
    return t.messages
      .map(
        (m) =>
          `<article class="${m.internal ? 'note' : ''}"><small>${name(m.userId)} · ${date(m.createdAt)}${m.internal ? ' · Dahili not' : ''}</small><div class="copy">${esc(m.text)}</div></article>`,
      )
      .join('');
  }
  function detail(id) {
    const t = state.tickets.find((t) => t.id === id);
    if (!t) return;
    selected = id;
    alerts.mark(id);
    document.querySelectorAll('[data-id="' + id + '"]').forEach((el) => el.classList.remove('unread'));
    const staff = me.role === 'staff',
      closed = t.status === 'closed';
    const manage = !staff && (me.id === t.assigneeId || me.role === 'admin');
    const team = state.users.filter((u) => u.active && u.role !== 'staff' && u.id !== t.assigneeId);
    show(
      number(t) + ' ' + status(t),
      `
 <h2>${esc(t.title)}</h2><small>${name(t.ownerId)} · ${date(t.createdAt)}</small>
 ${progress(t)}
 ${receipt(t)}
 <p class="copy description">${esc(t.description)}</p>
 ${attachmentList(t)}
 <dl class="facts">${[
   ['Kategori', t.category],
   ['Konum', t.location],
   ['Aciliyet', t.priority],
   ['Son işlem', date(t.updatedAt)],
 ]
   .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '—')}</dd></div>`)
   .join('')}</dl>
 <div class="owner">${icon('my-tickets')} Sorumlu <b>${name(t.assigneeId)}</b></div>
 ${closed ? '<div class="solution"><b>Çözüm</b><p class="copy">' + esc(t.solution) + '</p></div>' + (staff || manage ? button('reopen', 'Yeniden aç') : '') : !staff && !t.assigneeId ? button('claim', 'Üzerime al', 'primary') : manage ? '<div class="actions">' + button(t.status === 'waiting' ? 'resume' : 'wait', t.status === 'waiting' ? 'Devam et' : 'Beklemeye al') + button('resolve', 'Talebi kapat', 'primary') + '</div>' : ''}
 ${manage && !closed && team.length ? '<details><summary>Görevi ata veya devret</summary>' + form('assign', select('IT çalışanı', 'assigneeId', Object.fromEntries(team.map((u) => [u.id, u.name]))), 'Ata') + '</details>' : ''}
 ${historyMarkup(t)}<h3>Yazışmalar</h3><div id="thread">${messagesMarkup(t) || '<p>Henüz mesaj yok. ' + (staff ? 'Buradan IT ekibine bilgi ekleyebilirsin.' : !manage ? 'Yazışmaya katılmak için önce talebi üstlen.' : 'Yanıtın talebi açan kişiye görünür.') + '</p>'}</div>
 ${!closed && (staff || manage) ? compose(staff) : ''}`,
    );
    initAttachmentList(t);
    if (!staff && !closed && !firstView(t)) {
      api('tickets/' + id + '/view', {}).catch(() => {
        if (selected === id && panel.open) notify('Görüntüleme kaydedilemedi.');
      });
    }
    if ($('#message textarea')) $('#message textarea').placeholder = 'Mesajını yaz…';
  }
  async function flyToDesk() {
    const scene = $('.night-login'),
      pilot = $('.pilot');
    if (
      !scene ||
      !pilot ||
      document.documentElement.classList.contains('quiet-motion') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      render();
      return;
    }
    const r = pilot.getBoundingClientRect(),
      w = innerWidth,
      h = innerHeight;
    const courier = document.createElement('div');
    courier.className = 'courier';
    courier.setAttribute('aria-hidden', 'true');
    courier.innerHTML = flowBot.replaceAll('id="', 'id="travel-').replaceAll('url(#', 'url(#travel-');
    document.body.append(courier);
    pilot.style.visibility = 'hidden';
    root.inert = true;
    document.body.classList.add('in-flight');
    const pose = (x, y, size, angle) => ({
      transform:
        'translate3d(' +
        x +
        'px,' +
        y +
        'px,0) translate(-50%,-50%) rotate(' +
        angle +
        'deg) scale(' +
        size / 180 +
        ')',
    });
    const center = pose(w * 0.5, h * 0.46, Math.min(w * 0.55, 280), -6);
    try {
      const flight = courier.animate(
        [
          pose(Math.max(0, r.x + r.width / 2), r.y + r.height / 2, r.width, 0),
          pose(w * 0.4, h * 0.35, Math.min(w * 0.36, 185), -27),
          center,
        ],
        { duration: 535, easing: 'cubic-bezier(.34,0,.25,1)', fill: 'forwards' },
      );
      scene.animate(
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(1.32)' },
        ],
        { duration: 535, easing: 'ease-in', fill: 'forwards' },
      );
      await flight.finished;
      render();
      window.scrollTo(0, 0);
      const target = $('.panorama .flow-bot');
      if (target) target.style.visibility = 'hidden';
      const dest = (target || $('.panorama')).getBoundingClientRect();
      entrance();
      await courier.animate(
        [
          center,
          pose(w * 0.64, h * 0.23, Math.min(215, w * 0.4), 21),
          pose(dest.x + dest.width / 2, dest.y + dest.height / 2, target ? dest.width : 0, 0),
        ],
        { duration: 565, easing: 'cubic-bezier(.25,.55,.22,1)', fill: 'forwards' },
      ).finished;
    } finally {
      courier.remove();
      root.inert = false;
      document.body.classList.remove('in-flight');
      const target = $('.panorama .flow-bot');
      if (target) target.style.visibility = '';
    }
  }
  async function refresh(force = false, handoff = false) {
    if ((forcing || boarding) && !force) return;
    const rev = ++revision;
    let next;
    if (force) forcing = true;
    try {
      next = await api('state', undefined, !force);
    } finally {
      if (force) forcing = false;
    }
    if (rev !== revision || !next) return;
    stateTag = next.tag;
    const prev = new Map(state?.tickets.map((t) => [t.id, t]));
    const changes = next.tickets.filter((t) => JSON.stringify(t) !== JSON.stringify(prev.get(t.id)));
    const usersChanged = JSON.stringify(state?.users) !== JSON.stringify(next.users);
    const firstVisit = !me && next.showGuide;
    state = next;
    me = state.user;
    const newAlert = alerts.sync();
    if (handoff) await flyToDesk();
    else if (force || !$('.support')) render();
    else if (changes.length || usersChanged) liveRefresh();
    if (firstVisit) {
      guide();
      api('guide-seen', {}).catch(() => {
        if (me) notify('Rehber tercihi kaydedilemedi. Sonraki girişte tekrar açılabilir.');
      });
    }
    if (!force && changes.length) {
      const t = changes[0];
      if (selected && changes.some((x) => x.id === selected)) refreshDetail(selectedTicket(), prev.get(selected));
      if (!newAlert) {
        const viewed = t.events.at(-1)?.type === 'view' && !firstView(prev.get(t.id) || {});
        if (!viewed || (me.role === 'staff' && !(selected === t.id && panel.querySelector('.track'))))
          notify(number(t) + ' · ' + (viewed ? 'IT görüntüledi' : statuses[t.status]) + ' · ' + t.title);
      }
    }
  }
  async function update(action, data = {}, id = selected) {
    try {
      await api('tickets/' + id + '/' + action, data);
    } catch (err) {
      if (err.status === 409) {
        if (selected === id) dismiss();
        await refresh(true);
      }
      throw err;
    }
    if (['claim', 'reopen', 'close'].includes(action)) resetFilters();
    if (page === 'dashboard') {
      if (action === 'claim') segment = 'mine';
      if (action === 'close') segment = 'closed';
      if (action === 'reopen') segment = 'open';
      query = '';
    } else if (action === 'claim') page = 'mine';
    else if (action === 'reopen') page = me.role === 'staff' ? 'mine' : 'pool';
    else if (action === 'close') page = 'closed';
    dismiss();
    await refresh(true);
    if (['claim', 'message', 'wait', 'resume', 'assign'].includes(action)) detail(id);
    notify(action === 'close' ? 'Talep kapatıldı.' : 'Talep güncellendi.');
  }
  document.onchange = (e) => {
    if (e.target.id === 'priority' || e.target.id === 'order') {
      limit = 20;
      priority = $('#priority').value;
      order = $('#order').value;
      list();
    }
  };
  document.oninput = (e) => {
    if (e.target.form?.id === 'create' && e.target.type !== 'file') {
      sessionStorage.setItem(draftKey(), JSON.stringify(Object.fromEntries(new FormData(e.target.form))));
      const status = $('#draft-state');
      if (!status.dataset.saved) {
        status.parentElement.hidden = false;
        status.dataset.saved = 'true';
        status.textContent = 'Taslak kaydedildi';
      }
    }
    if (e.target.id === 'search') {
      limit = 20;
      query = e.target.value;
      list();
    }
  };
  async function run(btn, fn) {
    btn.disabled = true;
    try {
      await fn();
    } catch (e) {
      notify(e.message === 'Failed to fetch' ? 'Sunucuya bağlanılamadı.' : e.message);
    } finally {
      btn.disabled = false;
    }
  }
  document.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b || (b.type === 'submit' && b.form)) return;
    const { demo, page: p, id, do: a } = b.dataset;
    if (demo) {
      if ($('#signin .primary').disabled) return;
      if (!demoMode) return;
      $('#signin').dispatchEvent(
        Object.assign(new Event('submit', { bubbles: true, cancelable: true }), { demo }),
      );
      return;
    }
    if (handleFlow(b, a)) return;
    if (b.dataset.tip !== undefined) {
      tipIndex = Number(b.dataset.tip);
      const box = $('.rail-tips');
      box.innerHTML = sideTip();
      box
        .querySelector(b.classList.contains('next-tip') ? '.next-tip' : '[aria-pressed=true]')
        .focus({ preventScroll: true });
      return;
    }
    if (b.dataset.issue !== undefined) {
      const [, , index, title] = quickIssues[Number(b.dataset.issue)];
      return newRequest(Object.keys(categories)[index], title);
    }
    if (b.dataset.category)
      return b.closest('#panel') ? create(b.dataset.category) : newRequest(b.dataset.category);
    if (a === 'categories') return create(null, true);
    if (a === 'continue') return create();
    if (a === 'sound') return alerts.toggle();
    if (a === 'find') return findTickets();
    if (a === 'guide' || a === 'rail-guide') return guide();
    if (a === 'clear') {
      resetFilters();
      render();
      return;
    }
    if (a === 'preview' && demoMode) {
      resetFilters();
      preview = !preview;
      query = '';
      render();
      return;
    }
    if (b.dataset.filter) {
      limit = 20;
      segment = b.dataset.filter;
      query = '';
      $('#search').value = '';
      document
        .querySelectorAll('[data-filter]')
        .forEach((el) => el.setAttribute('aria-pressed', String(el === b)));
      $('#queue-name').textContent = groups[segment][0];
      list();
      if ($('#list').getBoundingClientRect().top > window.innerHeight - 100)
        $('#queue-name').scrollIntoView({ block: 'start' });
      return;
    }
    if (p) {
      const oldTab = $('aside nav [aria-current]')?.getBoundingClientRect();
      const railTop = $('aside').scrollTop;
      preview = false;
      segment = 'open';
      page = p;
      resetFilters();
      render();
      $('aside').scrollTop = railTop;
      const newTab = $('aside nav [aria-current]');
      if (
        oldTab &&
        newTab &&
        newTab.offsetWidth &&
        !document.documentElement.classList.contains('quiet-motion') &&
        !matchMedia('(prefers-reduced-motion:reduce)').matches
      ) {
        const rect = newTab.getBoundingClientRect();
        const slide = document.createElement('i');
        slide.className = 'nav-slide';
        slide.style.cssText =
          'position:absolute;inset:0 auto 0 0;width:3px;border-radius:8px;background:var(--accent);pointer-events:none';
        newTab.style.position = 'relative';
        newTab.append(slide);
        slide.animate(
          [{ transform: 'translateY(' + (oldTab.top - rect.top) + 'px)' }, { transform: 'translateY(0)' }],
          { duration: 325, easing: 'cubic-bezier(.2,.85,.28,1)' },
        ).onfinish = () => slide.remove();
      }
      entrance();
      window.scrollTo(0, 0);
      return;
    }
    if (id) {
      if (preview) {
        preview = false;
        resetFilters();
        render();
      }
      detail(Number(id));
      return;
    }
    if (a === 'eye') {
      const i = $('#signin').elements.password;
      i.type = i.type === 'text' ? 'password' : 'text';
      b.ariaLabel = i.type === 'text' ? 'Şifreyi gizle' : 'Şifreyi göster';
      return;
    }
    if (a === 'create') return newRequest();
    if (a === 'add') return add();
    if (a === 'dismiss') return dismiss();
    if (a === 'updates' && preview) {
      preview = false;
      resetFilters();
      render();
    }
    if (a === 'updates') return openInbox();
    if (a === 'resolve')
      return show(
        'Talebi kapat',
        contextMarkup() +
          '<p class="hint">Çözüm notunu personel de görecek. Sorunun nedenini ve yaptığın işlemi kısaca yaz.</p>' +
          form('resolve', area('Çözüm açıklaması', 'solution'), 'Çözümü kaydet ve kapat') +
          button('back', 'Geri dön'),
      );
    if (a === 'back') return detail(selected);
    if (a === 'logout')
      return run(b, async () => {
        try {
          await api('logout', {});
        } finally {
          login();
        }
      });
    if (a) run(b, () => update(a));
  };
  document.onsubmit = (e) => {
    e.preventDefault();
    const f = e.target,
      d = Object.fromEntries(new FormData(f));
    const b = f.querySelector('.primary');
    let submitted;
    if (b.disabled) return;
    run(b, async () => {
      if (f.id === 'edit-user') return saveUser(f, d);
      if (f.id === 'signin') {
        alerts.unlock();
        token = sessionStorage.dfPortal = (await api('login', e.demo ? { demo: e.demo } : d)).token;
        boarding = true;
        try {
          await refresh(true, true);
        } finally {
          boarding = false;
        }
        return;
      }
      if (f.id === 'create' || f.id === 'add') {
        if (f.id === 'create') {
          const original = b.innerHTML;
          b.textContent = pendingFiles.length ? 'Ekler gönderiliyor…' : 'Gönderiliyor…';
          f.setAttribute('aria-busy', 'true');
          const close = panel.querySelector('[data-do=dismiss]');
          close.disabled = true;
          f.inert = true;
          try {
            d.attachments = await attachmentPayload();
            submitted = await api('tickets', d);
            clearUploads();
          } finally {
            b.innerHTML = original;
            close.disabled = false;
            f.inert = false;
            f.removeAttribute('aria-busy');
          }
        } else await api('users', d);
        dismiss();
        query = '';
        if (f.id === 'create') {
          sessionStorage.removeItem(draftKey());
          resetFilters();
          page = 'mine';
        }
        await refresh(true);
        if (submitted) {
          notify(number(submitted) + ' · Talebin IT ekibine iletildi.');
          const row = document.querySelector('[data-id="' + submitted.id + '"]');
          if (row) {
            row.classList.add('just-created');
            row.scrollIntoView({
              block: 'nearest',
              behavior:
                document.documentElement.classList.contains('quiet-motion') ||
                matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
            });
          }
        } else notify('Hesap oluşturuldu.');
        return;
      }
      if (f.id === 'private-note' || f.id === 'message') {
        const internal = f.id === 'private-note';
        const other = internal ? '#message textarea' : '#private-note textarea';
        const unsent = $(other)?.value;
        await update('message', { text: d.text, internal });
        if (unsent && $(other)) $(other).value = unsent;
        return;
      }
      if (f.id === 'assign') d.assigneeId = Number(d.assigneeId);
      await update(f.id === 'resolve' ? 'close' : f.id, d);
    });
  };
  document.addEventListener('visibilitychange', () => {
    if (token && !document.hidden) refresh().catch(() => {});
  });
  browserDemo?.changes?.addEventListener('message', () => {
    if (token && me) refresh().catch(() => {});
  });
  api('config')
    .then((c) => {
      demoMode = !!c.demo;
    })
    .catch(() => {})
    .finally(() => {
      if (token) refresh(true).catch(login);
      else login();
    });
  let today = new Date().toDateString();
  setInterval(() => {
    if (!me || document.hidden) return;
    document.querySelectorAll('time[data-age]').forEach((el) => (el.textContent = elapsed(el.dateTime)));
    const day = new Date().toDateString();
    if (today !== day) {
      today = day;
      liveRefresh();
    }
  }, 30000);
  setInterval(() => {
    if (token && (!document.hidden || (me && me.role !== 'staff' && !alerts.connected)))
      refresh().catch(() => notify('Bağlantı kesildi. Yeniden deneniyor…'));
  }, 4000);
})();
