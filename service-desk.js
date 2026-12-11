/* Shared views for the service desk routes. Records are read through the app's data lock. */
const DESK_GROUPS = {
    general: ['dashboard', 'inbox', 'notifications'],
    operations: ['tickets', 'my-tickets', 'incidents', 'requests', 'sla'],
    resources: ['assets', 'users', 'teams', 'knowledge', 'catalog'],
    administration: ['reports', 'activity', 'settings']
};
const DESK_PAGES = ['inbox', 'notifications', 'my-tickets', 'sla', 'assets', 'users', 'teams', 'incidents', 'requests', 'catalog', 'activity'];
const DESK_ICONS = {
    inbox: '<path d="M3 13 6 5h12l3 8v6H3zM3 13h5l2 3h4l2-3h5"/>',
    notifications: '<path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9M10 21h4"/>',
    'my-tickets': '<circle cx="12" cy="7" r="3"/><path d="M4 20v-2a6 6 0 0 1 6-6h2m3 5 2 2 4-4"/>',
    'ticket-detail': '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="2.5"/>',
    'ticket-priority': '<path d="M5 20V4m0 1h14l-3 4 3 4H5"/>',
    sla: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    assets: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    users: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
    teams: '<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
    incidents: '<path d="M12 3 2 20h20zM12 9v4m0 3h.01"/>',
    requests: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2m-6 7 2 2 4-4m-6 7h6"/>',
    catalog: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
    activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    access: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    network: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4m-6 4v-4h12v4"/>',
    software: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18m-12 4-2 2 2 2m6-4 2 2-2 2"/>'
};
const DESK_COPY = {
    'nav.group.general': ['Genel', 'General'],
    'nav.group.operations': ['Destek operasyonları', 'Support operations'],
    'nav.group.resources': ['Kaynaklar', 'Resources'],
    'nav.group.administration': ['Analiz ve yönetim', 'Analysis and administration'],
    'pages.inbox.title': ['Gelen Kutusu', 'Inbox'],
    'pages.notifications.title': ['Bildirimler', 'Notifications'],
    'pages.my-tickets.title': ['Taleplerim', 'My Tickets'],
    'pages.sla.title': ['SLA Takibi', 'SLA Monitoring'],
    'pages.assets.title': ['Varlık Yönetimi', 'Asset Management'],
    'pages.users.title': ['Kullanıcılar', 'Users'],
    'pages.teams.title': ['Destek Ekipleri', 'Support Teams'],
    'pages.incidents.title': ['Olay Yönetimi', 'Incident Management'],
    'pages.requests.title': ['Hizmet Talepleri', 'Service Requests'],
    'pages.catalog.title': ['Hizmet Kataloğu', 'Service Catalogue'],
    'pages.activity.title': ['İşlem Geçmişi', 'Activity Log'],
    'audit.actor': ['İşlem sahibi', 'Actor'], 'audit.event': ['Olay türü', 'Event type'], 'audit.record': ['İlgili kayıt', 'Related record'],
    'audit.anyEvent': ['Tüm olay türleri', 'All event types'],
    'audit.demo': ['Bu kayıtlar tarayıcıda saklanan demo işlem geçmişidir.', 'This demo activity log is stored in the browser.'],
    'audit.login': ['Kullanıcı girişi', 'User signed in'], 'audit.logout': ['Kullanıcı çıkışı', 'User signed out'],
    'audit.ticketCreate': ['Ticket oluşturuldu', 'Ticket created'], 'audit.ticketEdit': ['Ticket düzenlendi', 'Ticket edited'], 'audit.ticketDelete': ['Ticket silindi', 'Ticket deleted'],
    'audit.assignment': ['Personel ataması değişti', 'Staff assignment changed'], 'audit.teamAssignment': ['Ekip ataması değişti', 'Team assignment changed'],
    'audit.status': ['Ticket durumu değişti', 'Ticket status changed'], 'audit.incidentCreate': ['Olay oluşturuldu', 'Incident created'],
    'audit.incidentEdit': ['Olay güncellendi', 'Incident updated'], 'audit.requestCreate': ['Hizmet talebi oluşturuldu', 'Service request created'],
    'audit.requestUpdate': ['Hizmet talebi güncellendi', 'Service request updated'], 'audit.approval': ['Hizmet talebi onaylandı', 'Service request approved'],
    'audit.rejection': ['Hizmet talebi reddedildi', 'Service request rejected'],
    'audit.assetCreate': ['IT varlığı eklendi', 'IT asset added'], 'audit.assetEdit': ['IT varlığı düzenlendi', 'IT asset edited'],
    'audit.assetAssignment': ['IT varlığı ataması değişti', 'IT asset assignment changed'],
    'audit.teamSave': ['Ekip kaydedildi', 'Team saved'], 'audit.userSave': ['Kullanıcı kaydedildi', 'User saved'],
    'audit.recordDelete': ['Kayıt silindi', 'Record deleted'], 'audit.settings': ['Ayarlar güncellendi', 'Settings updated'],
    'audit.import': ['Veri içe aktarıldı', 'Data imported'], 'audit.reset': ['Demo verileri sıfırlandı', 'Demo data reset'],
    'audit.demoLoad': ['Demo verileri eklendi', 'Demo records added'],
    'status.pending': ['Beklemede', 'Pending'],
    'desk.all': ['Tümü', 'All'], 'desk.new': ['Yeni talepler', 'New tickets'],
    'desk.high': ['Yüksek öncelikli', 'High priority'], 'desk.critical': ['Kritik', 'Critical'],
    'desk.unread': ['Okunmamış', 'Unread'], 'desk.ticketEvents': ['Ticket bildirimleri', 'Ticket notifications'],
    'desk.assignments': ['Personel atamaları', 'Assignments'], 'desk.from': ['Başlangıç', 'From'], 'desk.to': ['Bitiş', 'To'],
    'desk.markRead': ['Okundu yap', 'Mark read'], 'desk.openTicket': ['Talebi aç', 'Open ticket'],
    'desk.claim': ['Kendime ata', 'Assign to me'], 'desk.assign': ['Personel ata', 'Assign staff'],
    'desk.changePriority': ['Önceliği değiştir', 'Change priority'], 'desk.filter': ['Görünüm filtresi', 'View filter'],
    'desk.doneToday': ['Bugün tamamlananlar', 'Completed today'], 'desk.breaches': ['Gerçekleşen ihlaller', 'Breached'],
    'desk.warnings': ['Yaklaşan ihlaller', 'At risk'], 'desk.active': ['Aktif talepler', 'Active tickets'],
    'desk.responsePending': ['İlk yanıt bekleyenler', 'Awaiting first response'], 'desk.avgResponse': ['Ort. ilk yanıt süresi', 'Average first response'],
    'desk.completedCompliance': ['Tamamlananlarda SLA uyumu', 'SLA compliance for completed tickets'],
    'desk.slaScope': ['Sayaçlar tüm dönemleri kapsar. Bekleyen ilk yanıtlar ve yaklaşan ihlaller aktif talepleri, gerçekleşen ihlaller aktif ve tamamlanan talepleri kapsar. SLA uyumu çözülen ve kapatılan taleplerden, ortalama ilk yanıt ise yanıtlanan taleplerden hesaplanır. Filtreler yalnızca tabloyu değiştirir.',
        'Counters cover all dates. Pending first responses and upcoming breaches count active tickets, while actual breaches include active and completed tickets. Compliance counts resolved and closed tickets, and the first response average uses answered tickets. Filters apply only to the table.'],
    'desk.responseLeft': ['Kalan yanıt süresi', 'Response time remaining'], 'desk.resolutionLeft': ['Kalan çözüm süresi', 'Resolution time remaining'],
    'desk.noResults': ['Bu görünümde kayıt bulunamadı.', 'No records match this view.'],
    'desk.message': ['Bildirim', 'Notification'], 'desk.search': ['Kayıtlarda ara', 'Search records'],
    'desk.actorUnavailable': ['Demo yönetici şu anda atanabilir durumda değil.', 'The demo administrator cannot currently be assigned.'],
    'desk.actorRequired': ['Demo oturumunun bağlı olduğu yönetici kaydı silinemez.', 'The administrator linked to the demo session must be retained.'],
    'desk.openRelated': ['Açık destek talepleri', 'Open support tickets'],
    'desk.deleteNotification': ['Bu bildirim silinsin mi?', 'Delete this notification?'],
    'desk.createTestNotification': ['Test bildirimi oluştur', 'Create test notification'],
    'desk.testNotificationCreated': ['Test bildirimi oluşturuldu.', 'Test notification created.'],
    'notifications.test': ['Test bildirimi', 'Test notification'],
    'notifications.testMessage': ['Bildirim listesini ve zil sayacını kontrol etmek için oluşturuldu.', 'Created to check the notification list and bell counter.'],
    'desk.id': ['Kayıt no', 'Record ID'], 'desk.name': ['Ad', 'Name'], 'desk.type': ['Tür', 'Type'],
    'desk.asset': ['IT varlığı', 'IT asset'], 'desk.team': ['Destek ekibi', 'Support team'], 'desk.directoryUser': ['Talep sahibi kaydı', 'Requester profile'],
    'desk.position': ['Pozisyon', 'Job title'], 'desk.brand': ['Marka', 'Brand'], 'desk.model': ['Model', 'Model'],
    'desk.serial': ['Seri numarası', 'Serial number'], 'desk.os': ['İşletim sistemi', 'Operating system'], 'desk.location': ['Lokasyon', 'Location'],
    'desk.purchase': ['Satın alma tarihi', 'Purchase date'], 'desk.warranty': ['Garanti bitişi', 'Warranty expiry'],
    'desk.assetUser': ['Atanan kullanıcı', 'Assigned user'], 'desk.maintenance': ['Bakım geçmişi', 'Maintenance history'],
    'desk.maintenanceNote': ['Bakım notu ekle', 'Add maintenance note'], 'desk.relatedTickets': ['İlgili destek talepleri', 'Related tickets'],
    'desk.relatedAssets': ['Atanan varlıklar', 'Assigned assets'], 'desk.newAsset': ['Yeni varlık', 'New asset'],
    'desk.newTeam': ['Yeni ekip', 'New team'], 'desk.leader': ['Ekip lideri', 'Team lead'], 'desk.members': ['Üyeler', 'Members'],
    'desk.completed': ['Tamamlanan talepler', 'Completed tickets'], 'desk.workload': ['Üye başına aktif talep', 'Active tickets per member'],
    'desk.anyStatus': ['Tüm durumlar', 'All statuses'], 'desk.anyType': ['Tüm türler', 'All types'],
    'desk.anyTeam': ['Tüm ekipler', 'All teams'],
    'desk.openTeamTickets': ['Ekip taleplerini filtrele', 'Filter team tickets'], 'desk.teamMismatch': ['Atanan personel seçilen ekibin üyesi olmalı.', 'The assignee must be a member of the selected team.'],
    'desk.deleteRecord': ['Bu kayıt silinsin mi?', 'Delete this record?'], 'desk.saved': ['Kayıt kaydedildi.', 'Record saved.'],
    'desk.invalid': ['Alanları ve tarihleri kontrol edin.', 'Check the fields and dates.'], 'desk.history': ['İşlem geçmişi', 'History'],
    'desk.created': ['Kayıt oluşturuldu', 'Record created'], 'desk.edited': ['Kayıt güncellendi', 'Record updated'],
    'desk.demo': ['Demo kaydı', 'Demo record'], 'desk.export': ['CSV dışa aktar', 'Export CSV'], 'desk.choose': ['Seçin', 'Select'],
    'asset.desktop': ['Masaüstü bilgisayar', 'Desktop'], 'asset.laptop': ['Dizüstü bilgisayar', 'Laptop'],
    'asset.monitor': ['Monitör', 'Monitor'], 'asset.printer': ['Yazıcı', 'Printer'], 'asset.network': ['Ağ cihazı', 'Network device'],
    'asset.phone': ['Telefon', 'Phone'], 'asset.peripheral': ['Çevre birimi', 'Peripheral'], 'asset.license': ['Yazılım lisansı', 'Software licence'],
    'asset.in_use': ['Kullanımda', 'In use'], 'asset.available': ['Müsait', 'Available'],
    'asset.maintenance': ['Bakımda', 'In maintenance'], 'asset.retired': ['Hizmet dışı', 'Retired'],
    'desk.newIncident': ['Yeni olay', 'New incident'], 'desk.newRequest': ['Yeni hizmet talebi', 'New service request'],
    'desk.closeIncident': ['Olayı kapat', 'Close incident'],
    'desk.affectedService': ['Etkilenen hizmet', 'Affected service'], 'desk.impact': ['Etki seviyesi', 'Impact'], 'desk.urgency': ['Aciliyet', 'Urgency'],
    'desk.startTime': ['Başlangıç zamanı', 'Start time'], 'desk.resolveTime': ['Çözüm zamanı', 'Resolution time'], 'desk.rootCause': ['Kök neden', 'Root cause'],
    'desk.completedAt': ['Tamamlanma tarihi', 'Completion date'], 'desk.approval': ['Onay durumu', 'Approval status'],
    'desk.requestType': ['Talep türü', 'Request type'], 'desk.demoApproval': ['Onaylar bu tarayıcıda iş akışı simülasyonu olarak kaydedilir.', 'Approvals are recorded as a workflow simulation in this browser.'],
    'desk.demoIncidents': ['Örnek olaylar demo kayıtlarıdır. Bu ekran kesinti algılamaz.', 'Sample incidents are demo records. This view does not detect outages.'],
    'desk.catalogTarget': ['Tahmini demo hedefi', 'Estimated demo target'], 'desk.makeRequest': ['Talep oluştur', 'Create request'],
    'desk.localTime': ['Tarih ve saat alanları tarayıcının saat dilimindedir.', 'Date and time inputs use the browser time zone.'],
    'inc.open': ['Açık', 'Open'], 'inc.investigating': ['İnceleniyor', 'Investigating'], 'inc.identified': ['Neden belirlendi', 'Identified'],
    'inc.monitoring': ['İzleniyor', 'Monitoring'], 'inc.resolved': ['Çözüldü', 'Resolved'], 'inc.closed': ['Kapalı', 'Closed'],
    'inc.vpn': ['VPN bağlantı kesintisi', 'VPN connection outage'], 'inc.net': ['Şirket ağı erişim problemi', 'Corporate network access issue'],
    'inc.email': ['E-posta sunucusu sorunu', 'Email server issue'], 'inc.erp': ['ERP sistemine erişilemiyor', 'ERP system unavailable'],
    'inc.printer': ['Yazıcı servis kesintisi', 'Print service outage'], 'inc.app': ['Uygulama hizmet kesintisi', 'Application service outage'],
    'req.requested': ['Talep edildi', 'Requested'], 'req.pending_approval': ['Onay bekliyor', 'Pending approval'],
    'req.approved': ['Onaylandı', 'Approved'], 'req.in_progress': ['İşlemde', 'In progress'], 'req.completed': ['Tamamlandı', 'Completed'], 'req.rejected': ['Reddedildi', 'Rejected'],
    'req.submit': ['Onaya gönder', 'Submit for approval'], 'req.approve': ['Onayla', 'Approve'], 'req.reject': ['Reddet', 'Reject'],
    'req.start': ['Çalışmaya başla', 'Start work'], 'req.complete': ['Tamamla', 'Complete'],
    'requestType.software': ['Yazılım kurulumu', 'Software installation'], 'requestType.account': ['Yeni kullanıcı hesabı', 'New user account'],
    'requestType.password': ['Parola sıfırlama', 'Password reset'], 'requestType.vpn': ['VPN erişimi', 'VPN access'], 'requestType.erp': ['ERP erişim yetkisi', 'ERP access'],
    'requestType.email': ['E-posta hesabı', 'Email account'], 'requestType.hardware': ['Donanım talebi', 'Hardware request'], 'requestType.license': ['Lisans talebi', 'Licence request'],
    'catalog.password': ['Parolayı sıfırla', 'Reset Password'], 'catalog.password.help': ['Bir hesap için parola sıfırlama talep edin.', 'Request a credential reset for an account.'],
    'catalog.vpn': ['VPN erişimi iste', 'Request VPN Access'], 'catalog.vpn.help': ['Gerekli uzak erişim kapsamını belirtin.', 'Specify the remote access you need.'],
    'catalog.software': ['Yazılım kurulumu iste', 'Request Software Installation'], 'catalog.software.help': ['Uygulama ve cihaz bilgilerini ekleyin.', 'Include the application and the target device.'],
    'catalog.laptop': ['Yeni dizüstü iste', 'Request New Laptop'], 'catalog.laptop.help': ['Ekipman ihtiyacınızı ve kullanım amacını açıklayın.', 'Describe the equipment need and purpose.'],
    'catalog.email': ['E-posta hesabı iste', 'Request Email Account'], 'catalog.email.help': ['Kişisel ya da paylaşılan posta hesabı talep edin.', 'Request an individual or shared mailbox.'],
    'catalog.network': ['Ağ sorununu bildir', 'Report Network Issue'], 'catalog.network.help': ['Etkilenen ağ ve lokasyonu destek ekibine bildirin.', 'Tell support which network and location are affected.'],
    'catalog.erp': ['ERP erişimi iste', 'Request ERP Access'], 'catalog.erp.help': ['Kullanmanız gereken ERP modülünü belirtin.', 'Specify the ERP module you need.'],
    'catalog.license': ['Yazılım lisansı iste', 'Request Software License'], 'catalog.license.help': ['Yazılımın adını ve lisans ihtiyacını belirtin.', 'Provide the software name and licensing needs.'],
    'catalog.printer': ['Yazıcı desteği iste', 'Request Printer Support'], 'catalog.printer.help': ['Yazıcı ve karşılaştığınız sorun hakkında bilgi verin.', 'Include the printer and the issue you encountered.'],
    'catalog.onboarding': ['Yeni çalışan kurulumu iste', 'Request New Employee Setup'], 'catalog.onboarding.help': ['İşe başlangıç için gerekli hesapları ve araçları listeleyin.', 'List the accounts and tools needed for onboarding.']
};
const DEMO_ACTOR_ID = 'deskflow-demo-admin';
const DESK_GROUPS_KEY = 'deskflow_sidebar_groups';

