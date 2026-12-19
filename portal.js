'use strict';
(() => {
  const $ = (s) => document.querySelector(s);
  const root = $('#root'),
    panel = $('#panel');
  const icons = {
    ...DESK_ICONS,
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
        return (loading ||= fetch('/api/attachments/' + encodeURIComponent(file.id), {
          headers: { Authorization: 'Bearer ' + token },
          signal,
        })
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
  }
  panel.oncancel = (e) => {
    if ($('#create[aria-busy]')) e.preventDefault();
    else dismiss();
  };
  let disposeSky;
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
    resetFilters();
    state = me = page = null;
    preview = false;
    segment = 'open';
    query = '';
    root.replaceChildren($('#login').content.cloneNode(true));
    root.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
    const sky = $('#night-sky'),
      toggle = $('#motion-switch');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    function motion(paused) {
      sky.dataset.paused = String(paused);
      toggle.setAttribute('aria-label', paused ? 'Animasyonu başlat' : 'Animasyonu duraklat');
      toggle.title = toggle.getAttribute('aria-label');
      toggle.innerHTML = paused
        ? icon('play')
        : '<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="3" height="12" rx="1"/><rect x="11" y="3" width="3" height="12" rx="1"/></svg>';
    }
    motion(localStorage.getItem('dfMotion') === 'paused' || reduce.matches);
    toggle.onclick = () => {
      motion(sky.dataset.paused !== 'true');
      localStorage.setItem('dfMotion', sky.dataset.paused === 'true' ? 'paused' : 'active');
    };
    disposeSky?.();
    mountTheme();
    disposeSky = startNightScene(sky);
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
    return `<section class="welcome panorama"><canvas class="sky-strip" aria-hidden="true"></canvas>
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
    return `<section class="page-banner panorama ${home ? 'home' : ''}"><canvas class="sky-strip" aria-hidden="true"></canvas><div>
    <small>${home ? 'Merhaba, ' + esc(me.name.split(' ')[0]) : staff ? 'Destek geçmişi' : roles[me.role]}</small>
    <h1>${home ? 'Nasıl yardımcı olabiliriz?' : title}</h1><p>${tips[page]}</p></div>
    ${page === 'users' ? button('add', icon('plus') + ' Personel ekle', 'primary') : ''}</section>
    ${home ? `<div class="category-grid home-grid">${categoryCards('home')}</div>` : ''}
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
            [
              'Yeni talep aç',
              'Kartlardan bir kategori seç. Hangi cihazda, nerede ve ne zaman sorun yaşadığını anlat.',
            ],
            [
              'Dosya ekle',
              'Ekran görüntüsünü Ctrl + V ile yapıştır veya dosyaları formun üzerine bırak. Göndermeden önce özel bilgileri gizle.',
            ],
            ['Yanıtları takip et', 'Taleplerim sayfasında kaydı aç. Yazışmalar bölümünden IT ekibine bilgi ekle.'],
            [
              'Çözümü incele',
              'Kapatılanlar bölümünde çözüm notunu görebilirsin. Sorun devam ediyorsa talebi yeniden aç.',
            ],
          ]
        : [
            [
              'Bildirimleri ayarla',
              'Üst çubuktaki hoparlörden sesi açıp deneyebilirsin. Yeni talep kartına tıklarsan ilgili kayıt açılır.',
            ],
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
      el.querySelectorAll('.metric,.chart').forEach((card, i) =>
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
    ['Sesi ayarla', 'Yeni talep sesini üst çubuktaki hoparlörden değiştirebilirsin.', 2],
  ];
  const managerTips = [
    ['İş yükünü incele', 'Raporlar bölümünde ekipteki açık ve kapanan görevleri karşılaştır.', 1],
    ['Ekibe katılanlar', 'Personeller bölümünden hesap açabilir ve erişim rolünü seçebilirsin.', 3],
    ['Görevi devret', 'Talep detayında Görevi ata veya devret ile sorumluyu değiştirebilirsin.', 4],
  ];
  function operationsRail() {
    return `<section class="rail-tips" aria-label="Destek ipuçları">${sideTip()}</section>
      <button type="button" data-do="rail-guide" class="rail-help">${icon('knowledge')}Kullanım rehberi${icon('arrow')}</button>`;
  }
  function findTickets() {
    if (!me || me.role === 'staff' || panel.open) return;
    show(
      'Talep ara',
      `<label class="finder-label">Tüm taleplerde ara<input id="ticket-find" type="search" placeholder="Numara, başlık, personel veya kategori" autocomplete="off"></label>
      <div class="finder-tabs">${['Tümü', 'Açık', 'Acil', 'Kapalı'].map((text, i) => `<button type="button" aria-pressed="${i === 0}">${text}</button>`).join('')}</div>
      <p id="match-count" role="status"></p><div id="matches"></div>`,
    );
    const input = $('#ticket-find'),
      tabs = [...panel.querySelectorAll('.finder-tabs button')];
    const normalize = (s) => s.toLocaleLowerCase('tr').replaceAll('ı', 'i');
    let filter = 0;
    function search() {
      const q = normalize(input.value.trim());
      const people = new Map(state.users.map((u) => [u.id, u.name]));
      const result = state.tickets.filter((t) => {
        const open = t.status !== 'closed';
        return (
          [true, open, open && t.priority === urgency[2], !open][filter] &&
          normalize(
            [number(t), t.title, t.category, people.get(t.ownerId), people.get(t.assigneeId)].join(' '),
          ).includes(q)
        );
      });
      $('#match-count').textContent = (preview ? 'Gerçek kayıtlar · ' : '') + result.length + ' talep';
      $('#matches').innerHTML = result.map(row).join('') || '<p>Bu ölçütlere uygun talep yok.</p>';
    }
    tabs.forEach(
      (tab, i) =>
        (tab.onclick = () => {
          filter = i;
          tabs.forEach((b) => b.setAttribute('aria-pressed', String(b === tab)));
          search();
        }),
    );
    input.oninput = search;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') $('#matches button')?.click();
    };
    search();
    input.focus();
  }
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
    return `<div class="tip-top"><span>İPUCU</span><div class="tip-art">${categoryArt(art, 'sidebar')}</div></div>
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

  function render() {
    const existingSky = $('.sky-strip');
    if (!existingSky) {
      disposeSky?.();
      disposeSky = null;
    }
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
 <section class="content"><header><span>Destek Merkezi <b class="crumb"> / ${nav[page][0]}</b></span><div class="head-tools">${button('guide', 'Rehber')}${alerts.actions()}<button data-do="updates" aria-label="Son hareketler">${icon('bell')}<span>Son hareketler</span><b id="unread-count" hidden></b></button></div></header>
 ${page === 'dashboard' ? dashboard() : intro(staff, nav[page][0])}
 ${page === 'dashboard' || nav[page][2] ? controls() : ''}
 <div id="list"></div></section></div>`;
    const banner = $('.sky-strip');
    if (existingSky && banner) banner.replaceWith(existingSky);
    else if (banner) {
      banner.dataset.paused = String(
        localStorage.getItem('dfMotion') === 'paused' || matchMedia('(prefers-reduced-motion: reduce)').matches,
      );
      disposeSky = startNightScene(banner);
    }
    list();
    mountTheme();
    alerts.paint();
    if (innerWidth < 850) {
      const bar = $('nav'),
        current = $('nav .current');
      bar.scrollLeft = current.getBoundingClientRect().left - bar.getBoundingClientRect().left - 12;
    }
  }

  function row(t) {
    return `<button class="row ${alerts.isNew(t.id) ? 'unread' : ''}" data-id="${t.id}"><span class="code">${number(t)}</span><span class="subject"><strong>${esc(t.title)}</strong>${t.attachments?.length ? '<span class="has-files" aria-label="Ek sayısı">' + icon('clip') + t.attachments.length + '</span>' : ''}<small>${esc(t.category)} · <span class="${t.priority === urgency[2] ? 'urgent' : ''}">${esc(t.priority)}</span> · ${name(t.ownerId)}</small></span>${status(t)}<span>${name(t.assigneeId)}<small>${date(t.updatedAt)}</small></span>${icon('arrow')}</button>`;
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
      return `<div class="df-identity"><span class="df-avatar df-kind-${u.role}" aria-hidden="true">${esc(initials)}</span>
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
            <span class="df-role df-kind-${u.role}">${icon(staff ? 'users' : u.role === 'admin' ? 'shield' : 'assets')}${roles[u.role]}</span>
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
       <footer><small id="draft-state">Metin bu sekmede korunur.</small><button class="primary">Talebi gönder ${icon('arrow')}</button></footer>
       </section></form>`,
    );
    initUpload();
    const f = $('#create');
    for (const k of ['title', 'description', 'location', 'priority']) {
      if (draft[k]) f.elements.namedItem(k).value = draft[k];
    }
    if (saved) $('#draft-state').textContent = 'Taslağın geri yüklendi.';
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
    alerts.mark(id);
    document.querySelectorAll('[data-id="' + id + '"]').forEach((el) => el.classList.remove('unread'));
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
 <h3>Yazışmalar</h3>${t.messages.map((m) => `<article class="${m.internal ? 'note' : ''}"><small>${name(m.userId)} · ${date(m.createdAt)}${m.internal ? ' · Dahili not' : ''}</small><div class="copy">${esc(m.text)}</div></article>`).join('') || '<p>Henüz mesaj yok. ' + (staff ? 'Buradan IT ekibine bilgi ekleyebilirsin.' : !manage ? 'Yazışmaya katılmak için önce talebi üstlen.' : 'Yanıtın talebi açan kişiye görünür.') + '</p>'}
 ${!closed && (staff || manage) ? form('message', area('Mesaj', 'text') + (staff ? '' : '<label><input type="checkbox" name="internal"> Dahili not · Sadece IT ekibi</label>'), 'Gönder') : ''}`,
    );
    initAttachmentList(t);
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
    const newAlert = alerts.sync();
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
      if (!newAlert) notify(number(t) + ' · ' + statuses[t.status] + ' · ' + t.title);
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
    if (e.target.form?.id === 'create' && e.target.type !== 'file') {
      sessionStorage.setItem(draftKey(), JSON.stringify(Object.fromEntries(new FormData(e.target.form))));
      $('#draft-state').textContent = 'Form metni bu sekmede kaydedildi.';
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
      if (sessionStorage.getItem(draftKey())) {
        create();
        notify('Mevcut taslağın açıldı. Yazdığın bilgiler korundu.');
        return;
      }
      create(Object.keys(categories)[index]);
      const f = $('#create');
      f.elements.title.value = title;
      f.elements.title.dispatchEvent(new Event('input', { bubbles: true }));
      f.elements.location.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.category) return create(b.dataset.category);
    if (a === 'categories') return create(null, true);
    if (a === 'continue') return create();
    if (a === 'sound') return alerts.settings();
    if (a === 'find') return findTickets();
    if (a === 'guide' || a === 'rail-guide') return guide();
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
    if (a === 'create') return create();
    if (a === 'add') return add();
    if (a === 'dismiss') return dismiss();
    if (a === 'updates' && preview) {
      preview = false;
      resetFilters();
      render();
    }
    if (a === 'updates') {
      alerts.mark();
      document.querySelectorAll('.row.unread').forEach((el) => el.classList.remove('unread'));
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
    let submitted;
    if (b.disabled) return;
    run(b, async () => {
      if (f.id === 'signin') {
        alerts.unlock();
        token = sessionStorage.dfPortal = (await api('login', d)).token;
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          await $('.night-login').animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.035)' }], {
            duration: 240,
            easing: 'ease-in',
          }).finished;
        }
        await refresh(true);
        entrance();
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
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            });
          }
        } else notify('Hesap oluşturuldu.');
        return;
      }
      if (f.id === 'message') d.internal = !!d.internal;
      if (f.id === 'assign') d.assigneeId = Number(d.assigneeId);
      await update(f.id === 'resolve' ? 'close' : f.id, d);
    });
  };
  document.addEventListener('visibilitychange', () => {
    if (token && !document.hidden) refresh().catch(() => {});
  });
  if (token) refresh(true).catch(() => login());
  else login();
  setInterval(() => {
    if (token && (!document.hidden || (me && me.role !== 'staff' && !alerts.connected)))
      refresh().catch(() => notify('Bağlantı kesildi. Yeniden deneniyor…'));
  }, 4000);
})();
