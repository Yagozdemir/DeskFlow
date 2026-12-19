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
    clearTimeout(timer);
    $('#toast').hidden = true;
    if (me) sessionStorage.removeItem(draftKey());
    resetFilters();
    state = me = page = null;
    preview = false;
    segment = 'open';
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
  let segment = 'open',
    preview = false;
  const groups = {
    open: ['Açık talepler', 'requests', (t) => t.status !== 'closed'],
    mine: ['Üzerimdekiler', 'my-tickets', (t) => t.status !== 'closed' && t.assigneeId === me.id],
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
        tickets.filter((t) => t.status === 'closed' && same(t.updatedAt)).length,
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
    const waves = Array.from(
      { length: 26 },
      (_, i) =>
        `<path d="M0 ${130 + i * 3} C190 ${125 - i * 6} 225 ${-65 + i * 8} 400 ${47 + i * 3} S630 ${140 - i * 6} 800 ${-70 + i * 6}"/>`,
    ).join('');
    return `<section class="welcome">
      <svg viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">${waves}</svg>
      <div><small>${today.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}</small>
      <h1>Merhaba, ${esc(me.name.split(' ')[0])}</h1>
      <span>${preview ? 'Örnek verileri görüntülüyorsun.' : counts[0] ? counts[0] + ' talep havuzda atama bekliyor.' : 'Havuzda atama bekleyen talep yok.'}</span></div>
      ${button('preview', preview ? 'Gerçek verilere dön' : 'Örnek görünüm', 'demo-toggle')}
    </section>
    <div class="metrics">${Object.entries(groups)
      .map(
        ([k, [label, key, test]], i) => `
     <button class="metric s${[1, 0, 2, 3][i]}" data-filter="${k}" aria-pressed="${segment === k}">
      <span>${icon(key)}</span>${label}<strong>${tickets.filter(test).length}</strong>${icon('arrow')}
     </button>`,
      )
      .join('')}</div>
    <div class="charts">
      <section class="chart"><div class="chart-title"><h2>Talep hareketleri</h2><small>Son 7 gün</small></div>
      <div class="legend"><span class="s0">Açılan</span><span class="s3">Kapanan</span></div>
      <div class="plot">${days.map(([day, a, c]) => `<div class="day" aria-label="${day} · ${a} açılan, ${c} kapanan"><div>${[a, c].map((n, j) => `<div class="bar s${j ? 3 : 0}" style="height:${(n * 85) / max}%"><b>${n || ''}</b></div>`).join('')}</div><small>${day}</small></div>`).join('')}
      ${days.every((d) => !d[1] && !d[2]) ? '<span class="no-data">Son 7 günde hareket yok</span>' : ''}</div></section>
      <section class="chart"><div class="chart-title"><h2>Durum dağılımı</h2><small>Tüm zamanlar</small></div>
      <div class="distribution"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51"/>${rings}</svg><strong>${tickets.length}</strong><small>Toplam</small></div>
      <div class="keys">${Object.values(statuses)
        .map((label, i) => `<span class="s${i}">${label}<b>${counts[i]}</b></span>`)
        .join('')}</div></div></section>
    </div>
    <div class="queue-title"><h2 id="queue-name">${groups[segment][0]}</h2><input id="search" type="search" aria-label="Talep ara" placeholder="Numara, başlık veya kategori ara…" value="${esc(query)}"></div>`;
  }
  function pages() {
    const open = (t) => t.status !== 'closed';
    const entries =
      me.role === 'staff'
        ? { mine: ['Taleplerim', 'requests', open] }
        : {
            dashboard: ['Dashboard', 'catalog'],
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
  let priority = '',
    order = 'recent';
  const categories = {
    Donanım: 'assets',
    Yazılım: 'software',
    'Ağ ve internet': 'network',
    'Hesap ve erişim': 'access',
    Diğer: 'requests',
  };
  const urgency = ['Normal', 'İşimi yavaşlatıyor', 'İşimi engelliyor'];
  const draftKey = () => 'dfTicketDraft-' + me.id;
  function intro(staff, title) {
    const tips = {
      pool: 'Henüz kimseye atanmayan talepler burada. Bir talebi açıp “Üzerime al” ile çalışmaya başla.',
      mine: staff
        ? 'Açık taleplerini takip et veya IT ekibine yeni bir sorun bildir.'
        : 'Üstlendiğin talepleri takip et. Çözüm hazır olduğunda talebi açıp kapatabilirsin.',
      team: 'Ekipte kimin hangi taleple ilgilendiğini ve son güncellemeleri gör.',
      closed: staff
        ? 'Çözüm notuna bakmak veya sorun sürüyorsa talebi yeniden açmak için bir kayıt seç.'
        : 'Çözüm notlarını incele. Yeniden açılan talepler ortak havuza döner.',
      users: 'Hesapları ve erişim rollerini buradan yönet.',
      reports: 'Ekipteki iş dağılımını ve en sık karşılaşılan sorunları incele.',
    };
    const home = staff && page === 'mine';
    return `<section class="page-banner ${home ? 'home' : ''}"><div>
    <small>${home ? 'Merhaba, ' + esc(me.name.split(' ')[0]) : staff ? 'Destek geçmişi' : roles[me.role]}</small>
    <h1>${home ? 'Nasıl yardımcı olabiliriz?' : title}</h1><p>${tips[page]}</p></div>
    ${staff ? button('create', icon('plus') + ' Yeni talep', 'primary') : page === 'users' ? button('add', icon('plus') + ' Personel ekle', 'primary') : ''}</section>
    ${
      home
        ? `<div class="shortcuts">${Object.entries(categories)
            .map(([c, i]) => `<button data-category="${c}">${icon(i)}${c}${icon('arrow')}</button>`)
            .join('')}</div>`
        : ''
    }
    ${
      page === 'reports'
        ? ''
        : `<div class="queue-title"><h2>${home ? 'Taleplerim' : page === 'users' ? 'Hesaplar' : 'Talep listesi'}</h2>
      <input id="search" type="search" aria-label="Ara" placeholder="${page === 'users' ? 'Personel ara…' : 'Numara, başlık veya kategori ara…'}" value="${esc(query)}"></div>`
    }`;
  }
  function controls() {
    return `<div class="tools"><select id="priority" aria-label="Aciliyet"><option value="">Tüm aciliyetler</option>${urgency.map((x) => `<option ${priority === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
    <select id="order" aria-label="Sıralama"><option value="recent">Son güncellenen</option><option value="old" ${order === 'old' ? 'selected' : ''}>En eski talep</option><option value="urgent" ${order === 'urgent' ? 'selected' : ''}>Önce acil işler</option></select>
    <small id="result-count" role="status"></small></div>`;
  }
  function guide() {
    const steps =
      me.role === 'staff'
        ? [
            ['Yeni talep aç', 'Bir kategori seç. Hangi cihazda, nerede ve ne zaman sorun yaşadığını anlat.'],
            ['Yanıtları takip et', 'Taleplerim sayfasında kaydı aç. Yazışmalar bölümünden IT ekibine bilgi ekle.'],
            [
              'Çözümü incele',
              'Kapatılanlar bölümünde çözüm notunu görebilirsin. Sorun devam ediyorsa talebi yeniden aç.',
            ],
          ]
        : [
            ['Talep seç', 'Talep havuzundan bir kayıt aç. “Üzerime al” ile talep İşlerim listene taşınır.'],
            [
              'İletişime geç',
              'Mesajlar personele görünür. Ekip içi bilgi paylaşırken Dahili not kutusunu işaretle.',
            ],
            [
              'Takip et',
              'Yanıt veya parça bekliyorsan talebi beklemeye al. Gerekirse başka bir IT çalışanına devret.',
            ],
            [
              'Çözümü kaydet',
              'Yaptığın işlemi açıkça yaz ve talebi kapat. Personel yeniden açarsa talep havuza döner.',
            ],
          ];
    show(
      'DeskFlow rehberi',
      steps
        .map(
          ([t, d], i) =>
            `<section class="guide-step"><b>${i + 1}</b><div><strong>${t}</strong><p>${d}</p></div></section>`,
        )
        .join(''),
    );
  }
  function progress(t) {
    const pos = t.status === 'new' ? 0 : t.status === 'closed' ? 2 : 1;
    return `<ol class="track">${['Açıldı', t.status === 'waiting' ? 'Beklemede' : 'İşlemde', 'Kapatıldı'].map((label, i) => `<li ${i === pos ? 'aria-current="step"' : ''} class="${i <= pos ? 'reached' : ''}">${i < pos ? icon('check') : '<span></span>'}${label}</li>`).join('')}</ol>`;
  }
  function resetFilters() {
    query = '';
    priority = '';
    order = 'recent';
  }
  function entrance() {
    const el = $('.content');
    if (el && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.animate(
        [
          { opacity: 0.4, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 240, easing: 'ease-out' },
      );
      el.querySelectorAll('.metric,.chart,.shortcuts button').forEach((card, i) =>
        card.animate(
          [
            { opacity: 0, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 270, delay: i * 42, fill: 'backwards', easing: 'ease-out' },
        ),
      );
    }
  }
  function render() {
    const nav = pages();
    page ||= Object.keys(nav)[0];
    const staff = me.role === 'staff';
    root.innerHTML = `<div class="shell support ${staff ? 'staff' : ''}"><aside><div class="brand"><img src="favicon.svg" alt="">DeskFlow</div>
 <nav aria-label="Ana menü">${Object.entries(nav)
   .map(
     ([k, [title, i, test]]) =>
       `<button ${page === k ? 'aria-current="page"' : ''} data-page="${k}" class="${page === k ? 'current' : ''}">${icon(i)}${title}${test && !preview ? '<small>' + state.tickets.filter(test).length + '</small>' : ''}</button>`,
   )
   .join('')}</nav>
 <div class="profile"><span class="avatar">${esc(
   me.name
     .split(' ')
     .map((w) => w[0])
     .join('')
     .slice(0, 2),
 )}</span><strong>${esc(me.name)}</strong><small>${roles[me.role]}</small><button data-do="logout" aria-label="Çıkış yap" title="Çıkış yap">${icon('logout')}</button></div></aside>
 <section class="content"><header><span>Destek Merkezi <b class="crumb"> / ${nav[page][0]}</b></span><div class="head-tools">${button('guide', 'Rehber')}${button('updates', icon('bell') + ' Son hareketler')}</div></header>
 ${page === 'dashboard' ? dashboard() : intro(staff, nav[page][0])}
 ${page === 'dashboard' || nav[page][2] ? controls() : ''}
 <div id="list"></div></section></div>`;
    list();
    if (innerWidth < 850) {
      const bar = $('nav'), current = $('nav .current');
      bar.scrollLeft = current.getBoundingClientRect().left - bar.getBoundingClientRect().left - 12;
    }
  }

  function row(t) {
    return `<button class="row" data-id="${t.id}"><span class="code">${number(t)}</span><span class="subject"><strong>${esc(t.title)}</strong><small>${esc(t.category)} · <span class="${t.priority === urgency[2] ? 'urgent' : ''}">${esc(t.priority)}</span> · ${name(t.ownerId)}</small></span>${status(t)}<span>${name(t.assigneeId)}<small>${date(t.updatedAt)}</small></span>${icon('arrow')}</button>`;
  }
  function renderAdmin(box) {
    const { tickets, users } = state;
    const open = tickets.filter((t) => t.status !== 'closed');
    const identity = (u) => {
      const initials = u.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => Array.from(w)[0])
        .join('')
        .toLocaleUpperCase('tr');
      return `<div class="df-identity"><span class="df-avatar df-${u.role}" aria-hidden="true">${esc(initials)}</span>
        <div><strong>${esc(u.name)}</strong><small>@${esc(u.username)}</small></div></div>`;
    };
    if (page === 'users') {
      const normalize = (value) => value.toLocaleLowerCase('tr').replaceAll('ı', 'i');
      const matches = users.filter((u) =>
        normalize([u.name, u.username, u.department, roles[u.role]].join(' ')).includes(normalize(query.trim())),
      );
      box.innerHTML = `<section class="df-admin df-panel">
        <div class="df-admin-head"><h2>Personel dizini</h2><span role="status">${matches.length} / ${users.length} kişi</span></div>
        ${
          matches.length
            ? `<ul>${matches
                .map((u) => {
                  const staff = u.role === 'staff';
                  const count = open.filter((t) => (staff ? t.ownerId : t.assigneeId) === u.id).length;
                  return `<li class="df-account">${identity(u)}<span>${esc(u.department)}</span>
            <span class="df-role df-${u.role}">${icon(staff ? 'users' : u.role === 'admin' ? 'shield' : 'assets')}${roles[u.role]}</span>
            <span class="df-count">${count} ${staff ? 'açık talep' : 'aktif görev'}</span></li>`;
                })
                .join('')}</ul>`
            : '<p>Bu aramayla eşleşen hesap yok. Ad, kullanıcı adı, departman veya rol ile tekrar dene.</p>'
        }
      </section>`;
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
      <section class="df-overview df-panel" aria-label="Tüm zamanların talep özeti">${totals.map(([label, value, key]) => `<div>${icon(key)}<span>${label}</span><strong>${value}</strong></div>`).join('')}</section>
      <div class="df-report">
        <section class="df-panel">
          <h2>Ekip iş yükü</h2>
          <p>Çubuklar, her çalışana atanmış açık ve kapanan talepleri karşılaştırır. Atama bekleyenler bu dağılıma dahil edilmez.</p>
          <ul>${team
            .map(
              ({ user, active, closed }) => `<li>
            <div class="df-admin-head">${identity(user)}<div class="df-values"><span>${active} açık</span><span>${closed} kapanan</span></div></div>
            ${track(active, closed, max)}</li>`,
            )
            .join('')}</ul>
        </section>
        <section class="df-panel"><h2>Kategori dağılımı</h2>
          <p>Tüm talepler içinde her kategorinin payı.</p>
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
  }

  function list() {
    const box = $('#list');
    if (page === 'users' || page === 'reports') return renderAdmin(box);
    const items = records()
      .filter(page === 'dashboard' ? groups[segment][2] : pages()[page][2])
      .filter((t) => !priority || t.priority === priority)
      .filter((t) =>
        [number(t), t.title, t.category].join(' ').toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')),
      );
    if (order === 'old') items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (order === 'urgent') items.sort((a, b) => urgency.indexOf(b.priority) - urgency.indexOf(a.priority));
    $('#result-count').textContent = items.length + ' talep';
    box.innerHTML =
      items
        .map((t) =>
          preview
            ? `<div class="row"><span class="code">${number(t)}</span><span class="subject"><strong>${t.title}</strong><small>Örnek · ${t.category}</small></span>${status(t)}<span>${!t.assigneeId ? 'Atanmadı' : t.assigneeId === me.id ? 'Ben' : 'IT ekibi'}<small>${date(t.updatedAt)}</small></span></div>`
            : row(t),
        )
        .join('') ||
      `<div class="empty">${icon('inbox')}<h3>${query || priority ? 'Eşleşen talep yok' : 'Burada henüz talep yok'}</h3>${query || priority ? button('clear', 'Filtreleri temizle') : page === 'pool' ? 'Yeni talepler otomatik olarak burada görünecek.' : me.role === 'staff' && page === 'mine' ? 'Destek almak için yeni bir talep oluşturabilirsin.' : ''}</div>`;
  }
  function show(title, html) {
    document.body.append($('#toast'));
    panel.innerHTML = `<header><strong>${title}</strong><button data-do="dismiss" aria-label="Kapat">${icon('close')}</button></header>${html}`;
    panel.setAttribute('aria-label', panel.querySelector('header').textContent.trim());
    panel.scrollTop = 0;
    if (!panel.open) panel.showModal();
  }
  function form(id, body, label) {
    return `<form id="${id}">${body}<button class="primary">${label}</button></form>`;
  }
  function create(category) {
    show(
      'Yeni destek talebi',
      form(
        'create',
        '<p class="hint">Kısaca ne olduğunu anlat. IT ekibi talebini bu bilgilerle inceleyecek.</p>' +
          select('Kategori', 'category', options(Object.keys(categories))) +
          field('Başlık', 'title', 140) +
          field('Lokasyon', 'location') +
          select('Aciliyet', 'priority', options(urgency)) +
          area('Sorunu anlat', 'description') +
          '<small id="draft-state">Taslak bu sekmede otomatik kaydedilir.</small>',
        'Talebi gönder',
      ),
    );
    const f = $('#create');
    f.elements.title.placeholder = 'Örn. VPN bağlantım kopuyor';
    f.elements.location.placeholder = 'Örn. A Blok, kat 2 veya evden çalışma';
    f.elements.description.placeholder = 'Sorun ne zaman başladı? Bir hata mesajı gördün mü? Şifre paylaşma.';
    const saved = sessionStorage.getItem(draftKey());
    if (saved) {
      for (const [key, val] of Object.entries(JSON.parse(saved)))
        if (f.elements.namedItem(key)) f.elements.namedItem(key).value = val;
      $('#draft-state').textContent = 'Bu sekmedeki taslağın geri yüklendi.';
    }
    if (category) f.elements.category.value = category;
    f.elements.title.focus();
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
 ${progress(t)}
 <p class="copy description">${esc(t.description)}</p>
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
 <h3>Yazışmalar</h3>${t.messages.map((m) => `<article class="${m.internal ? 'note' : ''}"><small>${name(m.userId)} · ${date(m.createdAt)}${m.internal ? ' · Dahili not' : ''}</small><div class="copy">${esc(m.text)}</div></article>`).join('') || '<p>Henüz mesaj yok. ' + (staff ? 'Buradan IT ekibine bilgi ekleyebilirsin.' : !manage ? 'Yazışmaya katılmak için önce talebi üstlen.' : 'Yanıtın talebi açan kişiye görünür.') + '</p>'}
 ${!closed && (staff || manage) ? form('message', area('Mesaj', 'text') + (staff ? '' : '<label><input type="checkbox" name="internal"> Dahili not · Sadece IT ekibi</label>'), 'Gönder') : ''}`,
    );
    if ($('#message textarea')) $('#message textarea').placeholder = 'Mesajını yaz…';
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
      priority = $('#priority').value;
      order = $('#order').value;
      list();
    }
  };
  document.oninput = (e) => {
    if (e.target.form?.id === 'create') {
      sessionStorage.setItem(draftKey(), JSON.stringify(Object.fromEntries(new FormData(e.target.form))));
      $('#draft-state').textContent = 'Taslak bu sekmede kaydedildi.';
    }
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
    if (b.dataset.category) return create(b.dataset.category);
    if (a === 'guide') return guide();
    if (a === 'clear') {
      resetFilters();
      render();
      return;
    }
    if (a === 'preview') {
      resetFilters();
      preview = !preview;
      query = '';
      render();
      return;
    }
    if (b.dataset.filter) {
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
      preview = false;
      segment = 'open';
      page = p;
      resetFilters();
      render();
      entrance();
      window.scrollTo(0, 0);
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
    if (a === 'updates' && preview) {
      notify('Örnek görünümde hareketler kapalı.');
      return;
    }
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
    if (b.disabled) return;
    run(b, async () => {
      if (f.id === 'signin') {
        token = sessionStorage.dfPortal = (await api('login', d)).token;
        await refresh(true);
        entrance();
        return;
      }
      if (f.id === 'create' || f.id === 'add') {
        await api(f.id === 'create' ? 'tickets' : 'users', d);
        dismiss();
        query = '';
        if (f.id === 'create') {
          sessionStorage.removeItem(draftKey());
          resetFilters();
          page = 'mine';
        }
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