function deskActor(list = users, actorId = deskData.actorId) {
    return list.find(user => user.id === actorId) || list.find(user => user.id === DEMO_ACTOR_ID)
        || list.find(user => user.email.toLowerCase() === 'ayse@company.com' && user.role === 'admin');
}

function ensureDeskActor(list, actorId) {
    if (deskActor(list, actorId)) return list;
    return [...list, { id: DEMO_ACTOR_ID, name: 'Administrator', email: 'admin@deskflow.invalid', department: 'IT', role: 'admin', status: 'active', position: '', createdAt: null }];
}

function refreshDeskIdentity() {
    const name = deskActor()?.name || 'Administrator';
    const welcome = document.getElementById('dashboardWelcome');
    if (welcome) welcome.textContent = t('dashboard.welcome').replace('{name}', () => name);
    document.querySelectorAll('.profile-label strong, .profile-popover-heading strong').forEach(node => { node.textContent = name; });
    document.querySelectorAll('.profile-avatar').forEach(node => { node.textContent = [...name][0]?.toLocaleUpperCase(currentLang) || 'A'; });
}

function deskIcon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESK_ICONS[name] || '<rect x="4" y="4" width="16" height="16" rx="2"/>'}</svg>`;
}

function buildDeskNavigation() {
    const nav = document.getElementById('sidebarNav');
    const existing = new Map([...nav.querySelectorAll('.nav-link')].map(link => [link.dataset.page, link]));
    for (const [group, routes] of Object.entries(DESK_GROUPS)) {
        const wrapper = document.createElement('div');
        wrapper.className = 'desk-nav-group';
        wrapper.dataset.group = group;
        wrapper.innerHTML = `<button type="button" class="desk-nav-heading" data-i18n="nav.group.${group}" aria-controls="desk-nav-${group}"></button>
            <div class="desk-nav-fold" id="desk-nav-${group}"><div class="desk-nav-items"></div></div>`;
        const items = wrapper.querySelector('.desk-nav-items');
        for (const route of routes) {
            let link = existing.get(route);
            if (!link) {
                link = document.createElement('a');
                link.className = 'nav-link';
                link.href = '#' + route;
                link.dataset.page = route;
                link.dataset.i18nAria = 'pages.' + route + '.title';
                link.dataset.i18nTitle = link.dataset.i18nAria;
                link.innerHTML = `${deskIcon(route)}<span data-i18n="${link.dataset.i18nAria}"></span>`;
                if (['inbox', 'notifications', 'sla'].includes(route)) {
                    link.insertAdjacentHTML('beforeend', `<small class="desk-nav-count" id="desk-count-${route}" data-desk-count="${route}" hidden></small>`);
                }
            }
            items.append(link);
        }
        wrapper.querySelector('button').addEventListener('click', () => {
            const closed = closedDeskGroups();
            if (closed.has(group)) closed.delete(group);
            else closed.add(group);
            localStorage.setItem(DESK_GROUPS_KEY, JSON.stringify([...closed]));
            syncDeskGroups();
        });
        nav.append(wrapper);
    }
    if (typeof ResizeObserver === 'function') {
        const observer = new ResizeObserver(updateNavIndicator);
        nav.querySelectorAll('.desk-nav-fold').forEach(group => observer.observe(group));
    }
    syncDeskGroups();
}

function closedDeskGroups() {
    try { return new Set(readStored(DESK_GROUPS_KEY, [])); } catch { return new Set(); }
}

function syncDeskGroups(activeRoute = null) {
    const workspace = document.getElementById('workspace');
    const closed = closedDeskGroups();
    if (activeRoute) {
        const group = Object.keys(DESK_GROUPS).find(key => DESK_GROUPS[key].includes(activeRoute));
        if (closed.delete(group)) localStorage.setItem(DESK_GROUPS_KEY, JSON.stringify([...closed]));
    }
    const rail = workspace.classList.contains('sidebar-collapsed') && window.innerWidth > 1024;
    workspace.querySelectorAll('.desk-nav-group').forEach(group => {
        const expanded = rail || !closed.has(group.dataset.group);
        group.dataset.expanded = String(expanded);
        group.querySelector('button').setAttribute('aria-expanded', String(expanded));
        group.querySelector('.desk-nav-fold').inert = !expanded;
    });
    updateNavIndicator();
}

function updateDeskCounters(now = Date.now()) {
    const active = tickets.filter(ticket => !isCompleted(ticket));
    const warnings = active.filter(ticket => slaFor(ticket, now).state !== 'ok').length;
    const counts = {
        inbox: active.filter(ticket => ticket.status === 'open' || deskUnassigned(ticket)).length,
        notifications: notifications.filter(item => !item.read).length,
        sla: warnings
    };
    document.querySelectorAll('[data-desk-count]').forEach(badge => {
        const count = counts[badge.dataset.deskCount];
        badge.textContent = String(count);
        badge.hidden = !count;
        if (count) badge.parentElement.setAttribute('aria-describedby', badge.id);
        else badge.parentElement.removeAttribute('aria-describedby');
    });
}

function deskUnassigned(ticket) { return !ticket.assignedTo || !users.some(user => user.id === ticket.assignedTo); }

const DESK_FILTERS = {
    inbox: { all: 'desk.all', open: 'desk.new', unassigned: 'filters.unassigned', high: 'desk.high', critical: 'desk.critical' },
    'my-tickets': { all: 'desk.all', open: 'status.open', in_progress: 'status.inProgress', pending: 'status.pending', resolved: 'status.resolved' },
    notifications: { all: 'desk.all', unread: 'desk.unread', sla: 'table.sla', ticket: 'desk.ticketEvents', assignment: 'desk.assignments' },
    sla: { all: 'desk.all', active: 'desk.active', warning: 'desk.warnings', breach: 'desk.breaches' }
};

function deskButton(label, action, id = '', primary = false) {
    const isKey = Object.hasOwn(DESK_COPY, label) || Object.hasOwn(I18N[currentLang], label);
    return `<button type="button" class="btn btn-sm ${primary ? 'btn-primary' : 'btn-secondary'}" data-desk-action="${action}" data-id="${escapeHtml(id)}"${isKey ? ` data-i18n="${escapeHtml(label)}"` : ''}>${escapeHtml(t(label))}</button>`;
}

function deskIconButton(label, action, id, icon) {
    return `<button type="button" class="action-btn" data-desk-action="${action}" data-id="${escapeHtml(id)}" aria-label="${escapeHtml(t(label))}" title="${escapeHtml(t(label))}">${deskIcon(icon)}</button>`;
}

function deskDateInputs() {
    return ['from', 'to'].map(key => `<label class="desk-date"><span data-i18n="desk.${key}">${t('desk.' + key)}</span><input type="date" class="filter-select" name="${key}"></label>`).join('');
}

function deskTabOptions(route) {
    const filters = Object.entries(DESK_FILTERS[route] || {});
    if (!filters.length) return '';
    return `<div class="desk-tabs" role="group" data-i18n-aria="desk.filter" aria-label="${t('desk.filter')}">${filters.map(([key, label]) =>
        `<button class="btn btn-secondary btn-sm" type="button" data-desk-tab="${key}" aria-pressed="${key === 'all'}" data-i18n="${label}">${t(label)}</button>`).join('')}</div>`;
}

function initDeskPage(route) {
    const view = document.getElementById('deskPage');
    view.dataset.route = route;
    const dates = ['notifications', 'activity'].includes(route) ? deskDateInputs() : '';
    const action = route === 'notifications'
        ? deskButton('notifications.markAllRead', 'read-all') + deskButton('desk.createTestNotification', 'create-test-notification')
        : deskEntityControls(route);
    const scope = route === 'sla' ? `<p class="desk-context" data-i18n="desk.slaScope">${t('desk.slaScope')}</p>` : '';
    view.querySelector('#deskToolbar').innerHTML = deskTabOptions(route)
        + `<input class="filter-select" type="search" name="search" aria-label="${t('desk.search')}" data-i18n-aria="desk.search" data-i18n-placeholder="desk.search" placeholder="${t('desk.search')}">${dates}${action}${scope}`;
    view.addEventListener('input', () => refreshDeskPage());
    view.addEventListener('click', event => {
        const tab = event.target.closest('[data-desk-tab]');
        if (tab) {
            view.querySelectorAll('[data-desk-tab]').forEach(button => button.setAttribute('aria-pressed', String(button === tab)));
            refreshDeskPage();
        }
        const button = event.target.closest('[data-desk-action]');
        if (button) deskAction(button.dataset.deskAction, button.dataset.id);
    });
    refreshDeskPage();
}

function deskSummary(cards = []) {
    const grid = document.getElementById('deskSummary');
    grid.hidden = !cards.length;
    grid.innerHTML = cards.map(([label, value]) => `<div class="stat-card"><div class="stat-info"><h3>${t(label)}</h3><p class="stat-value">${escapeHtml(value ?? '–')}</p></div></div>`).join('');
    stagger([...grid.children]);
}

function deskTable(headers, rows) {
    return `<div class="table-container" role="region" aria-labelledby="pageTitle" tabindex="0"><table class="tickets-table desk-table">
        <thead><tr>${headers.map(header => `<th scope="col">${t(header)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(cells => `<tr>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${headers.length}" class="empty-state">${t('desk.noResults')}</td></tr>`}</tbody></table></div>`;
}

function deskTicketName(ticket) {
    return `<strong>${escapeHtml(ticket.number)}</strong>`;
}

function deskTicketBadge(ticket, sla) {
    return `<span class="sla-badge sla-${sla.state}" data-sla-ticket="${escapeHtml(ticket.id)}">${escapeHtml(sla.label)}</span>`;
}

function deskPriority(ticket) {
    return `<span class="priority-badge priority-${ticket.priority}">${escapeHtml(priorityLabel(ticket.priority))}</span>`;
}

function deskTicketRows(route, tab, query, now) {
    const mine = route === 'my-tickets';
    const actor = deskActor();
    const records = mine ? tickets.filter(ticket => actor && ticket.assignedTo === actor.id) : tickets.filter(ticket => !isCompleted(ticket));
    const filtered = records.filter(ticket => {
        if (!ticketMatches(ticket, query)) return false;
        if (tab === 'all') return true;
        if (mine) return tab === 'resolved' ? isCompleted(ticket) : ticket.status === tab;
        if (tab === 'unassigned') return deskUnassigned(ticket);
        return tab === 'open' ? ticket.status === 'open' : ticket.priority === tab;
    });
    if (mine) {
        const today = dayKey(now);
        deskSummary([['desk.active', records.filter(ticket => !isCompleted(ticket)).length],
            ['desk.doneToday', records.filter(ticket => isCompleted(ticket) && dayKey(Date.parse(resolvedAtOf(ticket))) === today).length],
            ['desk.breaches', records.filter(ticket => slaFor(ticket, now).state === 'breach').length],
            ['stats.avgResolution', formatDuration(avgResolutionMs(records))]]);
    } else deskSummary();
    const headers = ['detail.ticketId', 'table.subject', 'table.requester', 'table.priority', 'table.createdAt', 'table.sla', 'table.actions'];
    if (mine) headers.splice(4, 0, 'table.status');
    return deskTable(headers, filtered.map(ticket => {
        const actions = deskIconButton('desk.openTicket', 'ticket', ticket.id, 'ticket-detail') + (mine ? '' :
            deskIconButton('desk.claim', 'claim', ticket.id, 'my-tickets') + deskIconButton('desk.assign', 'assign', ticket.id, 'users')
            + deskIconButton('desk.changePriority', 'priority', ticket.id, 'ticket-priority'));
        const cells = [deskTicketName(ticket), escapeHtml(ticket.subject), escapeHtml(ticket.requester), deskPriority(ticket)];
        if (mine) cells.push(`<span class="status-badge status-${ticket.status}">${statusLabel(ticket.status)}</span>`);
        return [...cells, formatDate(ticket.createdAt), deskTicketBadge(ticket, slaFor(ticket, now)), `<div class="desk-actions">${actions}</div>`];
    }));
}

function describeDeskNotification(item) {
    const title = t(notificationTitleKey(item.type)) || item.title || '';
    if (item.type === 'test') return { title, message: t('notifications.testMessage') };
    const value = item.type === 'status' ? statusLabel(item.value)
        : ['slaWarning', 'slaBreach'].includes(item.type) ? t('detail.' + item.value)
            : item.type === 'assignment' && !item.value ? t('filters.unassigned') : item.value;
    return { title, message: item.message !== undefined ? legacyNotificationMessage(item) : [item.number, value].filter(Boolean).join(' — ') };
}

function deskNotifications(view, tab, query) {
    const from = view.querySelector('[name="from"]').value;
    const to = view.querySelector('[name="to"]').value;
    deskSummary();
    const rows = notifications.filter(item => {
        const day = dayKey(Date.parse(item.createdAt));
        if ((from && day < from) || (to && day > to)) return false;
        const { title, message } = describeDeskNotification(item);
        if (!searchText(title + ' ' + message).includes(query)) return false;
        if (tab === 'unread') return !item.read;
        if (tab === 'sla') return ['sla', 'slaWarning', 'slaBreach'].includes(item.type);
        if (tab === 'ticket') return ['new', 'status', 'completed'].includes(item.type);
        return tab === 'all' || item.type === tab;
    });
    return deskTable(['desk.message', 'table.createdAt', 'table.actions'], rows.map(item => {
        const { title, message } = describeDeskNotification(item);
        const time = `<time datetime="${escapeHtml(item.createdAt)}">${formatDate(item.createdAt)}</time>`;
        const actions = (!item.read ? deskButton('desk.markRead', 'read', item.id) : '')
            + (tickets.some(ticket => ticket.id === item.ticketId) ? deskButton('desk.openTicket', 'notification-ticket', item.id) : '')
            + deskButton('actions.delete', 'delete-notification', item.id);
        return [`<div class="desk-notice${item.read ? '' : ' desk-unread'}">
            <span class="notification-icon notification-${escapeHtml(item.type)}" aria-hidden="true"></span>
            <div class="desk-notice-copy"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(message)}</small><span class="desk-notice-mobile-time">${time}</span></div>
        </div>`, time, `<div class="desk-actions">${actions}</div>`];
    }));
}

function deskSlaRemaining(stage) {
    if (!stage?.pending) return '–';
    const value = `${stage.remaining < 0 ? t('js.slaOverdue') + ' ' : ''}${formatDuration(Math.abs(stage.remaining))}`;
    const meter = stage.state === 'ok' ? '' : `<progress class="sla-progress ${stage.state}" max="${Math.max(1, stage.limit)}" value="${Math.min(stage.limit, stage.elapsed)}" aria-label="${escapeHtml(value)}"></progress>`;
    return `<span class="desk-sla-time">${escapeHtml(value)}${meter}</span>`;
}

function deskSla(tab, query, now) {
    const records = tickets.map(ticket => ({ ticket, sla: slaFor(ticket, now) }));
    const active = records.filter(({ ticket }) => !isCompleted(ticket));
    const count = predicate => records.filter(predicate).length;
    const response = records.filter(({ ticket, sla }) => ticket.firstResponseAt && sla.firstResponse);
    const average = response.length ? response.reduce((sum, item) => sum + item.sla.firstResponse.elapsed, 0) / response.length : null;
    const compliance = slaCompliance(tickets);
    deskSummary([['desk.active', active.length], ['desk.responsePending', active.filter(({ sla }) => sla.firstResponse?.pending).length],
        ['desk.warnings', active.filter(({ sla }) => sla.state === 'warning').length], ['desk.breaches', count(({ sla }) => sla.state === 'breach')],
        ['desk.completedCompliance', compliance === null ? '–' : new Intl.NumberFormat(currentLang, { style: 'percent' }).format(compliance / 100)], ['desk.avgResponse', formatDuration(average)]]);
    const rows = records.filter(({ ticket, sla }) => ticketMatches(ticket, query) && (tab === 'all' || (tab === 'active' ? !isCompleted(ticket) : sla.state === tab)));
    return deskTable(['detail.ticketId', 'table.subject', 'table.assignedTo', 'table.priority', 'detail.responseSla', 'desk.responseLeft', 'detail.resolutionSla', 'desk.resolutionLeft', 'table.sla'],
        rows.map(({ ticket, sla }) => [deskButton(ticket.number, 'ticket', ticket.id), escapeHtml(ticket.subject), escapeHtml(assigneeName(ticket)), deskPriority(ticket),
            formatDuration(sla.firstResponse?.limit ?? null), deskSlaRemaining(sla.firstResponse), formatDuration(sla.resolution.limit), deskSlaRemaining(sla.resolution), deskTicketBadge(ticket, sla)]));
}

function refreshDeskPage(now = Date.now()) {
    const view = document.getElementById('deskPage');
    if (!view?.dataset.route) return;
    const active = document.activeElement;
    const viewAction = active?.dataset.deskAction;
    const route = view.dataset.route;
    const tab = view.querySelector('[data-desk-tab][aria-pressed="true"]')?.dataset.deskTab || 'all';
    const query = searchText(view.querySelector('[name="search"]').value.trim());
    let content = '';
    if (route === 'inbox' || route === 'my-tickets') content = deskTicketRows(route, tab, query, now);
    if (route === 'notifications') content = deskNotifications(view, tab, query);
    if (route === 'sla') content = deskSla(tab, query, now);
    if (DESK_FORMS[route] || route === 'users') content = deskEntityTable(route, view, query);
    if (route === 'catalog') content = deskCatalog(query);
    if (route === 'activity') content = deskAuditTable(view, query);
    view.querySelector('#deskContent').innerHTML = content;
    if (route === 'catalog') stagger(view.querySelectorAll('.desk-catalog-card'));
    if (viewAction && !active.isConnected && !activeModal) {
        const control = [...view.querySelectorAll('[data-desk-action]')].find(button => button.dataset.deskAction === viewAction && button.dataset.id === active.dataset.id);
        (control || view.querySelector('[name="search"]')).focus({ preventScroll: true });
    }
}

function deskAction(action, id) {
    if (action === 'ticket') return openTicketDetail(id);
    if (action === 'claim') {
        const actor = deskActor();
        return actor && canAssign(actor) ? updateTicket(id, { assignedTo: actor.id }, () => {}) : showToast(t('desk.actorUnavailable'), 'error');
    }
    if (action === 'assign' || action === 'priority') return deskQuickTicket(action, id);
    if (action === 'create-test-notification') return updateData(() => {
        const sample = { id: uid(), type: 'test', ticketId: null, value: '', number: '', read: false, createdAt: new Date().toISOString() };
        saveNotifications([sample, ...notifications.filter(item => item.type !== 'test')]);
        showToast(t('desk.testNotificationCreated'), 'success');
    });
    if (action === 'delete-notification') return showConfirmModal({ title: t('actions.delete'), message: t('desk.deleteNotification'),
        onConfirm: () => updateData(() => saveNotifications(notifications.filter(item => item.id !== id))) });
    if (action === 'read-all' || action === 'read' || action === 'notification-ticket') {
        return updateData(() => {
            const item = notifications.find(record => record.id === id);
            saveNotifications(notifications.map(record => action === 'read-all' || record.id === id ? { ...record, read: true } : record));
            if (action === 'notification-ticket' && item?.ticketId) navigateTo('tickets', item.ticketId);
        });
    }
    if (action === 'audit-open') return openDeskAuditRecord(id);
    deskEntityAction(action, id);
}

function deskDialog(title, html, focusId, drawer = false) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay' + (drawer ? ' drawer-overlay' : '');
    overlay.id = 'deskDialog';
    overlay.innerHTML = `<div class="modal ${drawer ? 'ticket-drawer' : 'detail-modal'}"><div class="modal-header">
        <h3 id="deskDialogTitle">${escapeHtml(title)}</h3><button type="button" id="deskDialogClose" class="modal-close" aria-label="${escapeHtml(t('actions.close'))}">×</button>
        </div>${html}</div>`;
    const close = mountDialog(overlay, 'deskDialogTitle', focusId || 'deskDialogClose');
    overlay.querySelector('#deskDialogClose').addEventListener('click', close);
    return { overlay, close };
}

