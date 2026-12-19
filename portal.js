'use strict';
(() => {
  const $ = (s) => document.querySelector(s);
  const root = $('#root'),
    panel = $('#panel');
  const icons = {
    ...DESK_ICONS,
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    shield: '<path d="M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    logout: '<path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/>',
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
  const status = (t) => `<span class="badge ${t.status}">${statuses[t.status]}</span>`;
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
  function notify(message) {
    const node = $('#toast');
    (panel.open ? panel : document.body).append(node);
    node.textContent = message;
    node.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (node.hidden = true), 4200);
  }
  function dismiss() {
    document.body.append($('#toast'));
    panel.close();
    selected = null;
  }
  panel.oncancel = dismiss;
  function login() {
    revision++;
    dismiss();
    token = null;
    delete sessionStorage.dfPortal;
    state = me = page = null;
    query = '';
    root.replaceChildren($('#login').content.cloneNode(true));
    root.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  }
  async function api(path, data) {
    const r = await fetch('/api/' + path, {
      method: data ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || '') },
      body: JSON.stringify(data),
    });
    const result = await r.json();
    if (!r.ok) {
      if (r.status === 401 && path !== 'login') login();
      throw Error(result.error || 'İşlem başarısız.');
    }
    return result;
  }
  function pages() {
    const open = (t) => t.status !== 'closed';
    const entries =
      me.role === 'staff'
        ? { mine: ['Taleplerim', 'requests', open] }
        : {
            pool: ['Talep havuzu', 'inbox', (t) => open(t) && !t.assigneeId],
            mine: ['İşlerim', 'my-tickets', (t) => open(t) && t.assigneeId === me.id],
            team: ['Ekip işleri', 'teams', (t) => open(t) && t.assigneeId],
          };
    entries.closed = ['Kapatılanlar', 'check', (t) => !open(t)];
    if (me.role === 'admin') {
      entries.users = ['Personeller', 'users'];
      entries.reports = ['Raporlar', 'activity'];
    }
    return entries;
  }
  function render() {
    const nav = pages();
    page ||= Object.keys(nav)[0];
    const staff = me.role === 'staff';
    root.innerHTML = `<div class="shell"><aside><div class="brand"><img src="favicon.svg" alt="">DeskFlow</div>
 <nav>${Object.entries(nav)
   .map(
     ([k, [title, i, test]]) =>
       `<button data-page="${k}" class="${page === k ? 'current' : ''}">${icon(i)}${title}${test ? '<small>' + state.tickets.filter(test).length + '</small>' : ''}</button>`,
   )
   .join('')}</nav>
 <div class="profile"><strong>${esc(me.name)}</strong><small>${roles[me.role]}</small><button data-do="logout" aria-label="Çıkış yap" title="Çıkış yap">${icon('logout')}</button></div></aside>
 <section class="content"><header><span>IT Destek Merkezi</span>${button('updates', icon('bell') + ' Son hareketler')}</header>
 <div class="heading"><h1>${nav[page][0]}</h1>${staff ? button('create', icon('plus') + ' Yeni talep', 'primary') : page === 'users' ? button('add', 'Personel ekle', 'primary') : ''}</div>
 ${nav[page][2] ? '<input id="search" type="search" aria-label="Talep ara" placeholder="Numara, başlık veya kategori ara…" value="' + esc(query) + '">' : ''}
 <div id="list"></div></section></div>`;
    list();
  }
  function row(t) {
    return `<button class="row" data-id="${t.id}"><span class="code">${number(t)}</span><span class="subject"><strong>${esc(t.title)}</strong><small>${esc(t.category)} · ${esc(t.priority)} · ${name(t.ownerId)}</small></span>${status(t)}<span>${name(t.assigneeId)}<small>${date(t.updatedAt)}</small></span>${icon('arrow')}</button>`;
  }
  function list() {
    const box = $('#list');
    if (page === 'users' || page === 'reports') {
      box.innerHTML = state.users
        .filter((u) => page === 'users' || u.role !== 'staff')
        .map((u) => {
          const jobs = state.tickets.filter((t) => t.assigneeId === u.id);
          return `<div class="person"><strong>${esc(u.name)}</strong><span>${page === 'users' ? esc(u.username) + ' · ' + esc(u.department) + ' · ' + roles[u.role] : jobs.filter((t) => t.status !== 'closed').length + ' aktif · ' + jobs.filter((t) => t.status === 'closed').length + ' kapatılan'}</span></div>`;
        })
        .join('');
      return;
    }
    const items = state.tickets
      .filter(pages()[page][2])
      .filter((t) =>
        [number(t), t.title, t.category].join(' ').toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')),
      );
    box.innerHTML =
      items.map(row).join('') ||
      `<div class="empty">${icon('inbox')}<h3>${query ? 'Eşleşen talep yok' : 'Burada henüz talep yok'}</h3>${page === 'pool' ? 'Yeni talepler otomatik olarak burada görünecek.' : me.role === 'staff' && page === 'mine' ? 'Destek almak için yeni bir talep oluşturabilirsin.' : ''}</div>`;
  }
  function show(title, html) {
    document.body.append($('#toast'));
    panel.innerHTML = `<header><strong>${title}</strong><button data-do="dismiss" aria-label="Kapat">${icon('close')}</button></header>${html}`;
    if (!panel.open) panel.showModal();
  }
  function form(id, body, label) {
    return `<form id="${id}">${body}<button class="primary">${label}</button></form>`;
  }
  function create() {
    show(
      'Yeni destek talebi',
      form(
        'create',
        field('Başlık', 'title', 140) +
          select(
            'Kategori',
            'category',
            options(['Donanım', 'Yazılım', 'Ağ ve internet', 'Hesap ve erişim', 'Diğer']),
          ) +
          field('Lokasyon', 'location') +
          select('Aciliyet', 'priority', options(['Normal', 'İşimi yavaşlatıyor', 'İşimi engelliyor'])) +
          area('Sorunu anlat', 'description'),
        'Talebi gönder',
      ),
    );
  }
  function add() {
    show(
      'Personel ekle',
      form(
        'add',
        field('Ad soyad', 'name') +
          field('Departman', 'department') +
          field('Kullanıcı adı', 'username') +
          field('Şifre (en az 8 karakter)', 'password', 100, 'password') +
          select('Yetki', 'role', roles),
        'Hesap oluştur',
      ),
    );
  }
  function detail(id) {
    const t = state.tickets.find((t) => t.id === id);
    if (!t) return;
    selected = id;
    const staff = me.role === 'staff',
      closed = t.status === 'closed';
    const manage = !staff && (me.id === t.assigneeId || me.role === 'admin');
    const team = state.users.filter((u) => u.role !== 'staff' && u.id !== t.assigneeId);
    const draft = panel.querySelector('[name=text]')?.value;
    const note = panel.querySelector('[name=internal]')?.checked;
    show(
      number(t) + ' ' + status(t),
      `
 <h2>${esc(t.title)}</h2><small>${name(t.ownerId)} · ${date(t.createdAt)}</small>
 <p class="copy">${esc(t.description)}</p>
 <p>${esc(t.category)} · ${esc(t.location)} · ${esc(t.priority)}</p>
 <p>Sorumlu · <b>${name(t.assigneeId)}</b></p>
 ${closed ? '<div class="solution"><b>Çözüm</b><p class="copy">' + esc(t.solution) + '</p></div>' + (staff || manage ? button('reopen', 'Yeniden aç') : '') : !staff && !t.assigneeId ? button('claim', 'Üzerime al', 'primary') : manage ? '<div class="actions">' + button(t.status === 'waiting' ? 'resume' : 'wait', t.status === 'waiting' ? 'Devam et' : 'Beklemeye al') + button('resolve', 'Talebi kapat', 'primary') + '</div>' : ''}
 ${manage && !closed && team.length ? '<details><summary>Görevi ata veya devret</summary>' + form('assign', select('IT çalışanı', 'assigneeId', Object.fromEntries(team.map((u) => [u.id, u.name]))), 'Ata') + '</details>' : ''}
 <h3>Yazışmalar</h3>${t.messages.map((m) => `<article class="${m.internal ? 'note' : ''}"><small>${name(m.userId)} · ${date(m.createdAt)}${m.internal ? ' · Dahili not' : ''}</small><div class="copy">${esc(m.text)}</div></article>`).join('') || '<p>Henüz mesaj yok.</p>'}
 ${!closed && (staff || manage) ? form('message', area('Mesaj', 'text') + (staff ? '' : '<label><input type="checkbox" name="internal"> Dahili not · Sadece IT ekibi</label>'), 'Gönder') : ''}`,
    );
    if (draft && $('#message')) {
      $('#message textarea').value = draft;
      if (note) $('#message input').checked = true;
    }
  }
  async function refresh(force = false) {
    const rev = ++revision,
      next = await api('state');
    if (rev !== revision) return;
    if (!force && JSON.stringify(next) === JSON.stringify(state)) return;
    const changes =
      state &&
      next.tickets.filter(
        (t) => !state.tickets.some((x) => x.id === t.id && JSON.stringify(t) === JSON.stringify(x)),
      );
    const focus = document.activeElement?.id === 'search';
    state = next;
    me = state.user;
    render();
    if (focus) $('#search')?.focus();
    if (!force && changes?.length) {
      const t = changes[0];
      if (selected && changes.some((x) => x.id === selected) && !$('#resolve')) {
        const active = document.activeElement;
        const pos = active.selectionStart;
        const offset = panel.scrollTop;
        detail(selected);
        if (active.name === 'text' && $('#message textarea')) {
          const input = $('#message textarea');
          input.focus();
          input.setSelectionRange(pos, pos);
        }
        panel.scrollTop = offset;
      }
      notify(number(t) + ' · ' + statuses[t.status] + ' · ' + t.title);
    }
  }
  async function update(action, data = {}) {
    const id = selected;
    await api('tickets/' + id + '/' + action, data);
    if (action === 'claim') page = 'mine';
    if (action === 'reopen') page = me.role === 'staff' ? 'mine' : 'pool';
    if (action === 'close') page = 'closed';
    dismiss();
    await refresh(true);
    if (['claim', 'message', 'wait', 'resume', 'assign'].includes(action)) detail(id);
    notify(action === 'close' ? 'Talep kapatıldı.' : 'Talep güncellendi.');
  }
  document.oninput = (e) => {
    if (e.target.id === 'search') {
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
      $('#signin').elements.username.value = demo;
      $('#signin').elements.password.value = 'Deskflow123!';
      $('#signin').requestSubmit();
      return;
    }
    if (p) {
      page = p;
      query = '';
      render();
      return;
    }
    if (id) {
      detail(Number(id));
      return;
    }
    if (a === 'eye') {
      const i = $('#signin').elements.password;
      i.type = i.type === 'text' ? 'password' : 'text';
      b.ariaLabel = i.type === 'text' ? 'Şifreyi gizle' : 'Şifreyi göster';
      return;
    }
    if (a === 'create') return create();
    if (a === 'add') return add();
    if (a === 'dismiss') return dismiss();
    if (a === 'updates')
      return show(
        'Son hareketler',
        [...state.tickets]
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          .slice(0, 15)
          .map(row)
          .join('') || '<p>Henüz hareket yok.</p>',
      );
    if (a === 'resolve')
      return show(
        'Talebi kapat',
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
    if (b.disabled) return;
    run(b, async () => {
      if (f.id === 'signin') {
        token = sessionStorage.dfPortal = (await api('login', d)).token;
        return refresh(true);
      }
      if (f.id === 'create' || f.id === 'add') {
        await api(f.id === 'create' ? 'tickets' : 'users', d);
        dismiss();
        query = '';
        if (f.id === 'create') page = 'mine';
        await refresh(true);
        notify(f.id === 'create' ? 'Talebin IT havuzuna iletildi.' : 'Hesap oluşturuldu.');
        return;
      }
      if (f.id === 'message') d.internal = !!d.internal;
      if (f.id === 'assign') d.assigneeId = Number(d.assigneeId);
      await update(f.id === 'resolve' ? 'close' : f.id, d);
    });
  };
  if (token) refresh(true).catch(() => login());
  else login();
  setInterval(() => {
    if (token && !document.hidden) refresh().catch(() => notify('Bağlantı kesildi. Yeniden deneniyor…'));
  }, 4000);
})();