function deskQuickTicket(action, id) {
    const ticket = tickets.find(record => record.id === id);
    if (!ticket) return;
    const title = t(action === 'assign' ? 'desk.assign' : 'desk.changePriority');
    const { overlay, close } = deskDialog(`${title} · ${ticket.number}`, `<form id="deskForm"><div class="modal-body">
        <label for="deskTicketChoice">${title}</label><select id="deskTicketChoice" class="form-select"></select></div>
        <div class="modal-footer"><button type="submit" class="btn btn-primary">${t('actions.save')}</button></div></form>`, 'deskTicketChoice');
    const select = overlay.querySelector('select');
    if (action === 'assign') populateAssignees(select, ticket);
    else select.replaceChildren(...Object.keys(PRIORITIES).map(key => new Option(priorityLabel(key), key, false, key === ticket.priority)));
    overlay.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        updateTicket(id, action === 'assign' ? { assignedTo: select.value || null } : { priority: select.value }, close);
    });
}

/* Enterprise records and their shared forms */
const DESK_DATA_KEY = 'helpdesk_service_desk';
const ASSET_TYPES = ['desktop', 'laptop', 'monitor', 'printer', 'network', 'phone', 'peripheral', 'license'];
const ASSET_STATES = ['in_use', 'available', 'maintenance', 'retired'];
const deskOptions = (keys, prefix) => Object.fromEntries(keys.map(key => [key, prefix + key]));
const INCIDENT_STATES = deskOptions(['open', 'investigating', 'identified', 'monitoring', 'resolved', 'closed'], 'inc.');
const REQUEST_STATES = deskOptions(['requested', 'pending_approval', 'approved', 'in_progress', 'completed', 'rejected'], 'req.');
const REQUEST_TYPES = deskOptions(['software', 'account', 'password', 'vpn', 'erp', 'email', 'hardware', 'license'], 'requestType.');
const DESK_PRIORITY = deskOptions(['low', 'medium', 'high', 'critical'], 'priority.');
const DESK_SEVERITY = deskOptions(['low', 'medium', 'high'], 'priority.');
const REQUEST_FLOW = {
    requested: [['pending_approval', 'req.submit']], pending_approval: [['approved', 'req.approve'], ['rejected', 'req.reject']],
    approved: [['in_progress', 'req.start']], in_progress: [['completed', 'req.complete']]
};
const SERVICE_CATALOG = {
    password: ['password', 'access'], vpn: ['vpn', 'network'], software: ['software', 'software'], laptop: ['hardware', 'hardware'],
    email: ['email', 'access'], network: [null, 'network', 'high'], erp: ['erp', 'software'], license: ['license', 'software'],
    printer: [null, 'hardware'], onboarding: ['account', 'access']
};
const DESK_FORMS = {
    assets: {
        prefix: 'AST', create: 'desk.newAsset', fields: [
            ['name', 'desk.name', 'text', true], ['type', 'desk.type', deskOptions(ASSET_TYPES, 'asset.'), true],
            ['brand', 'desk.brand'], ['model', 'desk.model'], ['serial', 'desk.serial'], ['os', 'desk.os'],
            ['userId', 'desk.assetUser', '@users'], ['department', 'table.department'], ['location', 'desk.location'],
            ['purchaseDate', 'desk.purchase', 'date'], ['warrantyDate', 'desk.warranty', 'date'],
            ['status', 'table.status', deskOptions(ASSET_STATES, 'asset.'), true], ['description', 'form.description', 'textarea']
        ]
    },
    teams: { prefix: 'TEAM', create: 'desk.newTeam', fields: [
        ['name', 'desk.name', 'text', true], ['description', 'form.description', 'textarea'],
        ['leadId', 'desk.leader', '@staff'], ['members', 'desk.members', '@staff[]']
    ] },
    incidents: { prefix: 'INC', create: 'desk.newIncident', fields: [
        ['title', 'table.subject', 'text', true], ['service', 'desk.affectedService', 'text', true], ['description', 'form.description', 'textarea', true],
        ['impact', 'desk.impact', DESK_SEVERITY, true], ['urgency', 'desk.urgency', DESK_SEVERITY, true], ['priority', 'table.priority', DESK_PRIORITY, true],
        ['status', 'table.status', INCIDENT_STATES, true], ['staffId', 'table.assignedTo', '@staff'], ['startedAt', 'desk.startTime', 'datetime-local', true],
        ['resolvedAt', 'desk.resolveTime', 'datetime-local'], ['cause', 'desk.rootCause', 'textarea'], ['resolution', 'detail.resolution', 'textarea'],
        ['ticketIds', 'desk.relatedTickets', '@tickets[]']
    ] },
    requests: { prefix: 'REQ', create: 'desk.newRequest', fields: [
        ['title', 'table.subject', 'text', true], ['type', 'desk.requestType', REQUEST_TYPES, true], ['requester', 'table.requester', 'text', true],
        ['requesterId', 'desk.directoryUser', '@users'], ['department', 'table.department'], ['description', 'form.description', 'textarea', true],
        ['priority', 'table.priority', DESK_PRIORITY, true], ['staffId', 'table.assignedTo', '@staff'],
        ['status', 'desk.approval', REQUEST_STATES], ['completedAt', 'desk.completedAt', 'datetime-local']
    ] }
};
let deskData = emptyDeskData();

function emptyDeskData() { return { version: 2, actorId: '', assets: [], teams: [], incidents: [], requests: [], audit: [] }; }

function deskHistoryItem(label, detail = '', at = new Date().toISOString()) { return { label, detail, at }; }

function demoSampleId(collection, index) { return `deskflow-demo-sample-${collection}-${index + 1}`; }

function deskSeed(list, ticketList = [], { now = Date.now(), timezone = settings.timezone, additive = false } = {}) {
    const data = emptyDeskData();
    const at = (days = 0, hours = 0) => new Date(now - days * DAY_MS - hours * HOUR_MS).toISOString();
    const staff = list.filter(canAssign);
    const actor = deskActor(list, '');
    data.actorId = actor?.id || '';
    const user = actor || staff[0];
    function make(route, values, index) {
        const createdAt = values.createdAt || at();
        return normalizeDeskRecord(route, {
            id: additive ? demoSampleId(route, index) : uid(), code: `${DESK_FORMS[route].prefix}-${additive ? 'S' : 'D'}${index + 1}`,
            createdAt, updatedAt: createdAt, demo: true, history: [deskHistoryItem('desk.created', '', createdAt)], ...values
        });
    }
    data.assets = [
        { name: 'Demo Laptop', type: 'laptop', status: user ? 'in_use' : 'available', userId: user?.id || '', brand: 'Dell', model: 'Latitude 5440', os: 'Windows 11', location: 'Merkez Ofis' },
        { name: 'Demo Office Printer', type: 'printer', status: 'available', brand: 'HP', model: 'LaserJet Pro M404', location: 'Merkez Ofis · Kat 2' },
        { name: 'Demo Network Switch', type: 'network', status: 'maintenance', brand: 'Cisco', model: 'Catalyst 1000', location: 'Merkez Ofis · Ağ Odası' }
    ].map((asset, index) => make('assets', { ...asset, serial: `DEMO-${additive ? 'S' : 'D'}-${String(index + 1).padStart(4, '0')}`,
        department: 'BT', purchaseDate: dayKey(now - (120 + index * 28) * DAY_MS, timezone),
        warrantyDate: dayKey(now + (245 - index * 28) * DAY_MS, timezone), createdAt: at(17 - index), updatedAt: at(index + 1) }, index));
    data.teams = ['L1 Help Desk', 'L2 Technical Support', 'Network Support', 'Software & ERP Support', 'Hardware Support'].map((name, index) => {
        const lead = staff[index % staff.length];
        const member = staff[(index + 1) % staff.length];
        const description = ['İlk temas, sınıflandırma ve temel çözüm.', 'İstemci sistemleri ve eskalasyonlar.', 'VPN, kablosuz ağ ve erişim noktaları.', 'İş uygulamaları ve ERP erişimi.', 'Cihaz bakımı ve yedek donanım.'][index];
        return make('teams', { name, description, leadId: lead?.id || '', members: [...new Set([lead?.id, member?.id].filter(Boolean))], createdAt: at(27 - index) }, index);
    });
    data.incidents = [['vpn', 'VPN', 'investigating', 2, 'MFA onayından sonra gelen bağlantılar reddediliyor. Ağ geçidi günlükleri inceleniyor.'],
        ['net', 'Corporate Network', 'open', 7, '5 GHz bağlantısı iki katta aralıklı olarak kopuyor.'],
        ['email', 'Email', 'identified', 1, 'Masaüstü istemcilerinde Gönderilmiş Öğeler klasörü eşitlenmiyor.'],
        ['erp', 'ERP', 'monitoring', 4, 'Satın alma ekranı için rol eşlemesi düzeltildi. Erişim izleniyor.'],
        ['printer', 'Print Service', 'resolved', 3, 'Kat 2 yazıcısının kağıt beslemesi onarıldı.'],
        ['app', 'Internal App', 'closed', 5, 'Tarayıcı profil hatası giderildi. Kullanıcı doğrulaması alındı.']].map(([key, service, status, ticketIndex, description], index) => {
        const ticket = ticketList[ticketIndex];
        const startedAt = ticket?.createdAt || at(index + 1, 2);
        const resolvedAt = ['resolved', 'closed'].includes(status) ? (ticket?.resolvedAt || at(index, 3)) : '';
        return make('incidents', { title: t('inc.' + key), description, example: key, service, status, startedAt, resolvedAt,
            createdAt: startedAt, updatedAt: resolvedAt || startedAt, impact: index < 2 ? 'high' : 'medium', urgency: index === 0 ? 'high' : 'medium', priority: index < 2 ? 'high' : 'medium',
            staffId: staff[index % staff.length]?.id || '', ticketIds: ticket ? [ticket.id] : [],
            cause: index === 4 ? 'Aşınmış besleme silindiri' : index === 5 ? 'Bozuk tarayıcı profili' : '',
            resolution: index === 4 ? 'Besleme silindiri değiştirildi' : index === 5 ? 'Profil yeniden oluşturuldu' : '' }, index);
    });
    data.requests = [
        ['VPN erişimi · Saha operasyonları', 'vpn', 'pending_approval', 'Uzaktan çalışma için VPN istemcisi ve cihaz profilinin kurulması isteniyor.', 1],
        ['Proje ekibi için yazılım lisansı', 'license', 'in_progress', 'Yeni raporlama lisansı ayrıldı. Cihaz ataması bekleniyor.', 5],
        ['Yeni çalışan için e-posta hesabı', 'email', 'completed', 'Paylaşılan ekip posta kutusu ve erişim listesi oluşturuldu.', 11]
    ].map(([title, type, status, description, days], index) => {
        const requester = list[(index + 2) % list.length];
        const createdAt = at(days, 4);
        const updatedAt = at(days);
        const steps = ['requested', 'pending_approval', 'approved', 'in_progress', 'completed'];
        const history = steps.slice(0, steps.indexOf(status) + 1).map((step, position) => deskHistoryItem(REQUEST_STATES[step], '', at(days, 4 - position)));
        return make('requests', { title, type, status, description, createdAt, updatedAt, history,
            requester: requester?.name || 'Deniz Acar', requesterId: requester?.id || '', department: requester?.department || 'Operasyon',
            priority: 'medium', staffId: staff[index % staff.length]?.id || '', completedAt: status === 'completed' ? updatedAt : '' }, index);
    });
    return data;
}

function deskArray(value, field) {
    requireData(Array.isArray(value), field);
    const ids = value.map(id => stringValue(id, field, true));
    requireData(new Set(ids).size === ids.length, field);
    return ids;
}

function deskIsoDay(value, field) {
    if (!value) return '';
    requireData(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value), field);
    dateValue(value + 'T00:00:00Z', field);
    return value;
}

function normalizeDeskRecord(route, source) {
    record(source, route);
    const result = {
        id: stringValue(source.id, route + ' id', true), code: stringValue(source.code, route + ' code', true),
        createdAt: dateValue(source.createdAt, 'creation date'), updatedAt: dateValue(source.updatedAt, 'update date'),
        demo: source.demo === true
    };
    requireData(result.updatedAt >= result.createdAt, 'update date');
    const history = source.history ?? [];
    requireData(Array.isArray(history), 'record history');
    result.history = history.map(item => {
        record(item, 'history entry');
        return { label: stringValue(item.label, 'history label', true), detail: stringValue(item.detail ?? '', 'history detail'), at: dateValue(item.at, 'history date') };
    });
    for (const [key, label, type = 'text', required] of DESK_FORMS[route].fields) {
        const raw = source[key];
        if (typeof type === 'object') result[key] = enumValue(raw, Object.keys(type), key);
        else if (type.endsWith('[]')) result[key] = deskArray(raw ?? [], key);
        else if (type === 'date') result[key] = deskIsoDay(raw, key);
        else if (type === 'datetime-local') result[key] = raw ? dateValue(raw, key) : (requireData(!required, key), '');
        else result[key] = stringValue(raw ?? '', key, required);
    }
    if (route === 'assets' && result.warrantyDate && result.purchaseDate) requireData(result.warrantyDate >= result.purchaseDate, 'warranty date');
    if (route === 'teams' && result.leadId && !result.members.includes(result.leadId)) result.members.push(result.leadId);
    if (route === 'incidents') {
        requireData(!result.resolvedAt || result.resolvedAt >= result.startedAt, 'incident resolution time');
        requireData(['resolved', 'closed'].includes(result.status) === Boolean(result.resolvedAt), 'incident resolution state');
        if (source.example && result.demo) result.example = enumValue(source.example, ['vpn', 'net', 'email', 'erp', 'printer', 'app'], 'demo incident');
    }
    if (route === 'requests') {
        requireData((result.status === 'completed') === Boolean(result.completedAt) && (!result.completedAt || result.completedAt >= result.createdAt), 'request completion');
        if (source.catalogId) result.catalogId = enumValue(source.catalogId, Object.keys(SERVICE_CATALOG), 'catalog item');
    }
    return result;
}

function normalizeDeskData(source) {
    const next = emptyDeskData();
    if (source == null) return next;
    record(source, 'service desk records');
    requireData(source.version === 2, 'service desk schema version');
    next.actorId = stringValue(source.actorId ?? '', 'demo actor id');
    for (const route of Object.keys(DESK_FORMS)) {
        const list = Object.hasOwn(source, route) ? source[route] : [];
        requireData(Array.isArray(list), route);
        next[route] = list.map(item => normalizeDeskRecord(route, item));
        for (const key of ['id', 'code']) requireData(new Set(next[route].map(item => item[key])).size === list.length, 'duplicate ' + route + ' ' + key);
    }
    next.audit = normalizeDeskAudit(source.audit ?? []);
    return next;
}

function reconcileDeskRelations(data, ticketList, userList) {
    const userIds = new Set(userList.map(user => user.id));
    const ticketIds = new Set(ticketList.map(ticket => ticket.id));
    const assetIds = new Set(data.assets.map(asset => asset.id));
    const teamList = data.teams.map(team => ({ ...team, leadId: userIds.has(team.leadId) ? team.leadId : '', members: team.members.filter(id => userIds.has(id)) }));
    const teamsById = new Map(teamList.map(team => [team.id, team]));
    const assets = data.assets.map(asset => userIds.has(asset.userId) || !asset.userId ? asset : { ...asset, userId: '' });
    const nextTickets = ticketList.map(ticket => {
        const team = teamsById.get(ticket.teamId);
        const teamId = team && (!ticket.assignedTo || team.members.includes(ticket.assignedTo)) ? team.id : null;
        const assetId = assetIds.has(ticket.assetId) ? ticket.assetId : null;
        const requesterId = userIds.has(ticket.requesterId) ? ticket.requesterId : null;
        return teamId === ticket.teamId && assetId === ticket.assetId && requesterId === ticket.requesterId ? ticket : { ...ticket, teamId, assetId, requesterId };
    });
    const incidents = data.incidents.map(item => ({ ...item, staffId: userIds.has(item.staffId) ? item.staffId : '', ticketIds: item.ticketIds.filter(id => ticketIds.has(id)) }));
    const requests = data.requests.map(item => ({ ...item, staffId: userIds.has(item.staffId) ? item.staffId : '', requesterId: userIds.has(item.requesterId) ? item.requesterId : '' }));
    return { data: { ...data, actorId: deskActor(userList, data.actorId)?.id || '', teams: teamList, assets, incidents, requests }, tickets: nextTickets };
}

function deskReference(source) {
    if (source === 'users') return users;
    if (source === 'staff') return users.filter(canAssign);
    if (source === 'tickets') return tickets;
    return deskData[source] || [];
}

function deskRecordLabel(item) { return (item.example && t('inc.' + item.example)) || item.name || item.title || item.subject || item.code || item.id; }

function deskSelectOptions(options, selected = '', includeEmpty = true, emptyLabel = 'desk.choose') {
    return (includeEmpty ? `<option value="">${t(emptyLabel)}</option>` : '') + options.map(([value, label]) =>
        `<option value="${escapeHtml(value)}"${(Array.isArray(selected) ? selected.includes(value) : selected === value) ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('');
}

function deskField([key, label, type = 'text', required], value) {
    const attrs = `id="desk-field-${key}" name="${key}"${required ? ' required' : ''}`;
    const enumField = typeof type === 'object';
    let control;
    if (enumField || type.startsWith('@')) {
        const multiple = !enumField && type.endsWith('[]');
        const options = enumField ? Object.entries(type).map(([key, label]) => [key, t(label)])
            : deskReference(type.slice(1).replace('[]', '')).map(item => [item.id, deskRecordLabel(item)]);
        if (!enumField && type.startsWith('@staff')) {
            for (const id of (Array.isArray(value) ? value : [value])) {
                const staff = users.find(user => user.id === id);
                if (staff && !options.some(([optionId]) => optionId === id)) options.push([id, staff.name]);
            }
        }
        control = `<select class="form-select" ${attrs}${multiple ? ' multiple size="5"' : ''}>${deskSelectOptions(options, value, !multiple)}</select>`;
    } else if (type === 'textarea') control = `<textarea ${attrs} rows="3" maxlength="4000">${escapeHtml(value)}</textarea>`;
    else control = `<input ${attrs} type="${type}" value="${escapeHtml(type === 'datetime-local' ? deskLocalDateTime(value) : value)}"${type === 'text' ? ' maxlength="180"' : ''}>`;
    return `<div class="form-group${type === 'textarea' ? ' desk-wide' : ''}"><label for="desk-field-${key}">${t(label)}</label>${control}</div>`;
}

function deskEntityControls(route) {
    if (route === 'activity') return deskFilterSelect('kind', Object.fromEntries(DESK_AUDIT_KINDS.map(kind => [kind, 'audit.' + kind])), 'audit.anyEvent')
        + `<p class="desk-context" data-i18n="audit.demo">${t('audit.demo')}</p>`;
    if (route === 'users') return deskFilterSelect('status', { active: 'staff.active', inactive: 'staff.inactive' }, 'desk.anyStatus') + deskButton('js.addUserTitle', 'add-user', '', true);
    if (route === 'assets') return deskFilterSelect('type', deskOptions(ASSET_TYPES, 'asset.'), 'desk.anyType')
        + deskFilterSelect('status', deskOptions(ASSET_STATES, 'asset.'), 'desk.anyStatus') + deskButton('desk.export', 'export-assets') + deskButton('desk.newAsset', 'add-entity', '', true);
    if (route === 'incidents') return deskFilterSelect('status', INCIDENT_STATES, 'desk.anyStatus') + deskButton('desk.newIncident', 'add-entity', '', true)
        + `<p class="desk-context" data-i18n="desk.demoIncidents">${t('desk.demoIncidents')}</p>`;
    if (route === 'requests') return deskFilterSelect('type', REQUEST_TYPES, 'desk.anyType') + deskFilterSelect('status', REQUEST_STATES, 'desk.anyStatus')
        + deskButton('desk.newRequest', 'add-entity', '', true) + `<p class="desk-context" data-i18n="desk.demoApproval">${t('desk.demoApproval')}</p>`;
    return DESK_FORMS[route] ? deskButton(DESK_FORMS[route].create, 'add-entity', '', true) : '';
}

function deskFilterSelect(key, options, label) {
    return `<select class="filter-select" name="${key}" aria-label="${t(label)}" data-i18n-aria="${label}">
        <option value="" data-i18n="${label}">${t(label)}</option>${Object.entries(options).map(([key, name]) => `<option value="${key}" data-i18n="${name}">${t(name)}</option>`).join('')}</select>`;
}

function deskEntityRows(route, view, query) {
    const type = view.querySelector('[name="type"]')?.value;
    const status = view.querySelector('[name="status"]')?.value;
    return deskReference(route).filter(item => (!type || type === item.type) && (!status || status === item.status)
        && searchText([item.id, item.code, deskRecordLabel(item), item.email, item.description, item.department, item.serial, item.model, item.position, item.service, item.requester,
            deskPersonName(item.userId || item.leadId || item.staffId)].join(' ')).includes(query));
}

function deskPersonName(id) { return users.find(user => user.id === id)?.name || '–'; }

function deskEntityTable(route, view, query) {
    const rows = deskEntityRows(route, view, query);
    const actions = item => `<div class="desk-actions">${deskButton('actions.view', 'view-entity', item.id)}${deskButton('actions.edit', 'edit-entity', item.id)}${deskButton('actions.delete', 'delete-entity', item.id)}</div>`;
    deskSummary();
    if (route === 'users') return deskTable(['desk.name', 'table.email', 'table.department', 'desk.position', 'table.role', 'table.status', 'desk.relatedAssets', 'desk.openRelated', 'table.actions'],
        rows.map(user => [escapeHtml(user.name), escapeHtml(user.email), escapeHtml(user.department), escapeHtml(user.position || '–'), t('staff.' + user.role), t('staff.' + user.status),
            deskData.assets.filter(asset => asset.userId === user.id).length, deskUserTickets(user.id).filter(ticket => !isCompleted(ticket)).length, actions(user)]));
    if (route === 'assets') return deskTable(['desk.id', 'desk.name', 'desk.type', 'desk.assetUser', 'table.status', 'table.actions'],
        rows.map(asset => [escapeHtml(asset.code), escapeHtml(asset.name), t('asset.' + asset.type), escapeHtml(deskPersonName(asset.userId)), deskState(t('asset.' + asset.status), asset.status), actions(asset)]));
    if (route === 'incidents') return deskTable(['desk.id', 'table.subject', 'desk.affectedService', 'table.priority', 'table.status', 'table.assignedTo', 'desk.startTime', 'table.actions'],
        rows.map(item => [escapeHtml(item.code), `${escapeHtml(deskRecordLabel(item))}${item.demo ? ` <small class="desk-demo">${t('desk.demo')}</small>` : ''}`, escapeHtml(item.service),
            deskPriority(item), deskState(t(INCIDENT_STATES[item.status]), item.status), escapeHtml(deskPersonName(item.staffId)), formatDate(item.startedAt), actions(item)]));
    if (route === 'requests') return deskTable(['desk.id', 'table.subject', 'desk.requestType', 'table.requester', 'table.priority', 'desk.approval', 'table.assignedTo', 'table.createdAt', 'table.actions'],
        rows.map(item => [escapeHtml(item.code), escapeHtml(item.title), t(REQUEST_TYPES[item.type]), escapeHtml(item.requester), deskPriority(item),
            deskState(t(REQUEST_STATES[item.status]), item.status), escapeHtml(deskPersonName(item.staffId)), formatDate(item.createdAt), actions(item)]));
    return deskTable(['desk.name', 'desk.leader', 'desk.members', 'desk.active', 'desk.completed', 'stats.slaCompliance', 'desk.workload', 'table.actions'], rows.map(team => {
        const related = tickets.filter(ticket => ticket.teamId === team.id);
        const completed = related.filter(isCompleted).length;
        const active = related.length - completed;
        const compliance = slaCompliance(related);
        return [escapeHtml(team.name), escapeHtml(deskPersonName(team.leadId)), team.members.length, active, completed,
            compliance === null ? '–' : `${compliance}%`, team.members.length ? (active / team.members.length).toFixed(1) : '–', actions(team)];
    }));
}

function deskState(label, state) { return `<span class="status-badge desk-state" data-state="${escapeHtml(state)}">${escapeHtml(label)}</span>`; }

function deskEntityAction(action, id) {
    const route = document.getElementById('deskPage')?.dataset.route;
    if (action === 'add-user') return openUserModal();
    if (action === 'add-entity') return openDeskEditor(route);
    if (action === 'view-entity') return openDeskDetail(route, id);
    if (action === 'edit-entity') return route === 'users' ? editUser(id) : openDeskEditor(route, id);
    if (action === 'delete-entity') return route === 'users' ? deleteUser(id) : deleteDeskEntity(route, id);
    if (action === 'export-assets') exportDeskAssets();
    if (action === 'catalog-request') openCatalogueRequest(id);
}

function openDeskEditor(route, id = null, supplied = {}) {
    const definition = DESK_FORMS[route];
    if (!definition) return;
    const previous = id && deskData[route].find(item => item.id === id);
    if (id && !previous) return;
    const first = definition.fields[0][0];
    const fields = definition.fields.filter(([key]) => route !== 'requests' || !['status', 'completedAt'].includes(key));
    if (route === 'assets') fields.push(['maintenanceNote', 'desk.maintenanceNote', 'textarea']);
    const defaults = route === 'incidents' ? { startedAt: new Date().toISOString(), status: 'open', priority: 'medium', impact: 'medium', urgency: 'medium' } : { priority: 'medium' };
    const initial = previous || { ...defaults, ...supplied };
    const note = route === 'requests' ? 'desk.demoApproval' : route === 'incidents' ? 'desk.localTime' : '';
    const html = `<form id="deskForm"><div class="modal-body desk-form-grid">${fields.map(field => deskField(field, initial[field[0]] ?? '')).join('')}
        ${note ? `<p class="desk-context desk-wide">${t(note)}</p>` : ''}</div>
        <div class="modal-footer"><button type="submit" class="btn btn-primary">${t('actions.save')}</button></div></form>`;
    const { overlay, close } = deskDialog(t(id ? 'actions.edit' : definition.create), html, 'desk-field-' + first, true);
    const form = overlay.querySelector('form');
    if (route === 'requests') form.elements.requesterId.addEventListener('change', () => {
        const person = users.find(item => item.id === form.elements.requesterId.value);
        if (person) {
            form.elements.requester.value = person.name;
            form.elements.department.value = person.department;
        }
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(form));
        for (const select of form.querySelectorAll('select[multiple]')) values[select.name] = [...select.selectedOptions].map(option => option.value);
        for (const input of form.querySelectorAll('input[type="datetime-local"]')) values[input.name] = input.value ? new Date(input.value).toISOString() : '';
        if (!previous && supplied.catalogId) values.catalogId = supplied.catalogId;
        updateData(() => saveDeskEntity(route, id, values, close));
    });
}

function saveDeskEntity(route, id, values, close) {
    const current = id && deskData[route].find(item => item.id === id);
    if (id && !current) return;
    const now = new Date(Math.max(Date.now(), current ? Date.parse(current.updatedAt) : 0)).toISOString();
    const recordId = current?.id || uid();
    if (route === 'incidents') {
        values.resolvedAt = ['resolved', 'closed'].includes(values.status) ? values.resolvedAt || now : '';
        if (current?.example && values.title !== current.title) values.example = '';
    }
    if (route === 'requests') {
        values.status = current?.status || 'requested';
        values.completedAt = current?.completedAt || '';
    }
    const labels = route === 'incidents' ? INCIDENT_STATES : route === 'requests' ? REQUEST_STATES : null;
    const label = labels && current?.status !== values.status ? labels[values.status] : current ? 'desk.edited' : 'desk.created';
    const entry = deskHistoryItem(label, values.maintenanceNote?.trim() || '', now);
    let next;
    try {
        next = normalizeDeskRecord(route, { ...current, ...values, id: recordId, code: current?.code || `${DESK_FORMS[route].prefix}-${recordId.slice(-12).toUpperCase()}`,
            createdAt: current?.createdAt || now, updatedAt: now, history: [...(current?.history || []), entry] });
    } catch {
        showToast(t('desk.invalid'), 'error');
        return;
    }
    const kind = { assets: current ? 'assetEdit' : 'assetCreate', teams: 'teamSave', incidents: current ? 'incidentEdit' : 'incidentCreate', requests: current ? 'requestUpdate' : 'requestCreate' }[route];
    const audit = [deskAuditEvent(kind, route, next, labels?.[next.status] || '')];
    if (route === 'assets' && (current?.userId || '') !== next.userId) audit.push(deskAuditEvent('assetAssignment', route, next));
    persistDeskRelations(withDeskAudit({ ...deskData, [route]: current ? deskData[route].map(item => item.id === id ? next : item) : [next, ...deskData[route]] }, audit));
    close();
    showToast(t('desk.saved'), 'success');
}

function persistDeskRelations(data, ticketList = tickets, userList = users) {
    const normalized = reconcileDeskRelations(data, ticketList, userList);
    persistData({ [DESK_DATA_KEY]: normalized.data, [STORAGE_KEY]: normalized.tickets, [USERS_KEY]: userList });
    deskData = normalized.data;
    tickets = normalized.tickets;
    users = userList;
    refreshDataViews();
}

function deleteDeskEntity(route, id) {
    const item = deskData[route]?.find(item => item.id === id);
    if (!item) return;
    showConfirmModal({ title: t('actions.delete'), message: t('desk.deleteRecord'), info: deskRecordLabel(item),
        onConfirm: () => updateData(() => {
            const current = deskData[route].find(item => item.id === id);
            if (!current) return;
            persistDeskRelations(withDeskAudit({ ...deskData, [route]: deskData[route].filter(item => item.id !== id) },
                [deskAuditEvent('recordDelete', route, current)]));
        }) });
}

function deskLinkList(items, route) {
    return `<ul class="desk-related">${items.map(item => `<li>${deskButton(deskRecordLabel(item), route === 'tickets' ? 'ticket' : 'related-' + route, item.id)}</li>`).join('') || `<li>${t('desk.noResults')}</li>`}</ul>`;
}

function deskTimeline(entries) {
    return `<ol class="activity-list">${entries.slice().sort((a, b) => a.at.localeCompare(b.at)).map(item =>
        `<li>${escapeHtml(t(item.label))}${item.detail ? ` · ${escapeHtml(item.detail)}` : ''}<time class="activity-time">${formatDate(item.at)}</time></li>`).join('') || `<li>${t('desk.noResults')}</li>`}</ol>`;
}

function deskUserTickets(id) { return tickets.filter(ticket => ticket.requesterId === id || ticket.assignedTo === id); }

function openDeskDetail(route, id) {
    const item = deskReference(route).find(record => record.id === id);
    if (!item) return;
    const userDetail = route === 'users';
    const fields = userDetail ? [['email', 'table.email'], ['department', 'table.department'], ['position', 'desk.position'],
        ['role', 'table.role', deskOptions(['admin', 'agent', 'viewer'], 'staff.')], ['status', 'table.status', deskOptions(['active', 'inactive'], 'staff.')]] : DESK_FORMS[route].fields;
    const info = [['desk.id', item.code || item.id], ['table.createdAt', item.createdAt ? formatDate(item.createdAt) : '–'], ...fields.map(field => [field[1], deskFieldValue(field, item[field[0]])])];
    let related = [];
    if (route === 'assets') related = tickets.filter(ticket => ticket.assetId === id);
    if (route === 'teams') related = tickets.filter(ticket => ticket.teamId === id);
    if (route === 'incidents') related = tickets.filter(ticket => item.ticketIds.includes(ticket.id));
    if (route === 'requests') related = item.requesterId ? tickets.filter(ticket => ticket.requesterId === item.requesterId) : [];
    if (userDetail) related = deskUserTickets(id).filter(ticket => !isCompleted(ticket));
    const connections = `<section><h4>${t(userDetail ? 'desk.openRelated' : 'desk.relatedTickets')}</h4>${deskLinkList(related, 'tickets')}</section>`
        + (userDetail ? `<section><h4>${t('desk.relatedAssets')}</h4>${deskLinkList(deskData.assets.filter(asset => asset.userId === id), 'assets')}</section>` : '');
    const history = item.history ? `<section><h4>${t(route === 'assets' ? 'desk.maintenance' : 'desk.history')}</h4>${deskTimeline(item.history)}</section>` : '';
    const transitions = route === 'requests' ? (REQUEST_FLOW[item.status] || []).map(([status, label]) => deskButton(label, 'request-' + status, id)).join('') : '';
    const incident = route === 'incidents' && item.status !== 'closed' ? deskButton('desk.closeIncident', 'incident-close', id) : '';
    const teamActions = route === 'teams' ? deskButton('desk.openTeamTickets', 'team-filter', id) + deskButton('actions.newTicket', 'team-ticket', id) : '';
    const footer = `<div class="modal-footer">${teamActions}${transitions}${incident}${deskButton('actions.edit', 'edit-entity', id, true)}</div>`;
    const { overlay, close } = deskDialog(deskRecordLabel(item), `<div class="modal-body desk-detail"><dl class="desk-detail-grid">${info.map(([label, value]) => detailRow(t(label), value)).join('')}</dl>${connections}${history}</div>${footer}`, null, true);
    overlay.addEventListener('click', event => {
        const button = event.target.closest('[data-desk-action]');
        if (!button) return;
        const { deskAction: action, id } = button.dataset;
        if (action.startsWith('request-')) return advanceDeskRequest(id, action.slice(8), close);
        if (action === 'incident-close') return closeDeskIncident(id, close);
        close(true);
        if (action === 'ticket') return navigateTo('tickets', id);
        if (action.startsWith('related-')) return openDeskDetail(action.slice(8), id);
        if (action === 'team-filter') {
            currentFilters.team = id;
            currentPage = 1;
            return navigateTo('tickets');
        }
        if (action === 'team-ticket') return openModal(null, { teamId: id });
        if (action === 'edit-entity') return userDetail ? editUser(id) : openDeskEditor(route, id);
    });
}

function deskLocalDateTime(value) {
    if (!value) return '';
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function advanceDeskRequest(id, status, close) {
    return updateData(() => {
        const current = deskData.requests.find(item => item.id === id);
        if (!current || !(REQUEST_FLOW[current.status] || []).some(([next]) => next === status)) return;
        const now = new Date(Math.max(Date.now(), Date.parse(current.updatedAt))).toISOString();
        const next = { ...current, status, updatedAt: now, completedAt: status === 'completed' ? now : '',
            history: [...current.history, deskHistoryItem(REQUEST_STATES[status], '', now)] };
        const kind = status === 'approved' ? 'approval' : status === 'rejected' ? 'rejection' : 'requestUpdate';
        persistDeskRelations(withDeskAudit({ ...deskData, requests: deskData.requests.map(item => item.id === id ? next : item) },
            [deskAuditEvent(kind, 'requests', next, REQUEST_STATES[status])]));
        close(true);
        openDeskDetail('requests', id);
    });
}

function closeDeskIncident(id, close) {
    return updateData(() => {
        const item = deskData.incidents.find(item => item.id === id);
        if (!item || item.status === 'closed') return;
        saveDeskEntity('incidents', id, { ...item, status: 'closed', resolvedAt: item.resolvedAt || new Date(Math.max(Date.now(), Date.parse(item.startedAt))).toISOString() }, () => close(true));
        if (deskData.incidents.find(item => item.id === id)?.status === 'closed') openDeskDetail('incidents', id);
    });
}

function deskCatalog(query) {
    deskSummary();
    const cards = Object.entries(SERVICE_CATALOG).filter(([id, [type, category]]) => searchText([
        t('catalog.' + id), t('catalog.' + id + '.help'), t(type ? REQUEST_TYPES[type] : 'category.' + category)
    ].join(' ')).includes(query));
    return `<div class="desk-catalog">${cards.map(([id, [type, category, priority = 'medium']]) =>
        `<article class="article-card stat-card desk-catalog-card"><div class="stat-icon bg-primary">${deskIcon(category === 'hardware' ? 'assets' : category)}</div>
            <h3>${t('catalog.' + id)}</h3><p>${t('catalog.' + id + '.help')}</p>
            <span class="category-tag category-${category}">${t(type ? REQUEST_TYPES[type] : 'category.' + category)}</span>
            <span class="desk-catalog-target">${t('desk.catalogTarget')} · ${formatDuration(settings.sla[priority].resolution * HOUR_MS)}</span>
            ${deskButton('desk.makeRequest', 'catalog-request', id, true)}</article>`).join('') || `<p class="empty-state">${t('desk.noResults')}</p>`}</div>`;
}

function openCatalogueRequest(id) {
    if (!Object.hasOwn(SERVICE_CATALOG, id)) return;
    const [type, category, priority = 'medium'] = SERVICE_CATALOG[id];
    const title = t('catalog.' + id);
    if (type) return openDeskEditor('requests', null, { title, type, priority, catalogId: id });
    openModal(null, { subject: title, category, priority, catalogId: id });
}

function openDeskRouteDetail(route, id) {
    if (route !== 'catalog') return openDeskDetail(route, id);
    if (!Object.hasOwn(SERVICE_CATALOG, id)) return;
    const { overlay, close } = deskDialog(t('catalog.' + id), `<div class="modal-body"><p>${t('catalog.' + id + '.help')}</p></div>
        <div class="modal-footer">${deskButton('desk.makeRequest', 'catalog-request', id, true)}</div>`, null, true);
    overlay.querySelector('[data-desk-action]').addEventListener('click', () => { close(true); openCatalogueRequest(id); });
}

function deskSearchResults(query) {
    const results = [];
    for (const route of ['incidents', 'requests', 'assets', 'users', 'teams']) {
        const records = deskReference(route).filter(item => searchText([item.id, item.code, deskRecordLabel(item), item.email, item.description,
            item.department, item.service, item.serial, item.model, item.requester, item.position].join(' ')).includes(query)).slice(0, 5);
        results.push(...records.map(item => ({ label: deskRecordLabel(item), detail: item.code || item.department, group: 'pages.' + route + '.title',
            run: () => navigateTo(route, item.id) })));
    }
    for (const [id, [type, category]] of Object.entries(SERVICE_CATALOG)) {
        const label = t('catalog.' + id);
        if (searchText([label, t('catalog.' + id + '.help'), t(type ? REQUEST_TYPES[type] : 'category.' + category)].join(' ')).includes(query)) {
            results.push({ label, group: 'pages.catalog.title', run: () => navigateTo('catalog', id) });
        }
    }
    return results;
}

/* Store only structured event metadata and references, with localized descriptions at render time. */
const DESK_AUDIT_KINDS = ['login', 'logout', 'ticketCreate', 'ticketEdit', 'ticketDelete', 'assignment', 'teamAssignment', 'status',
    'incidentCreate', 'incidentEdit', 'requestCreate', 'requestUpdate', 'approval', 'rejection', 'assetCreate', 'assetEdit', 'assetAssignment',
    'teamSave', 'userSave', 'recordDelete', 'settings', 'import', 'reset', 'demoLoad'];
const DESK_AUDIT_ROUTES = ['tickets', 'incidents', 'requests', 'assets', 'users', 'teams', 'settings'];

function deskAuditEvent(kind, route = '', item = null, detail = '') {
    return { id: uid(), kind, route, recordId: item?.id || '', recordLabel: item?.number || item?.code || '', detail,
        actor: deskActor()?.name || 'Administrator', at: new Date().toISOString() };
}

function withDeskAudit(data, events) {
    return events.length ? { ...data, audit: [...events, ...data.audit] } : data;
}

function saveDeskAudit(kind) {
    const data = withDeskAudit(deskData, [deskAuditEvent(kind)]);
    persistData({ [DESK_DATA_KEY]: data });
    deskData = data;
    if (currentRoute === 'activity') refreshDeskPage();
}

function normalizeDeskAudit(entries) {
    requireData(Array.isArray(entries), 'activity log');
    const seen = new Set();
    return entries.map(item => {
        record(item, 'activity entry');
        const id = stringValue(item.id, 'activity id', true);
        requireData(!seen.has(id), 'duplicate activity id');
        seen.add(id);
        return { id, kind: enumValue(item.kind, DESK_AUDIT_KINDS, 'activity type'), route: enumValue(item.route, ['', ...DESK_AUDIT_ROUTES], 'activity route'),
            recordId: stringValue(item.recordId, 'activity record id'), recordLabel: stringValue(item.recordLabel, 'activity record label'),
            detail: enumValue(item.detail, ['', ...Object.values(INCIDENT_STATES), ...Object.values(REQUEST_STATES), ...Object.keys(STATUSES).map(statusKey)], 'activity detail'),
            actor: stringValue(item.actor, 'activity actor', true), at: dateValue(item.at, 'activity date') };
    });
}

function deskTicketAudit(next, previous = null) {
    const entries = [];
    if (!previous) entries.push(deskAuditEvent('ticketCreate', 'tickets', next));
    if (previous && next.activities.slice(0, next.activities.length - previous.activities.length).some(item =>
        !['status', 'assignment'].includes(item.type))) entries.push(deskAuditEvent('ticketEdit', 'tickets', next));
    if ((previous?.assignedTo || null) !== next.assignedTo) entries.push(deskAuditEvent('assignment', 'tickets', next));
    if ((previous?.teamId || null) !== next.teamId) entries.push(deskAuditEvent('teamAssignment', 'tickets', next));
    if (previous && previous.status !== next.status) entries.push(deskAuditEvent('status', 'tickets', next, statusKey(next.status)));
    return entries;
}

function deskAuditTable(view, query) {
    deskSummary();
    const kind = view.querySelector('[name="kind"]').value;
    const from = view.querySelector('[name="from"]').value;
    const to = view.querySelector('[name="to"]').value;
    const entries = deskData.audit.filter(item => {
        const day = dayKey(Date.parse(item.at));
        return (!kind || kind === item.kind) && (!from || day >= from) && (!to || day <= to)
            && searchText([t('audit.' + item.kind), item.actor, item.recordLabel, t(item.detail)].join(' ')).includes(query);
    }).sort((a, b) => b.at.localeCompare(a.at));
    return deskTable(['audit.event', 'audit.actor', 'table.createdAt', 'audit.record', 'form.description'], entries.map(item => {
        const canOpen = item.route === 'settings' || Boolean(item.route && deskReference(item.route).some(record => record.id === item.recordId));
        const related = item.recordLabel || (item.route ? t('pages.' + item.route + '.title') : '–');
        return [t('audit.' + item.kind), escapeHtml(item.actor), formatDate(item.at), canOpen ? deskButton(related, 'audit-open', item.id) : escapeHtml(related),
            escapeHtml([t('audit.' + item.kind), t(item.detail)].filter(Boolean).join(' · '))];
    }));
}

function openDeskAuditRecord(id) {
    const item = deskData.audit.find(entry => entry.id === id);
    if (item?.route) navigateTo(item.route, item.recordId || null);
}

function deskFieldValue([key, label, type = 'text'], value) {
    if (!value?.length && typeof value !== 'number') return '–';
    if (typeof type === 'object') return t(type[value]);
    if (type.startsWith('@')) {
        const source = type.slice(1).replace('[]', '');
        const list = deskReference(source === 'staff' ? 'users' : source);
        return (Array.isArray(value) ? value : [value]).map(id => {
            const record = list.find(item => item.id === id);
            return record ? deskRecordLabel(record) : '–';
        }).join(', ');
    }
    return type === 'datetime-local' ? formatDate(value) : value;
}

function exportDeskAssets() {
    const view = document.getElementById('deskPage');
    const rows = deskEntityRows('assets', view, searchText(view.querySelector('[name="search"]').value.trim()));
    const fields = DESK_FORMS.assets.fields;
    const csv = [[t('desk.id'), ...fields.map(field => t(field[1]))], ...rows.map(asset => [asset.code, ...fields.map(field => deskFieldValue(field, asset[field[0]]))])];
    downloadFile('deskflow-assets.csv', '\ufeff' + csv.map(line => line.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
}

function populateDeskTicketLinks(ticket) {
    [['ticketAsset', 'assets', 'assetId'], ['ticketTeam', 'teams', 'teamId'], ['ticketRequesterRecord', 'users', 'requesterId']].forEach(([id, source, key]) => {
        const select = document.getElementById(id);
        select.innerHTML = deskSelectOptions(deskReference(source).map(item => [item.id, deskRecordLabel(item)]), ticket?.[key] || '');
    });
    const team = document.getElementById('ticketTeam');
    const assignee = document.getElementById('ticketAssignee');
    team.onchange = () => {
        const members = deskData.teams.find(item => item.id === team.value)?.members;
        Array.from(assignee.options).forEach(option => { option.disabled = Boolean(members && option.value && !members.includes(option.value)); });
        if (assignee.selectedOptions[0]?.disabled) assignee.value = '';
    };
    team.onchange();
    const requester = document.getElementById('ticketRequesterRecord');
    requester.onchange = () => {
        const user = users.find(user => user.id === requester.value);
        if (!user) return;
        document.getElementById('ticketRequester').value = user.name;
        document.getElementById('ticketDepartment').value = user.department;
    };
}

function deskTicketLinks(changes, previous = {}) {
    const next = { ...previous, ...changes };
    const team = deskData.teams.find(team => team.id === next.teamId);
    if (team && next.assignedTo && !team.members.includes(next.assignedTo)) {
        if (Object.hasOwn(changes, 'teamId')) {
            showToast(t('desk.teamMismatch'), 'error');
            return null;
        }
        return { ...changes, teamId: null };
    }
    const normalized = { ...changes };
    for (const [key, records] of [['assetId', deskData.assets], ['teamId', deskData.teams], ['requesterId', users]]) {
        if (changes[key] && !records.some(item => item.id === changes[key])) normalized[key] = null;
    }
    return normalized;
}

function renderDeskTeamFilter() {
    const filter = document.getElementById('teamFilter');
    if (!filter) return;
    filter.replaceChildren(new Option(t('desk.anyTeam'), 'all'), ...deskData.teams.map(team => new Option(team.name, team.id)));
    if (![...filter.options].some(option => option.value === currentFilters.team)) currentFilters.team = 'all';
    filter.value = currentFilters.team;
}
