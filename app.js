const STORAGE_KEY = 'helpdesk_tickets';
const THEME_KEY = 'helpdesk_theme';
const LANG_KEY = 'helpdesk_lang';
const SETTINGS_KEY = 'helpdesk_settings';
const ARTICLES_KEY = 'helpdesk_articles';
const USERS_KEY = 'helpdesk_users';
const NOTIFICATIONS_KEY = 'helpdesk_notifications';
const COUNTER_KEY = 'helpdesk_ticket_counter';
const SEEDED_KEY = 'helpdesk_seeded';
const SUMMARY_KEY = 'helpdesk_summary_day';
const DEMO_SESSION_KEY = 'deskflow_demo_session';
const DEMO_SESSION_MARKER = '1';
const SIDEBAR_KEY = 'deskflow_sidebar_collapsed';

const HOUR_MS = 3600000;
const DAY_MS = 24 * HOUR_MS;

const CATEGORIES = {
    hardware: 'Donanım',
    software: 'Yazılım',
    network: 'Ağ',
    access: 'Erişim',
    other: 'Diğer'
};

const PRIORITIES = {
    low: 'Düşük',
    medium: 'Orta',
    high: 'Yüksek',
    critical: 'Kritik'
};

const STATUSES = {
    open: 'Açık',
    in_progress: 'İşlemde',
    pending: 'Beklemede',
    resolved: 'Çözülen',
    closed: 'Kapalı'
};

const PRIORITY_ORDER = { critical: 4, high: 3, medium: 2, low: 1 };

let tickets = [];
let currentPage = 1;
const ticketsPerPage = 10;
let currentSort = 'date_desc';
const DEFAULT_TICKET_FILTERS = { status: 'all', priority: 'all', category: 'all', assignee: 'all', team: 'all', search: '' };
let currentFilters = { ...DEFAULT_TICKET_FILTERS };
let editingTicketId = null;
let pendingConfirmAction = null;
let toastTimer = null;
let currentLang = 'tr';
let currentPageName = 'dashboard';
let articles = [];
let users = [];
let kbCategory = 'all';
let kbSearchVal = '';
let editingArticleId = null;
let notifications = [];

const DEFAULT_SLA = {
    critical: { firstResponse: 15, resolution: 4, escalation: 2 },
    high: { firstResponse: 60, resolution: 8, escalation: 4 },
    medium: { firstResponse: 240, resolution: 24, escalation: 12 },
    low: { firstResponse: 480, resolution: 72, escalation: 48 }
};

const DEFAULT_SETTINGS = {
    companyName: 'DeskFlow IT Help Desk',
    companyEmail: 'support@company.com',
    timezone: 'Europe/Istanbul',
    dateFormat: 'tr-TR',
    workingHours: [
        { day: 1, enabled: true, start: '09:00', end: '18:00' },
        { day: 2, enabled: true, start: '09:00', end: '18:00' },
        { day: 3, enabled: true, start: '09:00', end: '18:00' },
        { day: 4, enabled: true, start: '09:00', end: '18:00' },
        { day: 5, enabled: true, start: '09:00', end: '18:00' },
        { day: 6, enabled: false, start: '09:00', end: '18:00' },
        { day: 0, enabled: false, start: '09:00', end: '18:00' }
    ],
    sla: JSON.parse(JSON.stringify(DEFAULT_SLA)),
    notifications: { notifyNewTicket: true, notifyAssignment: true, notifyStatusChange: true, notifySlaBreach: true, notifyCompleted: true, notifyDailySummary: false },
    defaultTheme: 'dark',
    compactMode: false
};
let settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

let initialization;
let workspaceLoad;
let loginLoad;
let workspaceEntry;
let workspaceGeneration = 0;
let demoChannel;
let workspaceActive = false;
let slaTimer;
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 841px)');
const lightMotion = (window.navigator?.hardwareConcurrency || 8) <= 4 || (window.navigator?.deviceMemory || 8) <= 4;

function motionAvailable() {
    return !reducedMotion.matches && !document.hidden;
}

function motionDuration(token) {
    return Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token)) || 0;
}

function playMotion(element, frames, token, easing) {
    if (!element || !motionAvailable()) return;
    return element.animate(frames, motionTiming(token, easing));
}

function motionTiming(token, easing = '--motion-ease') {
    const style = getComputedStyle(document.documentElement);
    return {
        duration: Number.parseFloat(style.getPropertyValue(token)) || 0,
        easing: style.getPropertyValue(easing).trim() || 'ease-out'
    };
}

function animationFinished(element, name) {
    return element.getAnimations().find(item => item.animationName === name)?.finished.catch(() => {});
}

function trackPointer(root, selector, paint, clear) {
    let target;
    let frame;
    let eventPosition;
    function reset() {
        cancelAnimationFrame(frame);
        frame = null;
        if (target) clear(target);
        target = null;
    }
    root.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse' || !finePointer.matches || !motionAvailable() || lightMotion) return;
        const next = event.target.closest(selector);
        if (next !== target) reset();
        if (!next) return;
        target = next;
        eventPosition = event;
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = null;
            if (!target?.isConnected) return reset();
            const box = target.getBoundingClientRect();
            const x = Math.max(0, Math.min(1, (eventPosition.clientX - box.left) / box.width));
            const y = Math.max(0, Math.min(1, (eventPosition.clientY - box.top) / box.height));
            paint(target, x, y, box);
        });
    }, { passive: true });
    root.addEventListener('pointerout', event => {
        if (target && !target.contains(event.relatedTarget)) reset();
    });
    document.addEventListener('visibilitychange', reset);
    reducedMotion.addEventListener('change', reset);
    finePointer.addEventListener('change', reset);
}

function setMotionValues(element, properties) {
    for (const [name, value] of Object.entries(properties)) element.style.setProperty('--' + name, value);
}

function stagger(elements, cap = 8) {
    elements.forEach((element, index) => element.style.setProperty('--card-index', Math.min(index, cap)));
}

function countUp(paint, valid, duration = motionDuration('--motion-chart')) {
    if (!motionAvailable() || !duration) {
        paint(1);
        return;
    }
    let frame;
    let start;
    function tick(now) {
        if (!valid()) return;
        start ??= now;
        const progress = motionAvailable() ? Math.min(1, (now - start) / duration) : 1;
        paint(1 - (1 - progress) ** 3);
        if (progress < 1) frame = requestAnimationFrame(tick);
    }
    paint(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
}

function clearPointer(element) {
    element.classList.remove('pointer-lit');
}

function setupLoginParallax(page) {
    const hero = page.querySelector('.login-hero');
    trackPointer(page, '.login-hero, .login-submit', (target, x, y, box) => {
        target.classList.add('pointer-lit');
        if (target === hero) {
            setMotionValues(hero, { 'light-x': `${x * box.width}px`, 'light-y': `${y * box.height}px`,
                'ambient-x': `${(x - .5) * 22}px`, 'ambient-y': `${(y - .5) * 16}px`,
                'preview-y': `${(x - .5) * 8}deg`, 'preview-x': `${(y - .5) * -6}deg` });
        } else {
            setMotionValues(target, { 'magnet-x': `${(x - .5) * 13}px`, 'magnet-y': `${(y - .5) * 8}px` });
        }
    }, clearPointer);

    const preview = page.querySelector('[data-motion-preview]');
    if (typeof IntersectionObserver !== 'function') {
        hero.classList.add('showcase-visible');
        return;
    }
    const numbers = [...preview.querySelectorAll('[data-preview-count]')].map(node => [node, Number(node.textContent)]);
    let cancelCount;
    const paint = progress => numbers.forEach(([node, value]) => { node.textContent = Math.round(progress * value); });
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            const visible = entry.isIntersecting && entry.intersectionRatio >= .25;
            if (entry.target === hero) {
                hero.classList.toggle('showcase-visible', visible);
            } else {
                preview.classList.toggle('preview-visible', visible);
                cancelCount?.();
                if (visible) cancelCount = countUp(paint, () => preview.classList.contains('preview-visible'));
                else paint(1);
            }
        }
    }, { threshold: .25 });
    observer.observe(preview);
    observer.observe(hero);
}

function playBrandIntro() {
    const key = 'deskflow_brand_intro';
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    if (!motionAvailable()) return;
    const intro = document.getElementById('brandIntro');
    const name = document.getElementById('introName');
    name.replaceChildren(...[...name.textContent].map((letter, index) => {
        const span = document.createElement('span');
        span.textContent = letter;
        span.style.setProperty('--letter-order', index);
        return span;
    }));
    const listeners = new AbortController();
    function finish() {
        intro.hidden = true;
        listeners.abort();
    }
    const options = { signal: listeners.signal };
    document.addEventListener('pointerdown', finish, options);
    document.addEventListener('keydown', finish, options);
    document.addEventListener('visibilitychange', finish, options);
    reducedMotion.addEventListener('change', finish, options);
    intro.hidden = false;
    animationFinished(intro, 'brand-curtain')?.then(finish);
}

function playAuthWave(reverse = false) {
    if (!motionAvailable()) return;
    const wave = document.getElementById('authWave');
    wave.hidden = false;
    wave.getAnimations().forEach(animation => animation.cancel());
    const frames = [
        { transform: 'translateX(-110%) skewX(-16deg)', opacity: 0 },
        { opacity: .76, offset: .48 },
        { transform: 'translateX(110%) skewX(-16deg)', opacity: 0 }
    ];
    const animation = playMotion(wave, reverse ? frames.reverse() : frames, '--motion-login');
    animation?.finished.then(() => { wave.hidden = true; }, () => {});
}

function init() {
    initialization ??= startApp();
    return initialization;
}

function stopRenderMotion() {
    themeTransition?.skipTransition();
    document.querySelectorAll('.chart-svg').forEach(chart => {
        chart.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    });
}

async function startApp() {
    try {
        loadLang();
        loadTheme();
        applyTranslations();
        document.body.classList.toggle('motion-lite', lightMotion);
        document.body.classList.toggle('motion-paused', document.hidden);
        systemTheme.addEventListener('change', loadTheme);
        window.addEventListener('hashchange', navigate);
        window.addEventListener('storage', syncStorage);
        window.addEventListener('pageshow', event => { if (event.persisted) syncDemoSession(); });
        document.addEventListener('visibilitychange', () => {
            document.body.classList.toggle('motion-paused', document.hidden);
            if (document.hidden) stopRenderMotion();
        });
        reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) stopRenderMotion(); });
        if (typeof BroadcastChannel === 'function') {
            demoChannel = new BroadcastChannel('deskflow-demo-session');
            demoChannel.addEventListener('message', event => {
                if (event.data !== 'sign-out') return;
                sessionStorage.removeItem(DEMO_SESSION_KEY);
                syncDemoSession();
            });
        }
        if (hasDemoSession()) await openWorkspace();
        else {
            playBrandIntro();
            await showLogin();
        }
    } catch (error) {
        showFatalError(error, error.hint);
    }
}

function readDemoMarker(storage) {
    const marker = storage.getItem(DEMO_SESSION_KEY);
    if (marker !== null && marker !== DEMO_SESSION_MARKER) storage.removeItem(DEMO_SESSION_KEY);
    return marker === DEMO_SESSION_MARKER;
}

function hasDemoSession() {
    const remembered = readDemoMarker(localStorage);
    const temporary = readDemoMarker(sessionStorage);
    return remembered || temporary;
}

function rememberDemoSession(remember) {
    if (remember) {
        localStorage.setItem(DEMO_SESSION_KEY, DEMO_SESSION_MARKER);
        sessionStorage.removeItem(DEMO_SESSION_KEY);
    } else if (!readDemoMarker(localStorage)) {
        sessionStorage.setItem(DEMO_SESSION_KEY, DEMO_SESSION_MARKER);
    }
}

function clearDemoSession() {
    localStorage.removeItem(DEMO_SESSION_KEY);
    sessionStorage.removeItem(DEMO_SESSION_KEY);
}

async function loadLogin() {
    const container = document.getElementById('login-container');
    container.innerHTML = await fetchFragment('pages/login.html');
    const form = document.getElementById('loginForm');
    if (!form) throw new Error('Invalid login fragment');
    form.addEventListener('submit', submitDemoLogin);
    form.addEventListener('input', () => {
        if (form.dataset.state === 'error') resetLoginValidation(form);
    });
    document.getElementById('loginLang').addEventListener('change', changeLanguage);
    document.getElementById('loginTheme').addEventListener('click', toggleTheme);
    document.getElementById('loginPasswordToggle').addEventListener('click', () => {
        setPasswordVisible(document.getElementById('loginPassword').type === 'password');
    });
    setupLoginParallax(document.getElementById('loginPage'));
}

async function showLogin() {
    if (hasDemoSession()) return;
    workspaceGeneration++;
    workspaceEntry = null;
    if (location.hash !== '#login') history.replaceState(null, '', '#login');
    if (workspaceActive) {
        workspaceActive = false;
        navAbortController?.abort();
        navSequence++;
        activeModal?.close(true);
        closeNotificationPanel(false, true);
        closeProfileMenus();
        closeSidebar();
        currentRoute = null;
        document.getElementById('page-container').replaceChildren();
        document.getElementById('toast').classList.remove('show');
        clearInterval(slaTimer);
        slaTimer = null;
    }
    const workspace = document.getElementById('workspace');
    const returning = !workspace.hidden;
    workspace.hidden = true;
    workspace.classList.remove('workspace-enter');
    const container = document.getElementById('login-container');
    container.inert = false;
    if (!container.hidden) {
        const form = document.getElementById('loginForm');
        if (returning) {
            form.reset();
            resetLoginValidation(form);
            setPasswordVisible(false);
            document.getElementById('loginTitle').focus({ preventScroll: true });
        } else if (form?.getAttribute('aria-busy') === 'true') resetLoginValidation(form);
        container.classList.remove('login-leaving');
        if (returning) {
            container.classList.add('login-return');
            playAuthWave(true);
        }
        return;
    }
    loginLoad ??= loadLogin().catch(error => { loginLoad = null; throw error; });
    await loginLoad;
    if (hasDemoSession() || !container.hidden) return;
    const form = document.getElementById('loginForm');
    form.reset();
    resetLoginValidation(form);
    setPasswordVisible(false);
    container.classList.remove('login-leaving');
    container.classList.toggle('login-return', returning);
    container.hidden = false;
    if (returning) playAuthWave(true);
    document.getElementById('appLoading').hidden = true;
    loadTheme();
    applyTranslations();
    window.scrollTo(0, 0);
    document.getElementById('loginTitle').focus({ preventScroll: true });
}

function setPasswordVisible(visible) {
    const password = document.getElementById('loginPassword');
    const button = document.getElementById('loginPasswordToggle');
    const key = visible ? 'login.hidePassword' : 'login.showPassword';
    password.type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(visible));
    button.setAttribute('aria-label', t(key));
    button.dataset.i18nAria = key;
    button.title = t(key);
    button.dataset.i18nTitle = key;
}

function setLoginState(form, state, label) {
    form.dataset.state = state;
    const busy = state === 'loading' || state === 'success';
    form.setAttribute('aria-busy', String(busy));
    document.getElementById('loginSubmit').disabled = busy;
    const text = document.getElementById('loginSubmitText');
    text.dataset.i18n = label;
    text.textContent = t(label);
}

function resetLoginValidation(form) {
    const error = document.getElementById('loginError');
    error.hidden = true;
    delete error.dataset.i18n;
    form.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
    setLoginState(form, 'idle', 'login.signIn');
}

function showLoginError(form, key, fields = []) {
    const error = document.getElementById('loginError');
    error.dataset.i18n = key;
    error.textContent = t(key);
    error.hidden = false;
    fields.forEach(field => field.setAttribute('aria-invalid', 'true'));
    setLoginState(form, 'error', 'login.signIn');
    fields[0]?.focus();
}

async function submitDemoLogin(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.getAttribute('aria-busy') === 'true') return;
    resetLoginValidation(form);
    const username = document.getElementById('loginUsername');
    const password = document.getElementById('loginPassword');
    const emptyFields = [username, password].filter(field => !field.value.trim());
    if (emptyFields.length) {
        showLoginError(form, 'login.required', emptyFields);
        return;
    }
    if (username.value.trim() !== 'admin' || password.value !== 'admin') {
        showLoginError(form, 'login.invalid', [password, username]);
        return;
    }

    setLoginState(form, 'loading', 'login.signingIn');
    try {
        const remember = document.getElementById('loginRemember').checked;
        rememberDemoSession(remember);
        password.value = '';
        await openWorkspace(form);
    } catch (error) {
        console.error(error);
        showLoginError(form, error.hint || 'login.unavailable');
    }
}

async function prepareWorkspace() {
    try {
        await withDataLock(initializeData);
    } catch (cause) {
        const error = new Error('Could not load DeskFlow records', { cause });
        error.hint = 'router.dataErrorHint';
        throw error;
    }
    try {
        await loadComponents();
    } catch {
        await loadComponents();
    }
    buildDeskNavigation();
    setupShellListeners();
    window.addEventListener('resize', updateMenuToggle);
}

function openWorkspace(form = null) {
    if (workspaceEntry) return workspaceEntry;
    const entry = enterWorkspace(form, workspaceGeneration).finally(() => {
        if (workspaceEntry === entry) workspaceEntry = null;
    });
    workspaceEntry = entry;
    return entry;
}

async function enterWorkspace(form, generation) {
    const isCurrent = () => generation === workspaceGeneration && hasDemoSession();
    workspaceLoad ??= prepareWorkspace().catch(error => { workspaceLoad = null; throw error; });
    await workspaceLoad;
    if (!isCurrent()) return;
    if (form) history.replaceState(null, '', '#dashboard');
    await withDataLock(readRecords);
    if (!isCurrent()) return;
    workspaceActive = true;
    applySidebarPreference();
    loadTheme();
    applyTranslations();
    applyAppearance();
    renderNotifications();
    updateMenuToggle();
    await navigate();
    if (!isCurrent()) return;
    const login = document.getElementById('login-container');
    if (form) setLoginState(form, 'success', 'login.signedIn');
    const outgoing = !login.hidden && motionAvailable();
    if (outgoing) {
        login.inert = true;
        login.classList.remove('login-return');
        login.classList.add('login-leaving');
        playAuthWave();
    }
    const workspace = document.getElementById('workspace');
    workspace.classList.add('workspace-enter');
    workspace.hidden = false;
    const exit = outgoing && animationFinished(login.querySelector('.login-page'), 'login-exit');
    if (exit) {
        exit.then(() => {
            if (isCurrent()) login.hidden = true;
        });
    } else login.hidden = true;
    document.getElementById('appLoading').hidden = true;
    document.getElementById('pageTitle').focus({ preventScroll: true });
    updateNavIndicator();
    if (currentRoute === 'dashboard') renderDashboard(true);
    if (currentRoute === 'dashboard' || currentRoute === 'reports') animateCharts(ROUTES[currentRoute].id);
    refreshSlaNotifications();
    if (form) updateData(() => saveDeskAudit('login'));
    slaTimer ??= setInterval(refreshSlaNotifications, 60000);
}

function signOut() {
    const signedIn = hasDemoSession();
    clearDemoSession();
    demoChannel?.postMessage('sign-out');
    syncDemoSession();
    if (signedIn) return updateData(() => saveDeskAudit('logout'));
}

function syncDemoSession() {
    if (!hasDemoSession()) showLogin().catch(showFatalError);
    else if (!workspaceActive) openWorkspace().catch(showFatalError);
}

async function loadComponents() {
    const jobs = [
        ['sidebar-container', 'components/sidebar.html', ['sidebar', 'themeToggle', 'langSelect', 'sidebarCollapse']],
        ['header-container', 'components/header.html', ['menuToggle', 'pageTitle', 'createTicketBtn', 'globalSearch',
            'notificationCenter', 'notificationBell', 'notificationPanel', 'notificationList', 'notificationEmpty', 'notificationBadge',
            'markAllReadBtn', 'clearNotificationsBtn']],
        ['modals-container', 'components/modals.html', ['commandPalette', 'commandInput', 'ticketModal', 'modalClose', 'modalCancel', 'ticketForm',
            'deleteModal', 'deleteModalClose', 'deleteCancel', 'deleteConfirm', 'articleModal', 'articleModalClose',
            'articleModalCancel', 'articleForm']]
    ];
    const fragments = await Promise.all(jobs.map(async ([id, url, expected]) => {
        const container = document.getElementById(id);
        const template = document.createElement('template');
        template.innerHTML = await fetchFragment(url);
        if (!container || expected.some(id => !template.content.getElementById(id))) throw new Error('Invalid component ' + url);
        return [container, template.content];
    }));
    for (const [container, fragment] of fragments) container.replaceWith(fragment);
}

async function fetchFragment(url, signal) {
    const timeout = AbortSignal.timeout(7000);
    const response = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    if (!response.ok) throw new Error(url + ' (' + response.status + ')');
    const html = await response.text();
    if (!html.trim()) throw new Error('Empty fragment: ' + url);
    return html;
}

function showFatalError(error, hint = location.protocol === 'file:' ? 'router.fileProtocolHint' : 'router.componentErrorHint') {
    console.error(error);
    const container = document.getElementById(document.getElementById('workspace').hidden ? 'appLoading' : 'page-container');
    if (!container) return;
    container.innerHTML = '<div class="view active"><div class="empty-state"><h3>'
        + t('router.componentError') + '</h3><p>' + t(hint) + '</p></div></div>';
}

let themeMotionTimer;
let themeTransition;
let pendingTheme;
function loadTheme() {
    const saved = localStorage.getItem(THEME_KEY)?.replace(/^"|"$/g, '');
    const theme = ['light', 'dark', 'system'].includes(saved) ? saved : settings.defaultTheme;
    const selected = theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme;
    if (document.body.dataset.theme !== selected && !themeTransition && document.getElementById('appLoading').hidden && motionAvailable()) {
        document.body.classList.add('theme-switching');
        clearTimeout(themeMotionTimer);
        themeMotionTimer = setTimeout(() => document.body.classList.remove('theme-switching'), motionDuration('--motion-component'));
    }
    document.body.dataset.theme = selected;
    document.querySelectorAll('.theme-toggle').forEach(button =>
        button.setAttribute('aria-pressed', String(document.body.dataset.theme === 'dark')));
}

function saveTheme(theme) {
    localStorage.setItem(THEME_KEY, theme);
    loadTheme();
}

function readStored(key, fallback) {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
}

function persistData(changes) {
    const entries = Object.entries(changes).map(([key, value]) => [
        key, JSON.stringify(value), localStorage.getItem(key)
    ]);
    const applied = [];
    try {
        for (const [key, value, previous] of entries) {
            if (previous === value) continue;
            localStorage.setItem(key, value);
            applied.push([key, previous]);
        }
    } catch (error) {
        for (const [key, previous] of applied.reverse()) {
            if (previous === null) localStorage.removeItem(key);
            else localStorage.setItem(key, previous);
        }
        throw error;
    }
}

function withDataLock(action) {
    return navigator.locks ? navigator.locks.request('deskflow-data', action) : Promise.resolve().then(action);
}

async function updateData(action) {
    try {
        await withDataLock(() => {
            readRecords();
            action();
        });
    } catch (error) {
        console.error(error);
        showToast(t('js.storageError'), 'error');
    }
}

function readRecords() {
    tickets = readStored(STORAGE_KEY, []);
    articles = readStored(ARTICLES_KEY, []);
    users = readStored(USERS_KEY, []);
    notifications = readStored(NOTIFICATIONS_KEY, []);
    settings = normalizeSettings(readStored(SETTINGS_KEY, {}), true);
    deskData = readStored(DESK_DATA_KEY, emptyDeskData());
}

function ticketCounter(list = tickets) {
    return list.reduce((max, ticket) => Math.max(max, ticketSuffix(ticket.number)),
        validCounter(readStored(COUNTER_KEY, 0)));
}

function validCounter(value) {
    if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid ticket counter');
    return value;
}

function ticketSuffix(number) {
    const match = /^HD-\d{4}-(\d+)$/.exec(number);
    return match ? validCounter(Number(match[1])) : 0;
}

function ticketNumber(counter, at = Date.now(), timezone = settings.timezone) {
    return `HD-${localDay(at, timezone).getUTCFullYear()}-${String(validCounter(counter)).padStart(4, '0')}`;
}

function initializeData() {
    const fresh = [SEEDED_KEY, STORAGE_KEY, ARTICLES_KEY, USERS_KEY, SETTINGS_KEY, COUNTER_KEY, NOTIFICATIONS_KEY, DESK_DATA_KEY]
        .every(key => localStorage.getItem(key) === null);
    if (fresh) {
        loadDemoData();
        return;
    }
    readRecords();
    const data = validateBackup({ tickets, articles, users, settings, notifications, serviceDesk: deskData }, { legacyStorage: true });
    const counter = data.counter;
    persistData({
        [STORAGE_KEY]: data.tickets,
        [ARTICLES_KEY]: data.articles,
        [USERS_KEY]: data.users,
        [SETTINGS_KEY]: data.settings,
        [NOTIFICATIONS_KEY]: data.notifications,
        [COUNTER_KEY]: counter, [DESK_DATA_KEY]: data.serviceDesk,
        [SEEDED_KEY]: 1
    });
    tickets = data.tickets;
}

function buildNotification(type, ticket, value = '', at = new Date().toISOString()) {
    const preference = {
        new: 'notifyNewTicket', assignment: 'notifyAssignment', status: 'notifyStatusChange',
        completed: 'notifyCompleted', slaWarning: 'notifySlaBreach', slaBreach: 'notifySlaBreach',
        summary: 'notifyDailySummary'
    }[type];
    if (!settings.notifications[preference]) return null;
    return {
        id: uid(), type, value, number: ticket?.number || '', ticketId: ticket?.id || null,
        read: false, createdAt: at
    };
}

function storeTicketChanges(next, events = [], extra = {}) {
    const nextNotifications = [...events.filter(Boolean).reverse(), ...notifications].slice(0, 50);
    persistData({
        [STORAGE_KEY]: next,
        [NOTIFICATIONS_KEY]: nextNotifications,
        ...extra
    });
    tickets = next;
    notifications = nextNotifications;
    if (Object.hasOwn(extra, DESK_DATA_KEY)) deskData = extra[DESK_DATA_KEY];
}

function saveNotifications(next) {
    persistData({ [NOTIFICATIONS_KEY]: next });
    notifications = next;
    renderNotifications();
}

function closeNotificationPanel(restoreFocus = false, immediate = false) {
    const panel = document.getElementById('notificationPanel');
    const bell = document.getElementById('notificationBell');
    if (!panel || !bell) return;
    bell.setAttribute('aria-expanded', 'false');
    if (restoreFocus) bell.focus();
    if (panel.hidden || panel.classList.contains('closing') && !immediate) return;
    panel.classList.remove('show');
    panel.inert = true;
    if (!immediate && motionAvailable() && workspaceActive) {
        panel.classList.add('closing');
        const finished = animationFinished(panel, 'menu-out');
        if (finished) {
            finished.then(() => {
                if (!panel.classList.contains('closing')) return;
                panel.classList.remove('closing');
                panel.hidden = true;
            });
            return;
        }
    }
    panel.classList.remove('closing');
    panel.hidden = true;
}

let displayedNotification;
function renderNotifications() {
    const list = document.getElementById('notificationList');
    if (!list) return;
    const empty = document.getElementById('notificationEmpty');
    const badge = document.getElementById('notificationBadge');
    const latest = notifications[0];
    if (latest && !latest.read && displayedNotification !== undefined && latest.id !== displayedNotification && motionAvailable()) {
        const bell = document.querySelector('#notificationBell > svg');
        if (bell) {
            bell.getAnimations().forEach(animation => animation.cancel());
            playMotion(bell, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(9deg)', offset: .27 },
                { transform: 'rotate(-7deg)', offset: .61 }, { transform: 'rotate(0deg)' }], '--motion-drawer');
        }
        badge.getAnimations().forEach(animation => animation.cancel());
        playMotion(badge, [{ scale: .8 }, { scale: 1.22 }, { scale: 1 }], '--motion-drawer', '--motion-spring');
    }
    displayedNotification = latest?.id ?? null;
    const unread = notifications.filter(notification => !notification.read).length;
    badge.hidden = unread === 0;
    badge.textContent = unread > 9 ? '9+' : String(unread);
    empty.hidden = notifications.length > 0;
    list.replaceChildren(...notifications.map(notification => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'notification-item ' + (notification.read ? 'read' : 'unread');
        item.dataset.id = notification.id;
        item.innerHTML = '<span class="notification-icon"></span><span class="notification-content">'
            + '<span class="notification-title"></span><span class="notification-message"></span>'
            + '<span class="notification-time"></span></span>';
        item.querySelector('.notification-icon').classList.add('notification-' + notification.type);
        const { title, message } = describeDeskNotification(notification);
        item.querySelector('.notification-title').textContent = title;
        item.querySelector('.notification-message').textContent = message;
        item.querySelector('.notification-time').textContent = formatDate(notification.createdAt);
        return item;
    }));
    stagger([...list.children], 5);
    updateDeskCounters();
    refreshDeskPage();
}

function translatedValue(value, keyFor, values) {
    return values.find(key => Object.values(I18N).some(language => language[keyFor(key)] === value));
}

function statusKey(status) {
    return 'status.' + (status === 'in_progress' ? 'inProgress' : status);
}

function legacyNotificationMessage(notification) {
    if (notification.type !== 'status') return notification.message;
    const separator = ' — ';
    const end = notification.message.lastIndexOf(separator);
    if (end < 0) return notification.message;
    const status = translatedValue(notification.message.slice(end + separator.length), statusKey, Object.keys(STATUSES));
    return status ? notification.message.slice(0, end + separator.length) + statusLabel(status) : notification.message;
}

function notificationTitleKey(type) {
    return {
        new: 'notifications.newTicket', status: 'notifications.statusChanged', assignment: 'notifications.assigned',
        completed: 'notifications.completed', sla: 'notifications.slaBreach', slaWarning: 'notifications.slaWarning',
        slaBreach: 'notifications.slaBreach', summary: 'notifications.summary', test: 'notifications.test'
    }[type];
}

function collectSlaAlerts(ticket, now) {
    const alerts = [...ticket.slaAlerts];
    const events = [];
    const sla = slaFor(ticket, now);
    for (const name of ['firstResponse', 'resolution']) {
        const state = sla[name]?.state;
        if (!state || state === 'ok') continue;
        const key = name + ':' + state;
        if (alerts.includes(key) || (state === 'warning' && alerts.includes(name + ':breach'))) continue;
        const event = buildNotification(state === 'breach' ? 'slaBreach' : 'slaWarning', ticket, name);
        if (!event) continue;
        alerts.push(key);
        events.push(event);
    }
    return { alerts, events };
}

function refreshSlaNotifications() {
    return updateData(() => {
        if (!workspaceActive) return;
        const now = Date.now();
        const events = [];
        const extra = {};
        const next = tickets.map(ticket => {
            if (isCompleted(ticket)) return ticket;
            const result = collectSlaAlerts(ticket, now);
            events.push(...result.events);
            return result.events.length ? { ...ticket, slaAlerts: result.alerts } : ticket;
        });
        const today = dayKey(now);
        if (settings.notifications.notifyDailySummary && today !== readStored(SUMMARY_KEY, '')) {
            const yesterday = new Date(localDay(now).getTime() - DAY_MS).toISOString().slice(0, 10);
            const count = tickets.filter(ticket => dayKey(Date.parse(ticket.createdAt)) === yesterday).length;
            events.push(buildNotification('summary', null, String(count)));
            extra[SUMMARY_KEY] = today;
        }
        if (events.length) {
            storeTicketChanges(next, events, extra);
            renderNotifications();
        }
        updateLiveSla(now);
    });
}

function refreshDataViews() {
    refreshDeskIdentity();
    renderDashboard();
    renderAssigneeFilter();
    renderDeskTeamFilter();
    renderTicketsTable();
    renderArticles();
    if (currentRoute === 'reports') renderReports();
    renderNotifications();
}

let syncTimer;
function syncStorage(event) {
    if (event.key === DEMO_SESSION_KEY || event.key === null) {
        syncDemoSession();
        if (event.key === DEMO_SESSION_KEY || !workspaceActive) return;
    }
    if (event.key === SIDEBAR_KEY) {
        if (workspaceActive) applySidebarPreference();
        return;
    }
    if (event.key === DESK_GROUPS_KEY) {
        if (workspaceActive) syncDeskGroups();
        return;
    }
    if (event.key && !event.key.startsWith('helpdesk_')) return;
    if (!workspaceActive) {
        if (event.key === THEME_KEY || event.key === LANG_KEY) {
            loadLang();
            loadTheme();
            applyTranslations();
        }
        return;
    }
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => updateData(() => {
        loadLang();
        loadTheme();
        applyTranslations();
        applyAppearance();
        refreshDataViews();
        if (!settingsChanged) renderSettings();
    }), 0);
}

function updateLiveSla(now) {
    document.querySelectorAll('[data-sla-ticket]').forEach(label => {
        const ticket = tickets.find(item => item.id === label.dataset.slaTicket);
        if (!ticket) return;
        const sla = slaFor(ticket, now);
        label.className = 'sla-badge sla-' + sla.state;
        label.textContent = sla.label;
    });
    if (currentRoute === 'reports') renderReports();
    updateDeskCounters(now);
    if (currentRoute === 'sla' || currentRoute === 'my-tickets') refreshDeskPage(now);
    const detail = document.getElementById('ticketDetailOverlay');
    if (detail) {
        const ticket = tickets.find(item => item.id === detail.dataset.id);
        if (ticket) renderDetailSla(detail, ticket, now);
    }
}

function sampleTickets(counter, config, now = Date.now()) {
    const samples = [
            {
                id: uid(),
                subject: 'Laptop açılmıyor, pil şarj olmuyor',
                requester: 'Ahmet Yılmaz - Muhasebe',
                category: 'hardware',
                priority: 'high',
                status: 'in_progress',
                description: 'Dell Latitude 7420 model laptop açılmıyor. Şarj kablosu takıldığında pil göstergesi yanmıyor. Acil çözüm gerekiyor.'
            },
            {
                id: uid(),
                subject: 'Outlook e-posta senkronizasyon hatası',
                requester: 'Elif Kaya - İK',
                category: 'software',
                priority: 'medium',
                status: 'open',
                description: 'Outlook 365 üzerinden gönderilen e-postalar Sent Items klasörüne düşmüyor. Web versiyonunda sorun yok, sadece masaüstü uygulamasında yaşanıyor.'
            },
            {
                id: uid(),
                subject: 'VPN bağlantısı kurulamıyor',
                requester: 'Mehmet Demir - Yazılım',
                category: 'network',
                priority: 'critical',
                status: 'open',
                description: 'Evden çalışırken şirket VPN\'ine bağlanamıyorum. "Authentication failed" hatası alıyorum. Şifrem doğru, MFA onaylıyorum ama yine bağlanmıyor. Bugün deployment var, acil.'
            },
            {
                id: uid(),
                subject: 'Yazıcı kağıt sıkışması ve hata kodu 13.JAM',
                requester: 'Selin Özkan - Satış',
                category: 'hardware',
                priority: 'medium',
                status: 'resolved',
                description: 'Kat 2 HP LaserJet Pro MFP M428fdw yazıcısında sürekli kağıt sıkışıyor. Hata kodu 13.JAM veriyor. Kağıt kaseleri temizlendi ama sorun devam ediyor.'
            },
            {
                id: uid(),
                subject: 'ERP sistemine erişim yetkisi yok',
                requester: 'Burak Çelik - Mali İşler',
                category: 'access',
                priority: 'high',
                status: 'in_progress',
                description: 'Yeni işe başlayan stajyer (Deniz Arslan) için ERP modül yetkileri tanımlanmalı. Satın alma ve stok modüllerine okuma/yazma erişimi lazım.'
            },
            {
                id: uid(),
                subject: 'Chrome tarayıcı sürekli çöküyor',
                requester: 'Zeynep Aydın - Pazarlama',
                category: 'software',
                priority: 'low',
                status: 'closed',
                description: 'Google Chrome açıldıktan 5-10 dakika sonra "Aw, Snap!" hatası verip kapanıyor. Cache temizlendi, uzantılar devre dışı bırakıldı, yeniden kuruldu ama çözmedi.'
            },
            {
                id: uid(),
                subject: 'Sunucu odası soğutma uyarısı - Sıcaklık 28°C',
                requester: 'Sistem Yöneticisi - Otomatik',
                category: 'hardware',
                priority: 'critical',
                status: 'resolved',
                description: 'Sunucu odası sıcaklık sensörü 28°C uyarısı verdi. Klima biriminin biri arızalı. Acil müdahale gerekli. Yedek klima devreye alındı.'
            },
            {
                id: uid(),
                subject: 'Wi-Fi 5GHz bandında bağlantı kopmaları',
                requester: 'Caner Güneş - Tüm Departmanlar',
                category: 'network',
                priority: 'medium',
                status: 'open',
                description: 'Kat 3 ve 4\'te 5GHz Wi-Fi bandında sık sık bağlantı kopması yaşıyor. 2.4GHz bandında sorun yok. Access point\'ler yeniden başlatıldı ama çözmedi.'
            },
            {
                id: uid(),
                subject: 'Adobe Creative Cloud lisans aktivasyon hatası',
                requester: 'Merve Koç - Tasarım',
                category: 'software',
                priority: 'high',
                status: 'in_progress',
                description: 'Yeni alınan Adobe CC lisansları aktive edilemiyor. "Bu ürün zaten başka bir cihazda kullanılıyor" hatası veriyor. Lisans yönetim portalında yer açıldı.'
            },
            {
                id: uid(),
                subject: 'Proje ortaklaşa klasörüne erişim izni isteği',
                requester: 'Ömer Şen - Proje Yönetimi',
                category: 'access',
                priority: 'low',
                status: 'open',
                description: 'Yeni "Alpha Projesi" için paylaşılan ağ sürücüsünde (Z:\\Projects\\Alpha) okuma/yazma izni gerekiyor. Takım: 5 kişi. Güvenlik politikası uygunluğu kontrol edilecek.'
            }
        ];
    const today = localDay(now, config.timezone).getTime();
    const daysAgo = [8, 6, 4, 10, 2, 20, 16, 0, 0, 0];
    const responseMinutes = [18, null, null, 35, 10, 25, 42, null, 12, null];
    const updateMinutes = [70, 0, 0, 135, 95, 80, 200, 0, 30, 0];
    const recentMinutes = [35, 95, 15];
    const hoursByDay = new Map(config.workingHours.filter(row => row.enabled).map(row => [row.day, row]));
    return samples.map((ticket, index) => {
        let created = now - (recentMinutes[index - 7] ?? 0) * 60000;
        if (daysAgo[index] && hoursByDay.size) {
            let day = today - daysAgo[index] * DAY_MS;
            while (!hoursByDay.has(new Date(day).getUTCDay())) day -= DAY_MS;
            const [hour, minute] = hoursByDay.get(new Date(day).getUTCDay()).start.split(':').map(Number);
            created = instantForWallTime(day + (hour * 60 + minute) * 60000, config.timezone);
        }
        const updated = Math.min(now, created + updateMinutes[index] * 60000);
        const firstResponseAt = responseMinutes[index] === null ? null : new Date(Math.min(updated, created + responseMinutes[index] * 60000)).toISOString();
        return {
            ...ticket, number: ticketNumber(counter + index + 1, now, config.timezone),
            createdAt: new Date(created).toISOString(), updatedAt: new Date(updated).toISOString(), firstResponseAt,
            resolvedAt: isCompleted(ticket) ? new Date(updated).toISOString() : null
        };
    });
}

function setupShellListeners() {
    const bindings = [
        ['themeToggle', 'click', toggleTheme], ['menuToggle', 'click', toggleSidebar],
        ['sidebarCollapse', 'click', toggleSidebarCollapse],
        ['createTicketBtn', 'click', () => openModal()], ['sidebarOverlay', 'click', closeSidebar],
        ['modalClose', 'click', closeModal], ['modalCancel', 'click', closeModal],
        ['deleteModalClose', 'click', closeDeleteModal], ['deleteCancel', 'click', closeDeleteModal],
        ['deleteConfirm', 'click', confirmDelete], ['ticketForm', 'submit', handleFormSubmit],
        ['articleModalClose', 'click', closeArticleModal], ['articleModalCancel', 'click', closeArticleModal],
        ['articleForm', 'submit', handleArticleSubmit]
    ];
    for (const [id, event, handler] of bindings) document.getElementById(id)?.addEventListener(event, handler);
    document.querySelector('#sidebar .sidebar-nav')?.addEventListener('click', event => {
        const link = event.target.closest('.nav-link');
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigateTo(link.dataset.page);
    });
    document.getElementById('langSelect').addEventListener('change', changeLanguage);
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', event => {
            if (event.target === overlay && activeModal?.overlay === overlay) activeModal.close();
        });
    });
    setupProfileMenus();
    setupSidebarTooltips();
    setupNotificationListeners();
    setupChartTooltips();
    setupCommandPalette();
    trackPointer(document.getElementById('workspace'), '.stat-card, .nav-link', (target, x, y, box) => {
        setMotionValues(target, { 'light-x': `${x * box.width}px`, 'light-y': `${y * box.height}px`,
            'tilt-x': `${(y - .5) * -5}deg`, 'tilt-y': `${(x - .5) * 6}deg` });
        target.classList.add('pointer-lit');
    }, clearPointer);
    document.addEventListener('keydown', handleShellKeydown);
    document.addEventListener('click', handleActionClick);
}

function setupNotificationListeners() {
    const bell = document.getElementById('notificationBell');
    const panel = document.getElementById('notificationPanel');
    const center = document.getElementById('notificationCenter');
    bell.addEventListener('click', () => {
        closeProfileMenus();
        if (bell.getAttribute('aria-expanded') === 'true') {
            closeNotificationPanel();
            return;
        }
        panel.classList.remove('closing');
        panel.hidden = false;
        panel.inert = false;
        panel.classList.add('show');
        bell.setAttribute('aria-expanded', 'true');
    });
    document.getElementById('markAllReadBtn').addEventListener('click', () => {
        updateData(() => saveNotifications(notifications.map(notification => ({ ...notification, read: true }))));
    });
    document.getElementById('clearNotificationsBtn').addEventListener('click', () => {
        updateData(() => {
            saveNotifications([]);
            bell.focus();
        });
    });
    document.addEventListener('click', event => {
        if (!center.contains(event.target)) closeNotificationPanel();
    });
    document.getElementById('notificationList').addEventListener('click', event => {
        const item = event.target.closest('.notification-item');
        if (!item) return;
        updateData(() => {
            const notification = notifications.find(record => record.id === item.dataset.id);
            if (!notification) return;
            saveNotifications(notifications.map(record => record === notification ? { ...record, read: true } : record));
            closeNotificationPanel(true);
            if (notification.ticketId) {
                if (tickets.some(ticket => ticket.id === notification.ticketId)) navigateTo('tickets', notification.ticketId);
                else showToast(t('js.ticketMissing'), 'info');
            }
        });
    });
}

function handleActionClick(e) {
    if (!workspaceActive) return;
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.dataset.action;
    var id = el.dataset.id;
    switch (action) {
        case 'edit-ticket': editTicket(id); break;
        case 'delete-ticket': deleteTicket(id); break;
        case 'view-ticket': openTicketDetail(id); break;
        case 'edit-article': editArticle(id); break;
        case 'delete-article': deleteArticle(id); break;
        case 'view-article': openArticleDetail(id); break;
        case 'edit-user': editUser(id); break;
        case 'delete-user': deleteUser(id); break;
        case 'pagination': setTicketPage(parseInt(el.dataset.pageNum, 10)); break;
        case 'close-toast': el.parentElement.classList.remove('show'); break;
        case 'retry-route': navigate(); break;
        case 'sign-out': signOut(); break;
    }
}

function toggleTheme(origin) {
    const newTheme = (pendingTheme || document.body.dataset.theme) === 'light' ? 'dark' : 'light';
    function apply() {
        saveTheme(newTheme);
        if (workspaceActive) showToast(newTheme === 'dark' ? t('js.themeDark') : t('js.themeLight'), 'info');
    }
    if (!motionAvailable() || lightMotion || typeof document.startViewTransition !== 'function') return apply();

    const anchor = origin?.currentTarget || origin;
    const box = anchor?.getBoundingClientRect?.();
    const x = box ? box.left + box.width / 2 : innerWidth / 2;
    const y = box ? box.top + box.height / 2 : innerHeight / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    themeTransition?.skipTransition();
    root.classList.add('theme-reveal');
    pendingTheme = newTheme;
    const transition = document.startViewTransition(() => {
        if (themeTransition === transition) apply();
    });
    themeTransition = transition;
    transition.ready.then(() => {
        root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { ...motionTiming('--motion-login'), pseudoElement: '::view-transition-new(root)', fill: 'both' });
    }).catch(() => {});
    const finish = () => {
        if (themeTransition !== transition) return;
        themeTransition = null;
        pendingTheme = null;
        root.classList.remove('theme-reveal');
    };
    transition.finished.then(finish, finish);
}

function changeLanguage(event) {
    currentLang = event.target.value;
    localStorage.setItem(LANG_KEY, currentLang);
    applyTranslations();
    if (!workspaceActive) return;
    refreshDataViews();
    if (settingsChanged) renderUsers();
    else renderSettings();
}

function applySidebarPreference() {
    const collapsed = localStorage.getItem(SIDEBAR_KEY) === '1';
    document.getElementById('workspace').classList.toggle('sidebar-collapsed', collapsed);
    const button = document.getElementById('sidebarCollapse');
    const key = collapsed ? 'aria.expandNav' : 'aria.collapseNav';
    button.setAttribute('aria-expanded', String(!collapsed));
    button.setAttribute('aria-label', t(key));
    button.title = t(key);
    button.dataset.i18nAria = key;
    button.dataset.i18nTitle = key;
    syncDeskGroups();
}

function toggleSidebarCollapse() {
    const collapsed = localStorage.getItem(SIDEBAR_KEY) === '1';
    localStorage.setItem(SIDEBAR_KEY, collapsed ? '0' : '1');
    closeProfileMenus();
    applySidebarPreference();
}

function closeProfileMenus(except = null) {
    document.querySelectorAll('.profile-menu[open]').forEach(menu => {
        if (menu !== except) menu.open = false;
    });
}

function updateNavIndicator() {
    const nav = document.getElementById('sidebarNav');
    const link = nav?.querySelector('.nav-link.active');
    if (!link?.offsetHeight || link.closest('[inert]')) {
        if (nav) delete nav.dataset.indicatorReady;
        return;
    }
    const indicator = nav.querySelector('.nav-indicator');
    indicator.style.setProperty('--nav-offset', link.offsetTop + 'px');
    indicator.style.height = link.offsetHeight + 'px';
    nav.dataset.indicatorReady = '';
}

function setupSidebarTooltips() {
    const nav = document.getElementById('sidebarNav');
    const tooltip = document.createElement('div');
    tooltip.className = 'sidebar-tooltip';
    tooltip.setAttribute('aria-hidden', 'true');
    document.getElementById('workspace').appendChild(tooltip);
    let anchor;
    function show(event) {
        const link = event.target.closest('.nav-link');
        if (!link || window.innerWidth <= 1024 || !document.getElementById('workspace').classList.contains('sidebar-collapsed')) return;
        if (anchor === link && tooltip.classList.contains('show')) return;
        anchor = link;
        const count = link.querySelector('.desk-nav-count:not([hidden])');
        tooltip.textContent = link.getAttribute('aria-label') + (count ? ' · ' + count.textContent : '');
        link.removeAttribute('title');
        const bounds = link.getBoundingClientRect();
        tooltip.style.left = bounds.right + 10 + 'px';
        tooltip.style.top = bounds.top + bounds.height / 2 + 'px';
        tooltip.classList.add('show');
    }
    function hide(event) {
        if (event?.relatedTarget && anchor?.contains(event.relatedTarget)) return;
        if (anchor) anchor.title = anchor.getAttribute('aria-label');
        anchor = null;
        tooltip.classList.remove('show');
    }
    nav.addEventListener('pointerover', show);
    nav.addEventListener('pointerout', hide);
    nav.addEventListener('focusin', show);
    nav.addEventListener('focusout', hide);
    nav.addEventListener('click', () => hide());
    nav.addEventListener('scroll', () => hide(), { passive: true });
    document.getElementById('sidebarCollapse').addEventListener('click', () => hide());
    window.addEventListener('resize', () => hide());
}

function setupProfileMenus() {
    document.querySelectorAll('.profile-menu').forEach(menu => {
        menu.addEventListener('toggle', () => {
            if (!menu.open) return;
            closeProfileMenus(menu);
            closeNotificationPanel();
        });
    });
    document.addEventListener('click', event => {
        if (!event.target.closest('.profile-menu')) closeProfileMenus();
    });
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const open = sidebar.classList.toggle('open');
    overlay.hidden = !open;
    const menu = document.getElementById('menuToggle');
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', t(open ? 'aria.closeMenu' : 'aria.menu'));
    if (open) updateNavIndicator();
    const focusTarget = open ? sidebar.querySelector('.nav-link.active') : menu;
    focusTarget?.focus({ preventScroll: true });
}

function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const restoreFocus = sidebar.classList.contains('open') && sidebar.contains(document.activeElement);
    sidebar.classList.remove('open');
    overlay.hidden = true;
    const menu = document.getElementById('menuToggle');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', t('aria.menu'));
    if (restoreFocus && !menu.hidden) menu.focus();
}

/* ============ Hash Router ============
   Rotalar: #dashboard #tickets #knowledge #reports #settings
   Sayfa fragment'ları fetch ile yüklenir; hızlı geçişlerde
   AbortController + sıra numarası ile eski istekler iptal edilir. */
const ROUTES = {
    dashboard: { url: 'pages/dashboard.html', id: 'dashboardView', init: initDashboardPage },
    tickets: { url: 'pages/tickets.html', id: 'ticketsView', init: initTicketsPage },
    knowledge: { url: 'pages/knowledge-base.html', id: 'knowledgeView', init: initKnowledgePage },
    reports: { url: 'pages/reports.html', id: 'reportsView', init: initReportsPage },
    settings: { url: 'pages/settings.html', id: 'settingsView', init: initSettingsPage },
    ...Object.fromEntries(DESK_PAGES.map(route => [route, { url: 'pages/service-desk.html', id: 'deskPage', init: () => initDeskPage(route) }]))
};
let navAbortController = null;
let navSequence = 0;
let currentRoute = null;

function normalizeRoute(hash) {
    var r = (hash || '').replace(/^#/, '').split(/[?/]/)[0].toLowerCase();
    if (r === 'knowledge-base') r = 'knowledge';
    return Object.prototype.hasOwnProperty.call(ROUTES, r) ? r : 'dashboard';
}

function navigateTo(route, detailId = null) {
    const target = normalizeRoute('#' + route);
    const query = detailId ? '?' + new URLSearchParams({ [detailParameter(target)]: detailId }) : '';
    const hash = '#' + target + query;
    if (location.hash !== hash) location.hash = hash;
    else if (detailId && currentRoute === target) openRouteDetail(target, detailId);
    closeSidebar();
}

function detailParameter(route) { return route === 'knowledge' ? 'article' : route === 'tickets' ? 'ticket' : 'record'; }

function openRouteDetail(route, id) {
    if (route === 'tickets') openTicketDetail(id);
    else if (route === 'knowledge') openArticleDetail(id);
    else if (route === 'users' || route === 'catalog' || Object.hasOwn(DESK_FORMS, route)) openDeskRouteDetail(route, id);
}

async function navigate() {
    if (!hasDemoSession()) {
        await showLogin().catch(showFatalError);
        return;
    }
    if (!workspaceActive) return openWorkspace().catch(showFatalError);
    const hash = location.hash;
    const route = normalizeRoute(hash);
    const query = new URLSearchParams(hash.split('?')[1]);
    const detailId = query.get(detailParameter(route));
    const expectedHash = hash.split('?')[0] === '#' + route ? hash : '#' + route;
    if (hash !== expectedHash) history.replaceState(null, '', expectedHash);

    activeModal?.close(true);
    closeNotificationPanel();
    closeProfileMenus();
    const previousRoute = currentRoute;
    const seq = ++navSequence;
    navAbortController?.abort();
    navAbortController = new AbortController();
    const container = document.getElementById('page-container');

    try {
        const page = ROUTES[route];
        const html = await fetchFragment(page.url, navAbortController.signal);
        if (seq !== navSequence || location.hash !== expectedHash || !workspaceActive) return;
        container.innerHTML = html;
        const view = container.querySelector('#' + page.id);
        if (!view) throw new Error('Missing route view ' + route);
        view.classList.add('active');
        currentPageName = route;
        updateNavActive(route);
        updateHeaderControls(route);
        const order = Object.keys(ROUTES);
        const direction = order.indexOf(route) - order.indexOf(previousRoute);
        view.style.setProperty('--route-offset', `${Math.sign(direction) * 12}px`);
        stagger(view.querySelectorAll(':scope > section, :scope > .section-card, :scope > .toolbar'));
        stagger(view.querySelectorAll('.stat-card, .report-card'));
        currentRoute = route;
        applyTranslations();
        page.init();
        if (!document.getElementById('workspace').hidden && (route === 'dashboard' || route === 'reports')) animateCharts(page.id);
        window.scrollTo(0, 0);
        closeSidebar();
        if (detailId) openRouteDetail(route, detailId);
    } catch (error) {
        if (error.name === 'AbortError' || seq !== navSequence) return;
        currentRoute = null;
        currentPageName = route;
        updateNavActive(route);
        updateHeaderControls(route);
        setPageTitle();
        showPageError(route, error);
    }
}

function updateNavActive(route) {
    document.querySelectorAll('.nav-link').forEach(function (l) {
        const active = normalizeRoute('#' + l.dataset.page) === route;
        l.classList.toggle('active', active);
        if (active) l.setAttribute('aria-current', 'page');
        else l.removeAttribute('aria-current');
    });
    syncDeskGroups(route);
}

function updateHeaderControls(route) {
    document.getElementById('workspace').dataset.route = route;
}

function showPageError(route, err) {
    console.error(route, err);
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="view active"><div class="empty-state">'
        + '<h3>' + t('router.error') + '</h3>'
        + '<p>' + t('router.errorHint') + '</p>'
        + '<button type="button" class="btn btn-primary" data-action="retry-route">' + escapeHtml(t('router.retry')) + '</button>'
        + '</div></div>';
}

function initDashboardPage() {
    var cp = document.getElementById('chartPeriod');
    cp?.addEventListener('change', () => transitionChartUpdate('dashboardView', renderCharts));
    renderDashboard(true);
}

function initTicketsPage() {
    var sf = document.getElementById('statusFilter');
    if (sf) { sf.value = currentFilters.status; sf.addEventListener('change', handleFilterChange); }
    var pf = document.getElementById('priorityFilter');
    if (pf) { pf.value = currentFilters.priority; pf.addEventListener('change', handleFilterChange); }
    var cf = document.getElementById('categoryFilter');
    if (cf) { cf.value = currentFilters.category; cf.addEventListener('change', handleFilterChange); }
    const assignee = document.getElementById('assigneeFilter');
    renderAssigneeFilter();
    assignee?.addEventListener('change', handleFilterChange);
    var ss = document.getElementById('sortSelect');
    if (ss) { ss.value = currentSort; ss.addEventListener('change', handleSortChange); }
    const search = document.getElementById('searchInput');
    search.value = currentFilters.search;
    search.addEventListener('input', debounce(handleSearch, 220));
    renderDeskTeamFilter();
    document.getElementById('teamFilter').addEventListener('change', handleFilterChange);
    document.getElementById('clearTicketFilters')?.addEventListener('click', clearTicketFilters);
    renderTicketsTable();
}

function initKnowledgePage() {
    var ks = document.getElementById('kbSearch');
    if (ks) {
        if (kbSearchVal) ks.value = kbSearchVal;
        ks.addEventListener('input', debounce(function (e) { kbSearchVal = e.target.value.toLowerCase().trim(); renderArticles(true); }, 300));
    }
    document.querySelectorAll('.kb-category').forEach(function (el) {
        const active = el.dataset.category === kbCategory;
        el.classList.toggle('active', active);
        el.setAttribute('aria-pressed', String(active));
        el.addEventListener('click', () => {
            kbCategory = el.dataset.category;
            document.querySelectorAll('.kb-category').forEach(button => {
                button.classList.toggle('active', button === el);
                button.setAttribute('aria-pressed', String(button === el));
            });
            renderArticles(true);
        });
    });
    var cab = document.getElementById('createArticleBtn');
    if (cab) cab.addEventListener('click', function () { openArticleModal(); });
    renderArticles();
}

function initReportsPage() {
    var rp = document.getElementById('reportPeriod');
    function toggleCustom() {
        var isCustom = rp && rp.value === 'custom';
        var fromEl = document.getElementById('reportFrom');
        var toEl = document.getElementById('reportTo');
        if (fromEl) fromEl.hidden = !isCustom;
        if (toEl) toEl.hidden = !isCustom;
    }
    function updateReportCharts() {
        transitionChartUpdate('reportsView', renderReports);
    }
    if (rp) { rp.addEventListener('change', function () { toggleCustom(); updateReportCharts(); }); toggleCustom(); }
    var rf = document.getElementById('reportFrom');
    var rt = document.getElementById('reportTo');
    if (rf) rf.addEventListener('change', updateReportCharts);
    if (rt) rt.addEventListener('change', updateReportCharts);
    var eb = document.getElementById('exportReportBtn');
    if (eb) eb.addEventListener('click', exportReport);
    renderReports();
}

function initSettingsPage() {
    clearSettingsChanged();
    renderSettings();
    bindSettingsEvents();
    document.getElementById('settingsNav')?.addEventListener('click', event => {
        const tab = event.target.closest('.settings-nav-item');
        if (tab) switchSettingsSection(tab.dataset.section);
    });
    if (document.getElementById('addUserBtn')) document.getElementById('addUserBtn').addEventListener('click', function () { openUserModal(); });
    if (document.getElementById('exportDataBtn')) document.getElementById('exportDataBtn').addEventListener('click', exportData);
    if (document.getElementById('importDataBtn')) document.getElementById('importDataBtn').addEventListener('click', function () { var f = document.getElementById('importFile'); if (f) f.click(); });
    if (document.getElementById('importFile')) document.getElementById('importFile').addEventListener('change', importData);
    document.getElementById('loadDemoDataBtn')?.addEventListener('click', confirmDemoSamples);
    if (document.getElementById('resetDataBtn')) document.getElementById('resetDataBtn').addEventListener('click', resetAllData);
}

let activeModal;

function showModal(overlay, initialFocus, onClose = () => {}) {
    activeModal?.close(true);
    const origin = document.activeElement;
    const originData = origin?.dataset;
    const actionKey = originData?.deskAction ? 'deskAction' : 'action';
    const fallbackAction = originData?.[actionKey];
    const fallbackId = originData?.id;
    const dialog = overlay.querySelector('.modal');
    const shell = [document.getElementById('sidebar'), document.getElementById('mainContent')];
    overlay.classList.remove('closing');
    overlay.inert = false;
    overlay.classList.add('show');
    document.body.style.overflow = 'hidden';
    shell.forEach(element => { element.inert = true; });
    function close(immediate = false) {
        if (activeModal?.overlay !== overlay) return;
        activeModal = null;
        overlay.classList.remove('show');
        overlay.inert = true;
        document.body.style.overflow = '';
        shell.forEach(element => { element.inert = false; });
        const closing = immediate !== true && motionAvailable() && workspaceActive;
        if (closing) overlay.classList.add('closing');
        const finished = closing && animationFinished(dialog, overlay.classList.contains('drawer-overlay') ? 'drawer-out' : 'dialog-out');
        if (overlay.dataset.temporaryDialog !== undefined && finished) finished.then(onClose);
        else onClose();
        finished && finished.then(() => overlay.classList.remove('closing'));
        const replacement = fallbackAction && [...document.querySelectorAll('[data-action], [data-desk-action]')]
            .find(element => element.dataset[actionKey] === fallbackAction && element.dataset.id === fallbackId);
        (origin?.isConnected ? origin : replacement || document.querySelector('.nav-link.active'))?.focus();
    }
    activeModal = { overlay, close };
    (initialFocus || dialog.querySelector('.modal-close')).focus();
    return close;
}

function mountDialog(overlay, titleId, initialFocusId) {
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', titleId);
    activeModal?.close(true);
    document.querySelectorAll('.modal-overlay.closing[data-temporary-dialog]').forEach(dialog => dialog.remove());
    overlay.dataset.temporaryDialog = '';
    document.body.appendChild(overlay);
    const close = showModal(overlay, overlay.querySelector('#' + initialFocusId), () => overlay.remove());
    overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
    return close;
}

function searchText(value) {
    return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
}

function ticketMatches(ticket, query) {
    return searchText([ticket.number, ticket.subject, ticket.requester, ticket.description, ticket.department].join(' ')).includes(query);
}

function setupCommandPalette() {
    const trigger = document.getElementById('globalSearch');
    const overlay = document.getElementById('commandPalette');
    const input = document.getElementById('commandInput');
    const list = document.getElementById('commandResults');
    const empty = document.getElementById('commandEmpty');
    let results = [];
    let selected = -1;

    function select(index) {
        list.querySelector('#command-option-' + selected)?.setAttribute('aria-selected', 'false');
        selected = index;
        const option = list.querySelector('#command-option-' + index);
        if (!option) {
            input.removeAttribute('aria-activedescendant');
            return;
        }
        option.setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', option.id);
        option.scrollIntoView({ block: 'nearest' });
    }

    function render() {
        const query = searchText(input.value.trim());
        const matches = (...fields) => searchText(fields.join(' ')).includes(query);
        const commands = Object.keys(ROUTES).map(route => ({
            label: t('pages.' + route + '.title'), group: 'command.page', run: () => navigateTo(route)
        }));
        const actions = [
            { label: t('actions.newTicket'), group: 'command.action', run: () => openModal() },
            { label: t('command.theme'), group: 'command.action', run: () => toggleTheme(trigger) }
        ];
        results = query ? [...commands, ...actions].filter(command => matches(command.label)) : [...commands.slice(0, 5), ...actions];
        if (query) {
            const matchingTickets = tickets.filter(ticket => ticketMatches(ticket, query));
            results.push(...matchingTickets.slice(0, 5).map(ticket => ({
                label: ticket.subject, detail: ticket.number, group: 'command.ticket', run: () => navigateTo('tickets', ticket.id)
            })));
            if (matchingTickets.length) results.push({
                label: t('command.ticketResults'), group: 'command.action', run: () => {
                    currentFilters.search = input.value.trim();
                    currentPage = 1;
                    if (currentRoute === 'tickets') {
                        if (location.hash !== '#tickets') history.replaceState(null, '', '#tickets');
                        document.getElementById('searchInput').value = currentFilters.search;
                        renderTicketsTable(true);
                    } else navigateTo('tickets');
                }
            });
            results.push(...articles.filter(article => matches(article.title, article.content, article.tags)).slice(0, 5).map(article => ({
                label: article.title, group: 'command.article', run: () => navigateTo('knowledge', article.id)
            })));
            results.push(...deskSearchResults(query));
        }
        const groups = new Map();
        for (const result of results) {
            if (!groups.has(result.group)) groups.set(result.group, []);
            groups.get(result.group).push(result);
        }
        results = [...groups.values()].flat();
        let index = 0;
        list.replaceChildren(...Array.from(groups, ([key, entries]) => {
            const group = document.createElement('div');
            group.className = 'command-group';
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', t(key));
            const heading = document.createElement('div');
            heading.className = 'command-group-title';
            heading.setAttribute('aria-hidden', 'true');
            heading.textContent = t(key);
            group.append(heading, ...entries.map(result => {
            const option = document.createElement('div');
            option.id = 'command-option-' + index;
            option.className = 'command-option';
            option.setAttribute('role', 'option');
            option.setAttribute('aria-selected', 'false');
            option.dataset.index = index++;
            const label = document.createElement('span');
            label.textContent = result.label;
            const meta = document.createElement('small');
            meta.textContent = result.detail || t(result.group);
            option.append(label, meta);
            return option;
            }));
            return group;
        }));
        empty.hidden = results.length > 0;
        list.hidden = !results.length;
        input.setAttribute('aria-expanded', String(results.length > 0));
        selected = -1;
        select(results.length ? 0 : -1);
    }

    function open() {
        if (!workspaceActive || activeModal?.overlay === overlay) return;
        closeNotificationPanel();
        closeProfileMenus();
        input.value = '';
        showModal(overlay, input, () => {
            input.setAttribute('aria-expanded', 'false');
            input.removeAttribute('aria-activedescendant');
        });
        render();
    }

    function run(index) {
        const result = results[index];
        if (!result) return;
        activeModal?.close(true);
        result.run();
    }

    trigger.addEventListener('click', open);
    document.getElementById('commandClose').addEventListener('click', () => activeModal?.close());
    input.addEventListener('input', render);
    list.addEventListener('mousedown', event => event.preventDefault());
    list.addEventListener('click', event => {
        const option = event.target.closest('[data-index]');
        if (option) run(Number(option.dataset.index));
    });
    input.addEventListener('keydown', event => {
        if (event.isComposing || !results.length) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            run(selected);
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const direction = event.key === 'ArrowDown' ? 1 : -1;
            select((selected + direction + results.length) % results.length);
        }
    });
    document.addEventListener('keydown', event => {
        if (!workspaceActive || event.isComposing || event.repeat || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
        event.preventDefault();
        if (activeModal?.overlay === overlay) activeModal.close();
        else if (!activeModal) open();
    });
}

function handleShellKeydown(event) {
    if (!workspaceActive) return;
    if (event.key === 'Escape') {
        const profile = document.querySelector('.profile-menu[open]');
        if (activeModal) activeModal.close();
        else if (profile) {
            closeProfileMenus();
            profile.querySelector('summary').focus();
        }
        else if (document.getElementById('notificationBell').getAttribute('aria-expanded') === 'true') closeNotificationPanel(true);
        else if (document.getElementById('sidebar').classList.contains('open')) {
            closeSidebar();
            document.getElementById('menuToggle').focus();
        }
    }
    if (event.key !== 'Tab' || !activeModal) return;
    const stops = [...activeModal.overlay.querySelectorAll('button, input:not([type="hidden"]), select, textarea, a[href]')]
        .filter(element => !element.disabled && element.getClientRects().length);
    const start = stops[0];
    const end = stops.at(-1);
    if (event.shiftKey && document.activeElement === start || !event.shiftKey && document.activeElement === end) {
        event.preventDefault();
        (event.shiftKey ? end : start)?.focus();
    }
}

function assigneeName(ticket) {
    if (!ticket.assignedTo) return t('filters.unassigned');
    return users.find(user => user.id === ticket.assignedTo)?.name || ticket.assignedName || ticket.assignedTo;
}

function canAssign(user) {
    return user.status === 'active' && user.role !== 'viewer';
}

function populateAssignees(select, ticket) {
    const eligible = users.filter(canAssign);
    select.replaceChildren(new Option(t('filters.unassigned'), ''),
        ...eligible.map(user => new Option(user.name, user.id)));
    if (ticket?.assignedTo && !eligible.some(user => user.id === ticket.assignedTo)) {
        select.add(new Option(assigneeName(ticket), ticket.assignedTo));
    }
    select.value = ticket?.assignedTo || '';
}

function renderAssigneeFilter() {
    const select = document.getElementById('assigneeFilter');
    if (!select) return;
    const choices = new Map(users.filter(canAssign).map(user => [user.id, user.name]));
    for (const ticket of tickets) {
        if (ticket.assignedTo && !choices.has(ticket.assignedTo)) choices.set(ticket.assignedTo, assigneeName(ticket));
    }
    select.replaceChildren(new Option(t('filters.allAssignees'), 'all'), new Option(t('filters.unassigned'), 'unassigned'),
        ...Array.from(choices, ([id, name]) => new Option(name, 'staff:' + id)));
    if (!Array.from(select.options).some(option => option.value === currentFilters.assignee)) currentFilters.assignee = 'all';
    select.value = currentFilters.assignee;
}

function openModal(ticket = null, defaults = {}) {
    const modal = document.getElementById('ticketModal');
    const form = document.getElementById('ticketForm');
    form.reset();
    clearErrors();
    document.getElementById('modalTitle').textContent = t(ticket ? 'modal.editTicket' : 'modal.newTicket');
    document.getElementById('submitText').textContent = t(ticket ? 'actions.update' : 'actions.create');
    for (const [key, id] of Object.entries({
        subject: 'ticketSubject', requester: 'ticketRequester', department: 'ticketDepartment',
        category: 'ticketCategory', priority: 'ticketPriority', status: 'ticketStatus', description: 'ticketDescription'
    })) {
        document.getElementById(id).value = ticket?.[key] || defaults[key] || (key === 'status' ? 'open' : '');
    }
    document.getElementById('ticketCatalogId').value = ticket?.catalogId || defaults.catalogId || '';
    populateAssignees(document.getElementById('ticketAssignee'), ticket);
    populateDeskTicketLinks(ticket || defaults);
    showModal(modal, document.getElementById('ticketSubject'), () => { editingTicketId = null; });
    editingTicketId = ticket?.id || null;
}

function closeModal() {
    if (activeModal?.overlay.id === 'ticketModal') activeModal.close();
}

function showConfirmModal(options) {
    const modal = document.getElementById('deleteModal');
    document.getElementById('deleteModalTitle').textContent = options.title || t('modal.deleteTitle');
    document.getElementById('deleteModalMessage').textContent = options.message || t('modal.deleteConfirm');
    const info = document.getElementById('deleteTicketInfo');
    info.textContent = options.info || '';
    info.hidden = !options.info;
    const confirm = document.getElementById('deleteConfirm');
    confirm.textContent = options.confirmText || t('actions.delete');
    confirm.classList.toggle('btn-primary', options.primary === true);
    confirm.classList.toggle('btn-danger', options.primary !== true);
    showModal(modal, document.getElementById('deleteCancel'), () => { pendingConfirmAction = null; });
    pendingConfirmAction = options.onConfirm;
}

function openDeleteModal(ticket) {
    showConfirmModal({
        title: t('modal.deleteTicket'),
        message: t('modal.deleteConfirm'),
        info: ticket.number + ' — ' + ticket.subject,
        onConfirm: async () => {
            const row = ticketRow(ticket.id);
            row?.setAttribute('inert', '');
            await playMotion(row, [{ opacity: 1, transform: 'scaleY(1)' }, { opacity: 0, transform: 'scaleY(.25)' }], '--motion-hover')?.finished.catch(() => {});
            row?.removeAttribute('inert');
            if (!workspaceActive) return;
            await updateData(() => {
                if (!tickets.some(item => item.id === ticket.id)) return;
                const linked = reconcileDeskRelations(deskData, tickets.filter(item => item.id !== ticket.id), users);
                storeTicketChanges(linked.tickets, [], { [DESK_DATA_KEY]: withDeskAudit(linked.data, [deskAuditEvent('ticketDelete', 'tickets', ticket)]) });
                refreshDataViews();
                showToast(t('js.ticketDeleted'), 'success');
            });
        }
    });
}

function closeDeleteModal() {
    if (activeModal?.overlay.id === 'deleteModal') activeModal.close();
}

function confirmDelete() {
    const action = pendingConfirmAction;
    closeDeleteModal();
    action?.();
}

function clearErrors() {
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    document.querySelectorAll('.form-group .error').forEach(element => {
        element.classList.remove('error');
        element.removeAttribute('aria-invalid');
    });
}

function validateForm() {
    let isValid = true;
    const fields = [
        { id: 'ticketSubject', errorId: 'subjectError', message: t('js.required') },
        { id: 'ticketRequester', errorId: 'requesterError', message: t('js.required') },
        { id: 'ticketCategory', errorId: 'categoryError', message: t('js.selectCategory') },
        { id: 'ticketPriority', errorId: 'priorityError', message: t('js.selectPriority') },
        { id: 'ticketDescription', errorId: 'descriptionError', message: t('js.required') }
    ];
    
    fields.forEach(field => {
        const input = document.getElementById(field.id);
        const errorEl = document.getElementById(field.errorId);
        if (!input.value.trim()) {
            input.classList.add('error');
            input.setAttribute('aria-invalid', 'true');
            errorEl.textContent = field.message;
            isValid = false;
        }
    });
    
    const subjectInput = document.getElementById('ticketSubject');
    const subjectError = document.getElementById('subjectError');
    if (subjectInput && subjectInput.value.trim().length > 0 && subjectInput.value.trim().length < 3) {
        subjectInput.classList.add('error');
        subjectInput.setAttribute('aria-invalid', 'true');
        if (subjectError) subjectError.textContent = t('js.subjectTooShort');
        isValid = false;
    }
    
    return isValid;
}

function ticketChanges(previous, changes, now) {
    const next = { ...previous, ...changes, updatedAt: now };
    const activities = [];
    const events = [];
    function recordChange(type, from, to) {
        activities.push({ type, from, to, createdAt: now });
    }
    if (previous.status !== next.status) {
        recordChange('status', previous.status, next.status);
        events.push(buildNotification('status', next, next.status, now));
    }
    if (previous.priority !== next.priority) recordChange('priority', previous.priority, next.priority);
    if (previous.assignedTo !== next.assignedTo) {
        next.assignedName = next.assignedTo ? users.find(user => user.id === next.assignedTo).name : '';
        recordChange('assignment', previous.assignedTo ? assigneeName(previous) : '', next.assignedName);
        events.push(buildNotification('assignment', next, next.assignedName, now));
    }
    if (previous.solutionNote !== next.solutionNote) activities.push({ type: 'resolution', createdAt: now });
    if (['subject', 'requester', 'department', 'category', 'description', 'teamId', 'assetId', 'requesterId'].some(key => previous[key] !== next[key])) {
        activities.push({ type: 'edited', createdAt: now });
    }
    if (changes.internalNote) {
        next.internalNotes = [{ text: changes.internalNote, createdAt: now }, ...previous.internalNotes];
        delete next.internalNote;
        activities.push({ type: 'note', createdAt: now });
    }
    if (!activities.length) return { next: previous, events };

    next.activities = [...activities, ...previous.activities];
    if (!next.firstResponseAt && previous.status === 'open' && next.status !== 'open') next.firstResponseAt = now;
    if (!isCompleted(previous) && isCompleted(next)) {
        next.resolvedAt = now;
        next.slaCompletion = freezeSla(next);
        const result = collectSlaAlerts(next, Date.parse(now));
        next.slaAlerts = result.alerts;
        events.push(...result.events, buildNotification('completed', next, '', now));
    } else if (isCompleted(previous) && !isCompleted(next)) {
        next.resolvedAt = null;
        next.slaCompletion = null;
        // The resolution clock continues from creation; a new cycle may generate new resolution alerts.
        next.slaAlerts = next.slaAlerts.filter(key => key.startsWith('firstResponse:'));
    }
    return { next, events };
}

function updateTicket(id, changes, onSuccess) {
    return updateData(() => {
        const previous = tickets.find(ticket => ticket.id === id);
        if (!previous) { showToast(t('js.ticketMissing'), 'error'); return; }
        if (Object.hasOwn(changes, 'assignedTo') && !validAssignment(changes.assignedTo, previous.assignedTo)) return;
        const linked = deskTicketLinks(changes, previous);
        if (!linked) return;
        const now = new Date(Math.max(Date.now(), Date.parse(previous.updatedAt))).toISOString();
        const { next, events } = ticketChanges(previous, linked, now);
        if (next !== previous) storeTicketChanges(tickets.map(ticket => ticket.id === id ? next : ticket), events,
            { [DESK_DATA_KEY]: withDeskAudit(deskData, deskTicketAudit(next, previous)) });
        const oldBadge = previous.status !== next.status && ticketRow(id)?.querySelector('.status-badge');
        const oldColors = oldBadge && {
            color: getComputedStyle(oldBadge).color, backgroundColor: getComputedStyle(oldBadge).backgroundColor
        };
        onSuccess(next);
        refreshDataViews();
        if (next !== previous) playMotion(ticketRow(id), [{ backgroundColor: 'var(--color-primary-subtle)' }, { backgroundColor: 'transparent' }], '--motion-chart');
        const badge = oldColors && ticketRow(id)?.querySelector('.status-badge');
        if (badge) {
            const colors = getComputedStyle(badge);
            playMotion(badge, [oldColors, { color: colors.color, backgroundColor: colors.backgroundColor }], '--motion-component');
        }
        showToast(t('js.ticketUpdated'), 'success');
        refreshSlaNotifications();
    });
}

function validAssignment(id, previous = null) {
    const allowed = !id || id === previous || users.some(user => user.id === id && canAssign(user));
    if (!allowed) showToast(t('js.invalidAssignment'), 'error');
    return allowed;
}

function handleFormSubmit(event) {
    event.preventDefault();
    clearErrors();
    if (!validateForm()) {
        event.currentTarget.querySelector('.error')?.focus();
        return;
    }
    const input = id => document.getElementById(id).value.trim();
    const data = {
        subject: input('ticketSubject'), requester: input('ticketRequester'), department: input('ticketDepartment'),
        category: input('ticketCategory'), priority: input('ticketPriority'), status: input('ticketStatus'),
        description: input('ticketDescription'), assignedTo: input('ticketAssignee') || null,
        assetId: input('ticketAsset') || null, teamId: input('ticketTeam') || null, requesterId: input('ticketRequesterRecord') || null,
        catalogId: input('ticketCatalogId') || null
    };
    if (editingTicketId) return updateTicket(editingTicketId, data, closeModal);

    return updateData(() => {
        if (!validAssignment(data.assignedTo)) return;
        const linked = deskTicketLinks(data);
        if (!linked) return;
        const now = new Date().toISOString();
        const counter = ticketCounter() + 1;
        const ticket = {
            ...linked, id: uid(), number: ticketNumber(counter), createdAt: now, updatedAt: now,
            firstResponseAt: data.status === 'open' ? null : now,
            resolvedAt: isCompleted(data) ? now : null, slaCompletion: null, slaAlerts: [],
            assignedName: data.assignedTo ? users.find(user => user.id === data.assignedTo).name : '',
            activities: [{ type: 'created', createdAt: now }], internalNotes: [], solutionNote: ''
        };
        const events = [buildNotification('new', ticket, ticket.subject, now)];
        if (data.assignedTo) {
            ticket.activities.unshift({ type: 'assignment', from: '', to: ticket.assignedName, createdAt: now });
            events.push(buildNotification('assignment', ticket, ticket.assignedName, now));
        }
        if (isCompleted(ticket)) {
            ticket.slaCompletion = freezeSla(ticket);
            events.push(buildNotification('completed', ticket, '', now));
        }
        storeTicketChanges([ticket, ...tickets], events,
            { [COUNTER_KEY]: counter, [DESK_DATA_KEY]: withDeskAudit(deskData, deskTicketAudit(ticket)) });
        closeModal();
        refreshDataViews();
        playMotion(ticketRow(ticket.id), [{ opacity: .35, transform: 'translateY(6px)', backgroundColor: 'var(--color-primary-subtle)' },
            { opacity: 1, transform: 'none', backgroundColor: 'transparent' }], '--motion-chart');
        showToast(t('js.ticketCreated'), 'success');
    });
}

function handleSearch(e) {
    if (!workspaceActive || !e.target.isConnected) return;
    currentFilters.search = e.target.value.trim();
    currentPage = 1;
    renderTicketsTable(true);
}

function clearTicketFilters() {
    currentFilters = { ...DEFAULT_TICKET_FILTERS };
    currentPage = 1;
    for (const key of ['status', 'priority', 'category', 'assignee', 'team']) {
        const control = document.getElementById(key + 'Filter');
        if (control) control.value = currentFilters[key];
    }
    document.getElementById('searchInput').value = '';
    renderTicketsTable(true);
}

function handleFilterChange(e) {
    currentFilters[e.target.id.replace('Filter', '').toLowerCase()] = e.target.value;
    currentPage = 1;
    renderTicketsTable(true);
}

function handleSortChange(e) {
    currentSort = e.target.value;
    renderTicketsTable(true);
}

function getFilteredTickets() {
    let filtered = [...tickets];
    
    if (currentFilters.search) {
        const search = searchText(currentFilters.search);
        filtered = filtered.filter(ticket => ticketMatches(ticket, search));
    }
    
    if (currentFilters.status !== 'all') {
        filtered = filtered.filter(t => t.status === currentFilters.status);
    }
    
    if (currentFilters.priority !== 'all') {
        filtered = filtered.filter(t => t.priority === currentFilters.priority);
    }
    
    if (currentFilters.category !== 'all') {
        filtered = filtered.filter(t => t.category === currentFilters.category);
    }
    if (currentFilters.assignee && currentFilters.assignee !== 'all') {
        if (currentFilters.assignee === 'unassigned') filtered = filtered.filter(t => !t.assignedTo);
        else filtered = filtered.filter(t => 'staff:' + t.assignedTo === currentFilters.assignee);
    }
    if (currentFilters.team !== 'all') filtered = filtered.filter(ticket => ticket.teamId === currentFilters.team);
    
    filtered.sort((a, b) => {
        switch (currentSort) {
            case 'date_asc':
                return new Date(a.createdAt) - new Date(b.createdAt);
            case 'date_desc':
                return new Date(b.createdAt) - new Date(a.createdAt);
            case 'priority_desc':
                return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
            case 'priority_asc':
                return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
            case 'subject_asc':
                return a.subject.localeCompare(b.subject, 'tr');
            case 'subject_desc':
                return b.subject.localeCompare(a.subject, 'tr');
            default:
                return 0;
        }
    });
    
    return filtered;
}

let cancelDashboardCount;
function renderDashboard(animate = false) {
    if (!document.getElementById('totalTicketsValue')) return;
    const total = tickets.length;
    const open = tickets.filter(t => t.status === 'open').length;
    const inProgress = tickets.filter(t => t.status === 'in_progress').length;
    const resolved = tickets.filter(t => t.status === 'resolved').length;
    const closed = tickets.filter(t => t.status === 'closed').length;
    const done = resolved + closed;
    const resolutionRate = total > 0 ? Math.round((done / total) * 100) : 0;

    const count = new Intl.NumberFormat(currentLang);
    const percent = new Intl.NumberFormat(currentLang, { style: 'percent' });
    const compliance = slaCompletionSummary(tickets);
    const stats = [
        ['totalTicketsValue', total], ['openTicketsValue', open], ['inProgressTicketsValue', inProgress],
        ['resolvedTicketsValue', resolved], ['closedTicketsValue', closed],
        ['slaComplianceValue', compliance.rate, value => percent.format(value / 100)],
        ['avgResolutionValue', avgResolutionMs(tickets), formatDuration],
        ['resolutionRateValue', resolutionRate, value => percent.format(value / 100)]
    ].map(([id, value, format = number => count.format(number)]) => [document.getElementById(id), value, format]);
    const summary = document.getElementById('dashboardSummary');
    document.getElementById('dashboardSlaScope').textContent = compliance.completed
        ? t('dashboard.slaScope').replace('{compliant}', count.format(compliance.compliant)).replace('{completed}', count.format(compliance.completed))
        : t('dashboard.slaNoCompleted');
    summary.textContent = t('dashboard.summary').replace('{active}', count.format(total - done)).replace('{done}', count.format(done));
    const date = document.getElementById('dashboardDate');
    date.dateTime = dayKey(Date.now());
    date.textContent = new Intl.DateTimeFormat(currentLang, { dateStyle: 'full', timeZone: settings.timezone }).format();

    function paint(progress) {
        stats.forEach(([node, value, format]) => {
            node.textContent = value === null ? '–' : format(Math.round(value * progress));
        });
    }
    cancelDashboardCount?.();
    stats.forEach(([node, value]) => {
        const previous = node.dataset.statValue;
        node.dataset.statValue = String(value);
        if (!animate && previous !== undefined && previous !== node.dataset.statValue) {
            playMotion(node, [{ color: 'var(--color-accent-text)', transform: 'translateY(-2px)' }, { transform: 'none' }], '--motion-page');
        }
    });
    if (animate && motionAvailable() && !document.getElementById('workspace').hidden) {
        cancelDashboardCount = countUp(paint, () => summary.isConnected);
    } else paint(1);

    const recentTickets = [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
    renderTicketsTableBody(document.getElementById('recentTicketsBody'), recentTickets, false);
    renderCharts();
}

function ticketRow(id) {
    return document.querySelector('[data-ticket-row="' + CSS.escape(id) + '"]');
}

function renderTicketsTable(animate = false) {
    if (!document.getElementById('allTicketsBody')) return;
    const count = Object.keys(DEFAULT_TICKET_FILTERS).filter(key => currentFilters[key] !== DEFAULT_TICKET_FILTERS[key]).length;
    const label = t(count === 1 ? 'filters.activeCountOne' : 'filters.activeCount').replace('{count}', count);
    document.getElementById('ticketFilterCount').textContent = label;
    document.getElementById('clearTicketFilters').disabled = count === 0;
    const filtered = getFilteredTickets();
    const totalPages = Math.ceil(filtered.length / ticketsPerPage);
    
    if (currentPage > totalPages && totalPages > 0) {
        currentPage = totalPages;
    }
    
    const start = (currentPage - 1) * ticketsPerPage;
    const end = start + ticketsPerPage;
    const pageTickets = filtered.slice(start, end);
    
    const table = document.getElementById('allTicketsBody');
    renderTicketsTableBody(table, pageTickets, true);
    if (animate) playMotion(table, [{ opacity: .58 }, { opacity: 1 }], '--motion-hover');
    renderPagination(filtered.length, totalPages);
    updateResultsInfo(filtered.length, tickets.length);
}

const ACTION_ICONS = {
    view: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    delete: '<path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'
};

function recordActions(type, id, label, actions) {
    return actions.map(action => `
        <button type="button" class="action-btn" data-action="${action}-${type}" data-id="${escapeHtml(id)}"
                aria-label="${escapeHtml(t('actions.' + action) + ': ' + label)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${ACTION_ICONS[action]}</svg>
        </button>
    `).join('');
}

function renderTicketsTableBody(tbody, ticketsToRender, showActions) {
    if (!tbody) return;
    if (ticketsToRender.length === 0) {
        const colspan = showActions ? 11 : 7;
        tbody.innerHTML = `
            <tr>
                <td colspan="${colspan}" class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                        <polyline points="14 2 14 8 20 8"/>
                        <line x1="16" y1="13" x2="8" y2="13"/>
                        <line x1="16" y1="17" x2="8" y2="17"/>
                        <polyline points="10 9 9 9 8 9"/>
                    </svg>
                    <h3>${t('js.noTickets')}</h3>
                    <p>${tickets.length === 0 ? t('js.noTicketsEmpty') : t('js.noTicketsFiltered')}</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = ticketsToRender.map(ticket => {
        const sla = showActions ? slaFor(ticket) : null;
        const resAt = resolvedAtOf(ticket);
        return `
        <tr data-ticket-row="${escapeHtml(ticket.id)}">
            <td><button type="button" class="ticket-number" data-action="view-ticket" data-id="${escapeHtml(ticket.id)}">${escapeHtml(ticket.number)}</button></td>
            <td>${escapeHtml(ticket.subject || '')}${ticket.demo ? ` <small class="desk-demo">${t('desk.demo')}</small>` : ''}</td>
            <td>${escapeHtml(ticket.requester || '')}</td>
            ${showActions ? `<td>${escapeHtml(assigneeName(ticket))}</td>` : ''}
            <td><span class="status-badge status-${escapeHtml(ticket.status)}">${escapeHtml(statusLabel(ticket.status))}</span></td>
            <td><span class="priority-badge priority-${escapeHtml(ticket.priority)}">${escapeHtml(priorityLabel(ticket.priority))}</span></td>
            <td><span class="category-tag category-${escapeHtml(ticket.category || 'other')}">${escapeHtml(categoryLabel(ticket.category))}</span></td>
            <td>${formatDate(ticket.createdAt)}</td>
            ${showActions ? `
            <td>${resAt ? formatDate(resAt) : '-'}</td>
            <td><span class="sla-badge sla-${sla.state}" data-sla-ticket="${escapeHtml(ticket.id)}">${sla.label}</span></td>
                <td>
                    <div class="action-buttons">${recordActions('ticket', ticket.id, ticket.subject, ['view', 'edit', 'delete'])}</div>
                </td>
            ` : ''}
        </tr>
    `;
    }).join('');
}

function renderPagination(totalItems, totalPages) {
    const footer = document.getElementById('tableFooter');
    const pagination = document.getElementById('pagination');
    if (!footer || !pagination) return;

    if (totalPages <= 1) {
        footer.style.display = 'none';
        return;
    }
    
    footer.style.display = 'flex';
    
    let html = '';
    html += `<button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} data-action="pagination" data-page-num="${currentPage - 1}" aria-label="Önceki sayfa"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg></button>`;
    
    const maxPages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPages / 2));
    let endPage = Math.min(totalPages, startPage + maxPages - 1);
    
    if (endPage - startPage + 1 < maxPages) {
        startPage = Math.max(1, endPage - maxPages + 1);
    }
    
    if (startPage > 1) {
        html += `<button class="pagination-btn" data-action="pagination" data-page-num="1">1</button>`;
        if (startPage > 2) html += `<span class="pagination-btn" style="cursor:default; border-color:transparent; background:none;">...</span>`;
    }
    
    for (let i = startPage; i <= endPage; i++) {
        html += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" data-action="pagination" data-page-num="${i}">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) html += `<span class="pagination-btn" style="cursor:default; border-color:transparent; background:none;">...</span>`;
        html += `<button class="pagination-btn" data-action="pagination" data-page-num="${totalPages}">${totalPages}</button>`;
    }
    
    html += `<button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} data-action="pagination" data-page-num="${currentPage + 1}" aria-label="Sonraki sayfa"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></button>`;
    
    pagination.innerHTML = html;
}

function setTicketPage(page) {
    const totalPages = Math.max(1, Math.ceil(getFilteredTickets().length / ticketsPerPage));
    currentPage = Math.min(Math.max(1, page), totalPages);
    renderTicketsTable();
}

function updateResultsInfo(filteredCount, totalCount) {
    const info = document.getElementById('resultsInfo');
    if (!info) return;
    if (filteredCount === totalCount) {
        info.textContent = `${totalCount} ${t('js.totalTickets')}`;
    } else {
        info.textContent = `${filteredCount} / ${totalCount} ${t('js.totalTickets')}`;
    }
}

function editTicket(id) {
    const ticket = tickets.find(t => t.id === id);
    if (ticket) openModal(ticket);
}

function activityLabel(activity) {
    const keys = {
        created: 'activity.created', status: 'activity.statusChanged', priority: 'activity.priorityChanged',
        assignment: 'activity.assigned', note: 'activity.noteAdded', resolution: 'activity.resolution',
        edited: 'activity.edited'
    };
    const key = keys[activity.type];
    const label = t(key);
    if (activity.description !== undefined) {
        for (const language of Object.values(I18N)) {
            const original = language[key];
            if (activity.description === original) return label;
            if (!activity.description.startsWith(original + ': ')) continue;
            const value = activity.description.slice(original.length + 2);
            if (activity.type === 'assignment') return label + ' (' + value + ')';
            const status = activity.type === 'status';
            if (!status && activity.type !== 'priority') break;
            const keyFor = status ? statusKey : priority => 'priority.' + priority;
            const values = Object.keys(status ? STATUSES : PRIORITIES);
            const [from, to] = value.split(' → ').map(item => translatedValue(item, keyFor, values));
            if (from && to) return label + ' (' + t(keyFor(from)) + ' → ' + t(keyFor(to)) + ')';
        }
        return activity.description;
    }
    if (!Object.hasOwn(activity, 'to')) return label;
    const format = activity.type === 'status' ? statusLabel : activity.type === 'priority' ? priorityLabel
        : name => name || t('filters.unassigned');
    return label + ' (' + format(activity.from) + ' → ' + format(activity.to) + ')';
}

function openTicketDetail(id) {
    const ticket = tickets.find(item => item.id === id);
    if (!ticket) { showToast(t('js.ticketMissing'), 'info'); return; }
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay drawer-overlay';
    overlay.id = 'ticketDetailOverlay';
    overlay.dataset.id = id;
    overlay.innerHTML = `
        <div class="modal detail-modal ticket-drawer">
            <div class="modal-header">
                <h3 id="tdTitle"></h3>
                <button class="modal-close" id="tdClose" type="button" aria-label="${t('actions.close')}">&times;</button>
            </div>
            <div class="modal-body">
                <div class="detail-grid" id="tdMetadata"></div>
                <div class="ticket-sla" id="tdSla"></div>
                <section class="detail-section"><h4>${t('form.description')}</h4><p class="detail-text" id="tdDescription"></p></section>
                <form id="tdForm">
                    <div class="form-row">
                        <div class="form-group"><label for="tdStatus">${t('form.status')}</label><select id="tdStatus" class="form-select"></select></div>
                        <div class="form-group"><label for="tdPriority">${t('form.priority')}</label><select id="tdPriority" class="form-select"></select></div>
                        <div class="form-group"><label for="tdAssignee">${t('table.assignedTo')}</label><select id="tdAssignee" class="form-select"></select></div>
                    </div>
                    <div class="form-group detail-section">
                        <label for="tdResolution">${t('js.solutionNote')}</label>
                        <textarea id="tdResolution" rows="2" maxlength="4000"></textarea>
                    </div>
                    <button class="btn btn-primary btn-sm" type="submit">${t('actions.saveChanges')}</button>
                </form>
                <section class="detail-section">
                    <h4>${t('js.internalNotes')}</h4>
                    <ul class="notes-list" id="tdNotes"></ul>
                    <form id="tdNoteForm" class="note-form">
                        <label class="visually-hidden" for="tdNote">${t('js.internalNotes')}</label>
                        <textarea id="tdNote" rows="2" required maxlength="4000" placeholder="${t('js.addNotePlaceholder')}"></textarea>
                        <button class="btn btn-primary btn-sm" id="tdAddNote" type="submit">${t('detail.addNote')}</button>
                    </form>
                </section>
                <section class="detail-section"><h4>${t('js.activityHistory')}</h4><ul class="activity-list" id="tdActivity"></ul></section>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" id="tdEdit" type="button">${t('actions.edit')}</button>
                <button class="btn btn-secondary" id="tdClose2" type="button">${t('actions.close')}</button>
            </div>
        </div>`;
    function node(selector) { return overlay.querySelector('#' + selector); }
    let renderedActivities = ticket.activities.length;
    function renderActivity(current) {
        const items = detailList(current.activities, 'activity', activityLabel);
        const added = current.activities.length - renderedActivities;
        if (added > 0 && motionAvailable()) items.slice(0, added).forEach(item => item.classList.add('activity-new'));
        renderedActivities = current.activities.length;
        node('tdActivity').replaceChildren(...items);
    }
    function render(current) {
        node('tdTitle').textContent = current.number + ' — ' + current.subject;
        node('tdDescription').textContent = current.description;
        node('tdStatus').replaceChildren(...Object.keys(STATUSES).map(key => new Option(statusLabel(key), key)));
        node('tdPriority').replaceChildren(...Object.keys(PRIORITIES).map(key => new Option(priorityLabel(key), key)));
        node('tdStatus').value = current.status;
        node('tdPriority').value = current.priority;
        node('tdResolution').value = current.solutionNote;
        populateAssignees(node('tdAssignee'), current);
        node('tdNotes').replaceChildren(...detailList(current.internalNotes, 'note', note => note.text));
        renderActivity(current);
        renderDetailSla(overlay, current);
    }
    render(ticket);
    const close = mountDialog(overlay, 'tdTitle', 'tdClose');
    node('tdClose').addEventListener('click', close);
    node('tdClose2').addEventListener('click', close);
    node('tdEdit').addEventListener('click', () => editTicket(id));
    node('tdForm').addEventListener('submit', event => {
        event.preventDefault();
        updateTicket(id, {
            status: node('tdStatus').value, priority: node('tdPriority').value,
            assignedTo: node('tdAssignee').value || null, solutionNote: node('tdResolution').value.trim()
        }, render);
    });
    node('tdNoteForm').addEventListener('submit', event => {
        event.preventDefault();
        const text = node('tdNote').value.trim();
        if (!text) return;
        updateTicket(id, { internalNote: text }, current => {
            node('tdNote').value = '';
            node('tdNotes').replaceChildren(...detailList(current.internalNotes, 'note', note => note.text));
            node('tdNotes').firstElementChild?.classList.add('activity-new');
            renderActivity(current);
        });
    });
}

function detailList(items, type, labelFor) {
    if (!items.length) {
        const item = document.createElement('li');
        item.textContent = '–';
        return [item];
    }
    return items.map(record => {
        const item = document.createElement('li');
        const time = document.createElement('span');
        time.className = type + '-time';
        time.textContent = record.createdAt ? formatDate(record.createdAt) : '';
        item.append(labelFor(record), time);
        return item;
    });
}

function renderDetailSla(overlay, ticket, now) {
    const sla = slaFor(ticket, now);
    function stageText(stage) {
        if (!stage) return '–';
        if (stage.state === 'breach') return t('js.slaOverdue') + ' ' + formatDuration(-stage.remaining);
        if (stage.pending) return formatDuration(stage.remaining) + ' ' + t('js.slaRemaining');
        return formatDuration(stage.elapsed);
    }
    const rows = [
        [t('table.requester'), ticket.requester], [t('table.department'), ticket.department || '–'],
        [t('table.assignedTo'), assigneeName(ticket)], [t('form.category'), categoryLabel(ticket.category)],
        [t('table.createdAt'), formatDate(ticket.createdAt)], [t('detail.updatedAt'), formatDate(ticket.updatedAt)],
        [t('detail.firstResponse'), formatDate(ticket.firstResponseAt)], [t('table.resolvedAt'), formatDate(resolvedAtOf(ticket))],
        [t('detail.resolution'), isCompleted(ticket) ? formatDuration(sla.resolution.elapsed) : '–'],
        [t('table.sla'), sla.label]
    ];
    if (ticket.teamId) rows.push([t('desk.team'), deskData.teams.find(team => team.id === ticket.teamId)?.name || '–']);
    if (ticket.assetId) rows.push([t('desk.asset'), deskData.assets.find(asset => asset.id === ticket.assetId)?.name || '–']);
    const incidents = deskData.incidents.filter(incident => incident.ticketIds.includes(ticket.id));
    if (incidents.length) rows.push([t('pages.incidents.title'), incidents.map(item => item.code).join(', ')]);
    if (ticket.catalogId) rows.push([t('pages.catalog.title'), t('catalog.' + ticket.catalogId)]);
    overlay.querySelector('#tdMetadata').innerHTML = rows.map(([label, value]) => detailRow(label, value)).join('');
    overlay.querySelector('#tdSla').innerHTML = [[t('detail.responseSla'), sla.firstResponse], [t('detail.resolutionSla'), sla.resolution]]
        .map(([label, stage]) => `<div class="sla-stage">
            <span class="detail-label">${label}</span><strong>${escapeHtml(stageText(stage))}</strong>
            ${stage ? `<progress class="sla-progress ${stage.state}" max="${Math.max(1, stage.limit)}"
                value="${Math.min(stage.limit, stage.elapsed)}" aria-label="${escapeHtml(label)}"></progress>` : ''}
        </div>`).join('');
}

function detailRow(label, value) {
    return '<div class="detail-row"><span class="detail-label">' + escapeHtml(label)
        + '</span><span class="detail-value">' + escapeHtml(value) + '</span></div>';
}

function deleteTicket(id) {
    const ticket = tickets.find(t => t.id === id);
    if (ticket) openDeleteModal(ticket);
}

function formatDate(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (isNaN(date)) return '-';
    const parts = zonedParts(date.getTime(), settings.timezone);
    const pad = value => String(value).padStart(2, '0');
    const day = pad(parts.day), month = pad(parts.month), year = String(parts.year).padStart(4, '0');
    const format = settings.dateFormat;
    const calendarDate = format === 'ISO' ? [year, month, day].join('-')
        : format === 'en-US' ? [month, day, year].join('/') : [day, month, year].join('.');
    return calendarDate + ' ' + pad(parts.hour) + ':' + pad(parts.minute);
}

function truncate(str, length) {
    return str.length > length ? str.substring(0, length) + '...' : str;
}

function escapeHtml(text) {
    return String(text ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    const icons = {
        success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline class="success-check" pathLength="1" points="20 6 9 17 4 12"/></svg>',
        error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
        warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>',
        info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="8"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
    };
    const icon = icons[type] || icons.info;
    toast.innerHTML = `<div class="toast-icon">${icon}</div><div class="toast-message">${escapeHtml(message)}</div><button type="button" class="toast-close" data-action="close-toast" aria-label="${t('actions.close')}">&times;</button><i class="toast-progress" aria-hidden="true"></i>`;
    toast.className = `toast show ${type}`;
    if (type === 'error') playMotion(toast.querySelector('.toast-icon'), [
        { transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }
    ], '--motion-component');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, motionDuration('--toast-duration'));
}

function debounce(fn, delay) {
    let timeoutId;
    return (...args) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
}

function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

const I18N = {
    tr: {
        'login.productTitle': 'BT desteğinizi tek bir yerde yönetin.',
        'login.productDescription': 'Talepleri takip edin, iş yükünü ekibinize dağıtın ve hizmet hedeflerini gün boyunca izleyin.',
        'login.previewTitle': 'DeskFlow ürün önizlemesi',
        'login.preview': 'Örnek veriler',
        'login.previewResolved': 'Talep çözüldü',
        'login.previewVpn': 'VPN bağlantı sorunu',
        'login.previewAccess': 'Paylaşılan klasör erişimi',
        'login.previewMail': 'Outlook eşitleme hatası',
        'login.sla': 'SLA takibi',
        'login.slaMet': 'Hedef karşılandı',
        'login.welcome': 'Tekrar hoş geldiniz',
        'login.instructions': 'DeskFlow çalışma alanına giriş yapın.',
        'login.username': 'Kullanıcı adı',
        'login.password': 'Şifre',
        'login.remember': 'Beni hatırla',
        'login.signIn': 'Giriş yap',
        'login.demo': 'Demo erişimi',
        'login.demoHint': 'Bu tarayıcıda çalışan örnek oturum.',
        'login.showPassword': 'Şifreyi göster',
        'login.hidePassword': 'Şifreyi gizle',
        'login.required': 'Kullanıcı adını ve şifreyi girin.',
        'login.invalid': 'Kullanıcı adı veya şifre hatalı.',
        'login.signingIn': 'Giriş yapılıyor…',
        'login.signedIn': 'Giriş başarılı',
        'login.unavailable': 'Giriş tamamlanamadı. Lütfen tekrar deneyin.',
        'command.title': 'Komut menüsü',
        'command.trigger': 'Komut veya kayıt ara',
        'command.empty': 'Sonuç bulunamadı.',
        'command.page': 'Sayfa',
        'command.action': 'İşlem',
        'command.ticket': 'Destek talebi',
        'command.ticketResults': 'Eşleşen talepleri listele',
        'command.article': 'Makale',
        'command.theme': 'Tema değiştir',
        'command.move': 'Gezin',
        'command.run': 'Aç',
        'aria.collapseNav': 'Menüyü daralt',
        'aria.expandNav': 'Menüyü genişlet',
        'profile.menu': 'Hesap menüsü',
        'profile.account': 'Yönetici hesabı',
        'profile.demo': 'Demo oturumu',
        'profile.signOut': 'Çıkış yap',
        'dashboard.welcome': 'Hoş geldiniz, {name}',
        'dashboard.slaScope': 'Tüm tamamlananlar · {compliant}/{completed} uyumlu',
        'dashboard.slaNoCompleted': 'Tamamlanan talep yok',
        'dashboard.summary': '{active} aktif talep · {done} tamamlanan talep',
        'dashboard.analytics': 'Talep analizi',
        'dashboard.chartScope': 'Trend, kategori ve öncelik grafikleri seçilen dönemi gösterir.',
        'dashboard.viewTickets': 'Tüm talepleri gör',
        'filters.activeCount': '{count} aktif filtre',
        'filters.activeCountOne': '1 aktif filtre',
        'filters.clear': 'Filtreleri temizle',
        'actions.close': 'Kapat',
        'aria.navigation': 'Ana navigasyon',
        'aria.menu': 'Menüyü aç',
        'aria.closeMenu': 'Menüyü kapat',
        'aria.theme': 'Temayı değiştir',
        'aria.ticketSearch': 'Destek taleplerinde ara',
        'aria.articleSearch': 'Bilgi bankasında ara',
        'aria.chartPeriod': 'Grafik dönemi',
        'aria.sort': 'Sıralama seçeneği',
        'placeholder.subject': 'Destek talebi konusu',
        'placeholder.requester': 'Talep eden kişi',
        'placeholder.description': 'Sorunun detaylı açıklaması…',
        'placeholder.articleTitle': 'Makale başlığı',
        'placeholder.tags': 'Virgülle ayrılmış etiketler',
        'placeholder.articleContent': 'Makale içeriği…',
        'placeholder.companyName': 'Şirket adınızı girin',
        'reports.from': 'Başlangıç tarihi',
        'reports.to': 'Bitiş tarihi',
        'reports.invalidRange': 'Bitiş tarihi başlangıç tarihinden önce olamaz.',
        'reports.active': 'Devam eden',
        'reports.completed': 'Tamamlanan',
        'detail.ticketId': 'Talep No',
        'detail.firstResponse': 'İlk Yanıt',
        'detail.updatedAt': 'Güncellenme Tarihi',
        'detail.resolution': 'Çözüm Süresi',
        'detail.responseSla': 'İlk Yanıt SLA',
        'detail.resolutionSla': 'Çözüm SLA',
        'detail.addNote': 'Not Ekle',
        'activity.resolution': 'Çözüm notu değiştirildi',
        'activity.edited': 'Talep bilgileri güncellendi',
        'notifications.completed': 'Talep tamamlandı',
        'notifications.slaWarning': 'SLA ihlali yaklaşıyor',
        'notifications.slaBreach': 'SLA ihlali',
        'notifications.summary': 'Günlük özet · Dünkü yeni talepler',
        'settings.inAppNotifications': 'Uygulama İçi Bildirimler',
        'settings.notifyCompleted': 'Talep tamamlandığında',
        'js.ticketMissing': 'Talep artık mevcut değil.',
        'js.invalidUser': 'Geçerli bir ad ve e-posta adresi girin.',
        'js.invalidAssignment': 'Atama için aktif bir personel seçin.',
        'js.storageError': 'Veriler kaydedilemedi. Tarayıcı depolama alanını kontrol edin.',
        'js.invalidSettings': 'Çalışma günlerini, saat aralıklarını ve SLA hedeflerini kontrol edin.',
        'js.noUsers': 'Personel kaydı yok',
        'staff.admin': 'Yönetici',
        'staff.agent': 'Destek Personeli',
        'staff.viewer': 'Görüntüleyici',
        'staff.active': 'Aktif',
        'staff.inactive': 'Pasif',
        'app.title': 'DeskFlow — IT Service Desk & Ticket Management System',
        'nav.dashboard': 'Dashboard',
        'nav.tickets': 'Destek Talepleri',
        'nav.knowledge': 'Bilgi Bankası',
        'nav.reports': 'Raporlar',
        'nav.settings': 'Ayarlar',
        'lang.label': 'Dil seçimi',
        'lang.tr': 'Türkçe',
        'lang.en': 'English',
        'router.loading': 'Yükleniyor…',
        'router.error': 'Sayfa yüklenemedi',
        'router.errorHint': 'Sayfa dosyası alınırken bir hata oluştu. Lütfen bağlantınızı kontrol edip tekrar deneyin.',
        'router.retry': 'Tekrar Dene',
        'router.dataErrorHint': 'Tarayıcı verileri okunamadı. Mevcut kayıtlar korunuyor.',
        'router.componentError': 'Uygulama başlatılamadı',
        'router.componentErrorHint': 'Ortak bileşenler yüklenemedi. Ayrıntılar için tarayıcı konsolunu kontrol edin.',
        'router.fileProtocolHint': 'DeskFlow’u bir HTTP sunucusu üzerinden açın. Örneğin VS Code Live Server kullanabilirsiniz.',
        'pages.dashboard.title': 'Dashboard',
        'pages.tickets.title': 'Destek Talepleri',
        'pages.knowledge.title': 'Bilgi Bankası',
        'pages.reports.title': 'Raporlar',
        'pages.settings.title': 'Ayarlar',
        'pages.dashboard.recentTickets': 'Son Destek Talepleri',
        'actions.newTicket': 'Yeni Destek Talebi',
        'actions.newArticle': 'Yeni Makale',
        'actions.addUser': 'Kullanıcı Ekle',
        'actions.export': 'Dışa Aktar',
        'actions.exportData': 'Verileri Dışa Aktar (JSON)',
        'actions.importData': 'Verileri İçe Aktar',
        'actions.resetData': 'Tüm Verileri Sıfırla',
        'actions.loadDemoData': 'Demo Verilerini Yükle',
        'actions.cancel': 'İptal',
        'actions.create': 'Oluştur',
        'actions.delete': 'Sil',
        'actions.update': 'Güncelle',
        'actions.save': 'Kaydet',
        'actions.edit': 'Düzenle',
        'actions.view': 'Görüntüle',
        'stats.totalTickets': 'Toplam Destek Talebi',
        'stats.openTickets': 'Açık Talepler',
        'stats.inProgressTickets': 'İşlemde',
        'stats.resolvedTickets': 'Çözülen',
        'stats.closedTickets': 'Kapalı',
        'stats.slaCompliance': 'SLA Uyumu',
        'stats.avgResolution': 'Ort. Çözüm Süresi',
        'stats.resolutionRate': 'Çözüm Oranı',
        'charts.weeklyTickets': 'Destek Talebi Trendi',
        'charts.last7Days': 'Son 7 Gün',
        'charts.last30Days': 'Son 30 Gün',
        'charts.last90Days': 'Son 90 Gün',
        'charts.categoryDistribution': 'Kategori Dağılımı',
        'charts.priorityDistribution': 'Öncelik Dağılımı',
        'charts.noData': 'Veri yok',
        'charts.total': 'Toplam',
        'filters.status': 'Durum filtresi',
        'filters.allStatuses': 'Tüm Durumlar',
        'filters.priority': 'Öncelik filtresi',
        'filters.allPriorities': 'Tüm Öncelikler',
        'filters.category': 'Kategori filtresi',
        'filters.allCategories': 'Tüm Kategoriler',
        'filters.sort': 'Sıralama',
        'filters.allAssignees': 'Tüm Personel',
        'filters.unassigned': 'Atanmamış',
        'sort.dateDesc': 'En Yeni Önce',
        'sort.dateAsc': 'En Eski Önce',
        'sort.priorityDesc': 'Öncelik (Yüksek → Düşük)',
        'sort.priorityAsc': 'Öncelik (Düşük → Yüksek)',
        'sort.subjectAsc': 'Konu (A-Z)',
        'sort.subjectDesc': 'Konu (Z-A)',
        'status.open': 'Açık',
        'status.inProgress': 'İşlemde',
        'status.resolved': 'Çözülen',
        'status.closed': 'Kapalı',
        'priority.low': 'Düşük',
        'priority.medium': 'Orta',
        'priority.high': 'Yüksek',
        'priority.critical': 'Kritik',
        'category.hardware': 'Donanım',
        'category.software': 'Yazılım',
        'category.network': 'Ağ',
        'category.access': 'Erişim',
        'category.other': 'Diğer',
        'table.subject': 'Konu',
        'table.requester': 'Talep Sahibi',
        'table.status': 'Durum',
        'table.priority': 'Öncelik',
        'table.category': 'Kategori',
        'table.createdAt': 'Oluşturulma Tarihi',
        'table.resolvedAt': 'Çözüm Tarihi',
        'table.sla': 'SLA',
        'table.actions': 'İşlemler',
        'table.assignedTo': 'Atanan Personel',
        'table.metric': 'Metrik',
        'table.value': 'Değer',
        'table.target': 'Hedef',
        'table.name': 'Ad Soyad',
        'table.email': 'E-posta',
        'table.role': 'Rol',
        'table.department': 'Departman',
        'kb.allCategories': 'Tüm Kategoriler',
        'kb.troubleshooting': 'Sorun Giderme',
        'kb.howTo': 'Nasıl Yapılır',
        'kb.policies': 'Politikalar',
        'kb.faq': 'SSS',
        'reports.period': 'Rapor dönemi',
        'reports.thisWeek': 'Bu Hafta',
        'reports.thisMonth': 'Bu Ay',
        'reports.thisQuarter': 'Bu Çeyrek',
        'reports.thisYear': 'Bu Yıl',
        'reports.custom': 'Özel Aralık',
        'reports.ticketVolume': 'Talep Hacmi',
        'reports.slaPerformance': 'SLA Performansı',
        'reports.resolutionTimes': 'Çözüm Süreleri',
        'reports.teamWorkload': 'Ekip Yükü',
        'reports.teamBreakdown': 'Personel Bazında Talepler',
        'reports.detailedTable': 'Detaylı Tablo',
        'settings.general': 'Genel',
        'settings.sla': 'SLA Ayarları',
        'settings.notifications': 'Bildirimler',
        'settings.users': 'Kullanıcılar',
        'settings.appearance': 'Görünüm',
        'settings.data': 'Veri Yönetimi',
        'settings.companyInfo': 'Şirket Bilgileri',
        'settings.companyInfoDesc': 'Şirketinizin görünen adını, iletişim bilgilerini ve bölgesel ayarları yapılandırın.',
        'settings.companyName': 'Şirket Adı',
        'settings.companyEmail': 'Destek E-posta',
        'settings.timezone': 'Zaman Dilimi',
        'settings.dateFormat': 'Tarih Formatı',
        'settings.workingHours': 'Çalışma Saatleri',
        'settings.workingHoursDesc': 'Haftalık çalışma takviminizi ayarlayın. Kapalı günlerde saat seçimleri devre dışı kalır.',
        'settings.whDay': 'Gün',
        'settings.whStatus': 'Durum',
        'settings.whStart': 'Başlangıç',
        'settings.whEnd': 'Bitiş',
        'settings.whOpen': 'Açık',
        'settings.whClosed': 'Kapalı',
        'settings.slaPolicies': 'SLA Politikaları',
        'settings.firstResponse': 'İlk Yanıt Süresi (dk)',
        'settings.resolutionTime': 'Çözüm Süresi (saat)',
        'settings.escalationTime': 'Çözüm Uyarısı (geçen saat)',
        'settings.notifyNewTicket': 'Yeni talep oluşturulduğunda',
        'settings.notifyAssignment': 'Talep atandığında',
        'settings.notifyStatusChange': 'Durum değiştiğinde',
        'settings.notifySlaBreach': 'SLA ihlal riski ve ihlal gerçekleştiğinde',
        'settings.notifyDailySummary': 'Günlük özet raporu',
        'settings.teamMembers': 'Ekip Üyeleri',
        'settings.themeSettings': 'Tema Ayarları',
        'settings.defaultTheme': 'Varsayılan Tema',
        'settings.compactMode': 'Kompakt mod (daha az boşluk)',
        'settings.backupRestore': 'Yedekleme ve Geri Yükleme',
        'settings.dangerZone': 'Tehlikeli Bölge',
        'settings.resetWarning': 'Mevcut kayıtlar ve ayarlar kalıcı olarak silinir ve yerlerine demo verileri yüklenir.',
        'settings.demoData': 'Demo Verileri',
        'settings.demoDataHint': 'Örnek kayıtlar mevcut kayıtlarınızın yanına eklenir.',
        'settings.unsavedChanges': 'Kaydedilmemiş değişiklikleriniz var',
        'actions.saveChanges': 'Değişiklikleri Kaydet',
        'actions.resetToDefault': 'Varsayılana Dön',
        'theme.light': 'Açık',
        'theme.dark': 'Koyu',
        'theme.system': 'Sistem',
        'modal.newTicket': 'Yeni Destek Talebi Oluştur',
        'modal.editTicket': 'Destek Talebi Düzenle',
        'modal.newArticle': 'Yeni Makale Oluştur',
        'modal.editArticle': 'Makale Düzenle',
        'modal.deleteTicket': 'Destek Talebi Sil',
        'modal.deleteTitle': 'Kaydı Sil',
        'modal.deleteConfirm': 'Bu kaydı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',
        'modal.deleteArticleConfirm': 'Bu makaleyi silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',
        'modal.deleteUserConfirm': 'Bu kullanıcıyı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',
        'modal.resetDataTitle': 'Tüm Verileri Sıfırla',
        'modal.resetSettingsTitle': 'Ayarları Sıfırla',
        'modal.resetSettingsConfirm': 'Tüm ayarlar varsayılanlara dönecektir. Emin misiniz?',
        'actions.reset': 'Sıfırla',
        'form.subject': 'Konu',
        'form.requester': 'Talep Sahibi',
        'form.category': 'Kategori',
        'form.selectCategory': 'Kategori seçin',
        'form.priority': 'Öncelik',
        'form.selectPriority': 'Öncelik seçin',
        'form.status': 'Durum',
        'form.description': 'Açıklama',
        'form.title': 'Başlık',
        'form.tags': 'Etiketler',
        'form.content': 'İçerik',
        'article.draft': 'Taslak',
        'article.published': 'Yayınlandı',
        'article.archived': 'Arşivlendi',
        'search.placeholder': 'Taleplerde ara…',
        'kb.searchPlaceholder': 'Makale ara...',
        'notifications.title': 'Bildirimler',
        'notifications.markAllRead': 'Tümünü okundu yap',
        'notifications.clear': 'Temizle',
        'notifications.empty': 'Bildirim yok',
        'notifications.newTicket': 'Yeni destek talebi',
        'notifications.statusChanged': 'Durum değişti',
        'notifications.assigned': 'Personel atandı',
        'activity.created': 'Talep oluşturuldu',
        'activity.statusChanged': 'Durum değiştirildi',
        'activity.priorityChanged': 'Öncelik değiştirildi',
        'activity.assigned': 'Personel atandı',
        'activity.noteAdded': 'İç not eklendi',
        'js.required': 'Bu alan zorunludur',
        'js.selectCategory': 'Kategori seçilmelidir',
        'js.selectPriority': 'Öncelik seçilmelidir',
        'js.ticketCreated': 'Destek talebi oluşturuldu',
        'js.ticketUpdated': 'Destek talebi güncellendi',
        'js.ticketDeleted': 'Destek talebi silindi',
        'js.articleCreated': 'Makale oluşturuldu',
        'js.articleUpdated': 'Makale güncellendi',
        'js.articleDeleted': 'Makale silindi',
        'js.userSaved': 'Kullanıcı kaydedildi',
        'js.userDeleted': 'Kullanıcı silindi',
        'js.settingsSaved': 'Ayarlar kaydedildi',
        'js.themeDark': 'Karanlık mod etkinleştirildi',
        'js.themeLight': 'Açık mod etkinleştirildi',
        'js.dataExported': 'Veriler dışa aktarıldı',
        'js.dataImported': 'Veriler içe aktarıldı',
        'js.dataInvalid': 'Geçersiz veri dosyası',
        'js.dataReset': 'Tüm veriler sıfırlandı',
        'js.reportExported': 'Rapor dışa aktarıldı',
        'js.resetConfirm': 'Mevcut veriler silinecek ve demo verileri yüklenecek. Emin misiniz?',
        'js.loadDemoConfirm': 'Güncel örnek talepler, olaylar, personel, ekipler, hizmet talepleri ve varlıklar eklenecek. Mevcut kayıtlarınız ve ayarlarınız korunur.',
        'js.demoLoaded': '{count} örnek kayıt eklendi.',
        'js.demoAlreadyLoaded': 'Bu demo paketi zaten yüklü.',
        'js.userName': 'Ad Soyad',
        'js.addUserTitle': 'Kullanıcı Ekle',
        'js.editUserTitle': 'Kullanıcı Düzenle',
        'js.noTickets': 'Destek talebi bulunamadı',
        'js.noTicketsEmpty': 'Henüz hiç destek talebi oluşturulmamış.',
        'js.noTicketsFiltered': 'Filtrelerinizle eşleşen kayıt yok.',
        'js.subjectTooShort': 'Konu en az 3 karakter olmalıdır.',
        'js.slaRemaining': 'kalan',
        'js.slaOverdue': 'gecikme',
        'js.solutionNote': 'Çözüm Notu',
        'js.internalNotes': 'İç Notlar',
        'js.addNotePlaceholder': 'İç not ekleyin...',
        'js.activityHistory': 'Aktivite Geçmişi',
        'js.noArticles': 'Makale bulunamadı',
        'js.noArticlesText': 'Henüz makale yok. Yeni makale oluşturun.',
        'js.totalTickets': 'Toplam destek talebi',
        'js.slaOk': 'SLA İçinde',
        'js.slaWarning': 'SLA Riski',
        'js.slaBreach': 'SLA İhlali',
        'js.metricTotal': 'Toplam Talep',
        'js.metricResolved': 'Çözülen',
        'js.metricSla': 'SLA Uyumu',
        'js.metricAvg': 'Ort. Çözüm Süresi',
        'js.metricOpen': 'Açık Talep',
        'js.statusOk': 'OK',
        'js.statusRisk': 'Risk',
        'js.dayMon': 'Pazartesi',
        'js.dayTue': 'Salı',
        'js.dayWed': 'Çarşamba',
        'js.dayThu': 'Perşembe',
        'js.dayFri': 'Cuma',
        'js.daySat': 'Cumartesi',
        'js.daySun': 'Pazar',
        'js.unitSec': 's',
        'js.unitMin': 'dk',
        'js.unitHour': 'sa',
        'js.unitDay': 'g',
    },
    en: {
        'login.productTitle': 'Run your service desk from one place.',
        'login.productDescription': 'Track support requests, distribute work across your team, and keep service targets in view.',
        'login.previewTitle': 'DeskFlow product preview',
        'login.preview': 'Sample data',
        'login.previewResolved': 'Ticket resolved',
        'login.previewVpn': 'VPN connection issue',
        'login.previewAccess': 'Shared folder access',
        'login.previewMail': 'Outlook sync error',
        'login.sla': 'SLA tracking',
        'login.slaMet': 'Target met',
        'login.welcome': 'Welcome back',
        'login.instructions': 'Sign in to your DeskFlow workspace.',
        'login.username': 'Username',
        'login.password': 'Password',
        'login.remember': 'Remember me',
        'login.signIn': 'Sign in',
        'login.demo': 'Demo access',
        'login.demoHint': 'A demo session in this browser.',
        'login.showPassword': 'Show password',
        'login.hidePassword': 'Hide password',
        'login.required': 'Enter your username and password.',
        'login.invalid': 'The username or password is incorrect.',
        'login.signingIn': 'Signing in…',
        'login.signedIn': 'Signed in',
        'login.unavailable': 'Could not sign in. Please try again.',
        'command.title': 'Command palette',
        'command.trigger': 'Search commands or records',
        'command.empty': 'No results found.',
        'command.page': 'Page',
        'command.action': 'Action',
        'command.ticket': 'Ticket',
        'command.ticketResults': 'Show matching tickets',
        'command.article': 'Article',
        'command.theme': 'Change theme',
        'command.move': 'Navigate',
        'command.run': 'Open',
        'aria.collapseNav': 'Collapse sidebar',
        'aria.expandNav': 'Expand sidebar',
        'profile.menu': 'Account menu',
        'profile.account': 'Admin Account',
        'profile.demo': 'Demo session',
        'profile.signOut': 'Sign out',
        'dashboard.welcome': 'Welcome, {name}',
        'dashboard.slaScope': 'All completed · {compliant}/{completed} met SLA',
        'dashboard.slaNoCompleted': 'No completed tickets',
        'dashboard.summary': '{active} active · {done} completed',
        'dashboard.analytics': 'Ticket analytics',
        'dashboard.chartScope': 'The selected period applies to trend, category and priority charts.',
        'dashboard.viewTickets': 'View all tickets',
        'filters.activeCount': '{count} active filters',
        'filters.activeCountOne': '1 active filter',
        'filters.clear': 'Clear filters',
        'actions.close': 'Close',
        'aria.navigation': 'Main navigation',
        'aria.menu': 'Open menu',
        'aria.closeMenu': 'Close menu',
        'aria.theme': 'Toggle theme',
        'aria.ticketSearch': 'Search tickets',
        'aria.articleSearch': 'Search the knowledge base',
        'aria.chartPeriod': 'Chart period',
        'aria.sort': 'Sort order',
        'placeholder.subject': 'Ticket subject',
        'placeholder.requester': 'Requester name',
        'placeholder.description': 'Describe the issue…',
        'placeholder.articleTitle': 'Article title',
        'placeholder.tags': 'Comma-separated tags',
        'placeholder.articleContent': 'Article content…',
        'placeholder.companyName': 'Enter your company name',
        'reports.from': 'Start date',
        'reports.to': 'End date',
        'reports.invalidRange': 'The end date must be on or after the start date.',
        'reports.active': 'Active',
        'reports.completed': 'Completed',
        'detail.ticketId': 'Ticket ID',
        'detail.firstResponse': 'First Response',
        'detail.updatedAt': 'Updated At',
        'detail.resolution': 'Resolution Time',
        'detail.responseSla': 'First Response SLA',
        'detail.resolutionSla': 'Resolution SLA',
        'detail.addNote': 'Add Note',
        'activity.resolution': 'Resolution note updated',
        'activity.edited': 'Ticket information updated',
        'notifications.completed': 'Ticket completed',
        'notifications.slaWarning': 'SLA breach approaching',
        'notifications.slaBreach': 'SLA breach',
        'notifications.summary': 'Daily summary · New tickets yesterday',
        'settings.inAppNotifications': 'In-App Notifications',
        'settings.notifyCompleted': 'When a ticket is completed',
        'js.ticketMissing': 'This ticket is no longer available.',
        'js.invalidUser': 'Enter a valid name and email address.',
        'js.invalidAssignment': 'Choose an active staff member for this assignment.',
        'js.storageError': 'Could not save data. Check browser storage.',
        'js.invalidSettings': 'Check working days, time ranges and SLA targets.',
        'js.noUsers': 'No staff records',
        'staff.admin': 'Administrator',
        'staff.agent': 'Agent',
        'staff.viewer': 'Viewer',
        'staff.active': 'Active',
        'staff.inactive': 'Inactive',
        'app.title': 'DeskFlow — IT Service Desk & Ticket Management System',
        'nav.dashboard': 'Dashboard',
        'nav.tickets': 'Support Tickets',
        'nav.knowledge': 'Knowledge Base',
        'nav.reports': 'Reports',
        'nav.settings': 'Settings',
        'lang.label': 'Select language',
        'lang.tr': 'Türkçe',
        'lang.en': 'English',
        'router.loading': 'Loading…',
        'router.error': 'Page could not be loaded',
        'router.errorHint': 'An error occurred while fetching the page file. Please check your connection and try again.',
        'router.retry': 'Retry',
        'router.dataErrorHint': 'Browser data could not be read. Existing records are preserved.',
        'router.componentError': 'Application failed to start',
        'router.componentErrorHint': 'Shared components could not be loaded. Check the browser console for details.',
        'router.fileProtocolHint': 'Open DeskFlow through an HTTP server such as VS Code Live Server.',
        'pages.dashboard.title': 'Dashboard',
        'pages.tickets.title': 'Support Tickets',
        'pages.knowledge.title': 'Knowledge Base',
        'pages.reports.title': 'Reports',
        'pages.settings.title': 'Settings',
        'pages.dashboard.recentTickets': 'Recent Support Tickets',
        'actions.newTicket': 'New Support Ticket',
        'actions.newArticle': 'New Article',
        'actions.addUser': 'Add User',
        'actions.export': 'Export',
        'actions.exportData': 'Export Data (JSON)',
        'actions.importData': 'Import Data',
        'actions.resetData': 'Reset All Data',
        'actions.loadDemoData': 'Load Demo Data',
        'actions.cancel': 'Cancel',
        'actions.create': 'Create',
        'actions.delete': 'Delete',
        'actions.update': 'Update',
        'actions.save': 'Save',
        'actions.edit': 'Edit',
        'actions.view': 'View',
        'stats.totalTickets': 'Total Tickets',
        'stats.openTickets': 'Open Tickets',
        'stats.inProgressTickets': 'In Progress',
        'stats.resolvedTickets': 'Resolved',
        'stats.closedTickets': 'Closed',
        'stats.slaCompliance': 'SLA Compliance',
        'stats.avgResolution': 'Avg. Resolution Time',
        'stats.resolutionRate': 'Resolution Rate',
        'charts.weeklyTickets': 'Ticket Trend',
        'charts.last7Days': 'Last 7 Days',
        'charts.last30Days': 'Last 30 Days',
        'charts.last90Days': 'Last 90 Days',
        'charts.categoryDistribution': 'Category Distribution',
        'charts.priorityDistribution': 'Priority Distribution',
        'charts.noData': 'No data',
        'charts.total': 'Total',
        'filters.status': 'Status filter',
        'filters.allStatuses': 'All Statuses',
        'filters.priority': 'Priority filter',
        'filters.allPriorities': 'All Priorities',
        'filters.category': 'Category filter',
        'filters.allCategories': 'All Categories',
        'filters.sort': 'Sort',
        'filters.allAssignees': 'All Staff',
        'filters.unassigned': 'Unassigned',
        'sort.dateDesc': 'Newest First',
        'sort.dateAsc': 'Oldest First',
        'sort.priorityDesc': 'Priority (High → Low)',
        'sort.priorityAsc': 'Priority (Low → High)',
        'sort.subjectAsc': 'Subject (A-Z)',
        'sort.subjectDesc': 'Subject (Z-A)',
        'status.open': 'Open',
        'status.inProgress': 'In Progress',
        'status.resolved': 'Resolved',
        'status.closed': 'Closed',
        'priority.low': 'Low',
        'priority.medium': 'Medium',
        'priority.high': 'High',
        'priority.critical': 'Critical',
        'category.hardware': 'Hardware',
        'category.software': 'Software',
        'category.network': 'Network',
        'category.access': 'Access',
        'category.other': 'Other',
        'table.subject': 'Subject',
        'table.requester': 'Requester',
        'table.status': 'Status',
        'table.priority': 'Priority',
        'table.category': 'Category',
        'table.createdAt': 'Created At',
        'table.resolvedAt': 'Resolved At',
        'table.sla': 'SLA',
        'table.actions': 'Actions',
        'table.assignedTo': 'Assigned Staff',
        'table.metric': 'Metric',
        'table.value': 'Value',
        'table.target': 'Target',
        'table.name': 'Full Name',
        'table.email': 'Email',
        'table.role': 'Role',
        'table.department': 'Department',
        'kb.allCategories': 'All Categories',
        'kb.troubleshooting': 'Troubleshooting',
        'kb.howTo': 'How To',
        'kb.policies': 'Policies',
        'kb.faq': 'FAQ',
        'reports.period': 'Report period',
        'reports.thisWeek': 'This Week',
        'reports.thisMonth': 'This Month',
        'reports.thisQuarter': 'This Quarter',
        'reports.thisYear': 'This Year',
        'reports.custom': 'Custom Range',
        'reports.ticketVolume': 'Ticket Volume',
        'reports.slaPerformance': 'SLA Performance',
        'reports.resolutionTimes': 'Resolution Times',
        'reports.teamWorkload': 'Team Workload',
        'reports.teamBreakdown': 'Tickets by Assignee',
        'reports.detailedTable': 'Detailed Table',
        'settings.general': 'General',
        'settings.sla': 'SLA Settings',
        'settings.notifications': 'Notifications',
        'settings.users': 'Users',
        'settings.appearance': 'Appearance',
        'settings.data': 'Data Management',
        'settings.companyInfo': 'Company Info',
        'settings.companyInfoDesc': 'Configure your company\'s display name, contact information, and regional settings.',
        'settings.companyName': 'Company Name',
        'settings.companyEmail': 'Support Email',
        'settings.timezone': 'Timezone',
        'settings.dateFormat': 'Date Format',
        'settings.workingHours': 'Working Hours',
        'settings.workingHoursDesc': 'Configure your weekly work schedule. Time selections are disabled for closed days.',
        'settings.whDay': 'Day',
        'settings.whStatus': 'Status',
        'settings.whStart': 'Start',
        'settings.whEnd': 'End',
        'settings.whOpen': 'Open',
        'settings.whClosed': 'Closed',
        'settings.slaPolicies': 'SLA Policies',
        'settings.firstResponse': 'First Response (min)',
        'settings.resolutionTime': 'Resolution Time (hours)',
        'settings.escalationTime': 'Resolution Warning (elapsed hours)',
        'settings.notifyNewTicket': 'When a new ticket is created',
        'settings.notifyAssignment': 'When a ticket is assigned',
        'settings.notifyStatusChange': 'When status changes',
        'settings.notifySlaBreach': 'When an SLA breach approaches or occurs',
        'settings.notifyDailySummary': 'Daily summary report',
        'settings.teamMembers': 'Team Members',
        'settings.themeSettings': 'Theme Settings',
        'settings.defaultTheme': 'Default Theme',
        'settings.compactMode': 'Compact mode (less spacing)',
        'settings.backupRestore': 'Backup & Restore',
        'settings.dangerZone': 'Danger Zone',
        'settings.resetWarning': 'This permanently replaces the current records and preferences with demo data.',
        'settings.demoData': 'Demo Data',
        'settings.demoDataHint': 'Sample records are added alongside your existing data.',
        'settings.unsavedChanges': 'You have unsaved changes',
        'actions.saveChanges': 'Save Changes',
        'actions.resetToDefault': 'Reset to Default',
        'theme.light': 'Light',
        'theme.dark': 'Dark',
        'theme.system': 'System',
        'modal.newTicket': 'Create New Support Ticket',
        'modal.editTicket': 'Edit Support Ticket',
        'modal.newArticle': 'Create New Article',
        'modal.editArticle': 'Edit Article',
        'modal.deleteTicket': 'Delete Support Ticket',
        'modal.deleteTitle': 'Delete Record',
        'modal.deleteConfirm': 'Are you sure you want to delete this record? This cannot be undone.',
        'modal.deleteArticleConfirm': 'Are you sure you want to delete this article? This cannot be undone.',
        'modal.deleteUserConfirm': 'Are you sure you want to delete this user? This cannot be undone.',
        'modal.resetDataTitle': 'Reset All Data',
        'modal.resetSettingsTitle': 'Reset Settings',
        'modal.resetSettingsConfirm': 'All settings will be reset to defaults. Are you sure?',
        'actions.reset': 'Reset',
        'form.subject': 'Subject',
        'form.requester': 'Requester',
        'form.category': 'Category',
        'form.selectCategory': 'Select category',
        'form.priority': 'Priority',
        'form.selectPriority': 'Select priority',
        'form.status': 'Status',
        'form.description': 'Description',
        'form.title': 'Title',
        'form.tags': 'Tags',
        'form.content': 'Content',
        'article.draft': 'Draft',
        'article.published': 'Published',
        'article.archived': 'Archived',
        'search.placeholder': 'Search tickets…',
        'kb.searchPlaceholder': 'Search articles...',
        'notifications.title': 'Notifications',
        'notifications.markAllRead': 'Mark all as read',
        'notifications.clear': 'Clear',
        'notifications.empty': 'No notifications',
        'notifications.newTicket': 'New support ticket',
        'notifications.statusChanged': 'Status changed',
        'notifications.assigned': 'Staff assigned',
        'activity.created': 'Ticket created',
        'activity.statusChanged': 'Status changed',
        'activity.priorityChanged': 'Priority changed',
        'activity.assigned': 'Staff assigned',
        'activity.noteAdded': 'Internal note added',
        'js.required': 'This field is required',
        'js.selectCategory': 'Please select a category',
        'js.selectPriority': 'Please select a priority',
        'js.ticketCreated': 'Ticket created',
        'js.ticketUpdated': 'Ticket updated',
        'js.ticketDeleted': 'Ticket deleted',
        'js.articleCreated': 'Article created',
        'js.articleUpdated': 'Article updated',
        'js.articleDeleted': 'Article deleted',
        'js.userSaved': 'User saved',
        'js.userDeleted': 'User deleted',
        'js.settingsSaved': 'Settings saved',
        'js.themeDark': 'Dark mode enabled',
        'js.themeLight': 'Light mode enabled',
        'js.dataExported': 'Data exported',
        'js.dataImported': 'Data imported',
        'js.dataInvalid': 'Invalid data file',
        'js.dataReset': 'All data reset',
        'js.reportExported': 'Report exported',
        'js.resetConfirm': 'Replace all current records and settings with demo data?',
        'js.loadDemoConfirm': 'Add current sample tickets, incidents, staff, teams, service requests, and assets. Your current records and settings will be kept.',
        'js.demoLoaded': 'Added {count} sample records.',
        'js.demoAlreadyLoaded': 'This sample pack is already loaded.',
        'js.userName': 'Full Name',
        'js.addUserTitle': 'Add User',
        'js.editUserTitle': 'Edit User',
        'js.noTickets': 'No tickets found',
        'js.noTicketsEmpty': 'No tickets created yet.',
        'js.noTicketsFiltered': 'No records match your filters.',
        'js.subjectTooShort': 'Subject must be at least 3 characters.',
        'js.slaRemaining': 'remaining',
        'js.slaOverdue': 'overdue',
        'js.solutionNote': 'Solution Note',
        'js.internalNotes': 'Internal Notes',
        'js.addNotePlaceholder': 'Add an internal note...',
        'js.activityHistory': 'Activity History',
        'js.noArticles': 'No articles found',
        'js.noArticlesText': 'No articles yet. Create a new one.',
        'js.totalTickets': 'support tickets in total',
        'js.slaOk': 'Within SLA',
        'js.slaWarning': 'At Risk',
        'js.slaBreach': 'SLA Breach',
        'js.metricTotal': 'Total Tickets',
        'js.metricResolved': 'Resolved',
        'js.metricSla': 'SLA Compliance',
        'js.metricAvg': 'Avg. Resolution Time',
        'js.metricOpen': 'Open Tickets',
        'js.statusOk': 'OK',
        'js.statusRisk': 'Risk',
        'js.dayMon': 'Monday',
        'js.dayTue': 'Tuesday',
        'js.dayWed': 'Wednesday',
        'js.dayThu': 'Thursday',
        'js.dayFri': 'Friday',
        'js.daySat': 'Saturday',
        'js.daySun': 'Sunday',
        'js.unitSec': 's',
        'js.unitMin': 'm',
        'js.unitHour': 'h',
        'js.unitDay': 'd'
    }
};

function t(key) {
    if (Object.hasOwn(I18N[currentLang], key)) return I18N[currentLang][key];
    return Object.hasOwn(DESK_COPY, key) ? DESK_COPY[key][currentLang === 'en' ? 1 : 0] : key;
}
function statusLabel(status) { return t(statusKey(status)); }
function priorityLabel(priority) { return t('priority.' + priority); }
function categoryLabel(category) { return t('category.' + category); }
function kbLabel(c) { var map = { troubleshooting: 'kb.troubleshooting', howto: 'kb.howTo', policy: 'kb.policies', faq: 'kb.faq' }; return map[c] ? t(map[c]) : c; }
function articleStatusLabel(s) { return t('article.' + s); }

function loadLang() {
    const saved = localStorage.getItem(LANG_KEY)?.replace(/^"|"$/g, '');
    currentLang = saved === 'en' ? 'en' : 'tr';
}
function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.body.dataset.lang = currentLang;
    document.querySelectorAll('#langSelect, #loginLang').forEach(select => { select.value = currentLang; });
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
        if (el.id === 'pageTitle' || el.id === 'dashboardWelcome') return;
        var v = t(el.dataset.i18n);
        if (v && v !== el.dataset.i18n) el.textContent = v;
    });
    for (const [name, attribute] of [['aria', 'aria-label'], ['placeholder', 'placeholder'], ['title', 'title']]) {
        document.querySelectorAll('[data-i18n-' + name + ']').forEach(element => {
            const key = element.getAttribute('data-i18n-' + name);
            const label = name === 'aria' ? key.split(' ').map(t).join(' ') : t(key);
            element.setAttribute(attribute, label);
        });
    }
    var kb = document.getElementById('kbSearch'); if (kb) kb.placeholder = t('kb.searchPlaceholder');
    refreshDeskIdentity();
    setPageTitle();
}
function setPageTitle() {
    const title = document.getElementById('pageTitle');
    const label = t('pages.' + currentPageName + '.title');
    if (!title || title.textContent === label) return;
    title.textContent = label;
    title.getAnimations().forEach(animation => animation.cancel());
    playMotion(title, [{ opacity: .45, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], '--motion-component');
}

const zoneFormatters = new Map();
let businessCalendar;

function zonedParts(at, timezone) {
    if (!zoneFormatters.has(timezone)) {
        zoneFormatters.set(timezone, new Intl.DateTimeFormat('en-GB', {
            timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
        }));
    }
    const parts = Object.fromEntries(zoneFormatters.get(timezone).formatToParts(at)
        .filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
    return parts;
}

function localDay(at, timezone = settings.timezone) {
    const { year, month, day } = zonedParts(at, timezone);
    return new Date(Date.UTC(year, month - 1, day));
}

function instantForWallTime(wall, timezone) {
    function offsetAt(at) {
        const p = zonedParts(at, timezone);
        return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - at;
    }
    const before = wall - offsetAt(wall - DAY_MS);
    const after = wall - offsetAt(wall + DAY_MS);
    if (before === after) return before;
    // Select the first occurrence in an overlap, or move forward through a DST gap.
    return offsetAt(before) === wall - before ? before : after === wall - offsetAt(after) ? after : Math.max(before, after);
}

function businessElapsed(start, end, config = settings) {
    if (end <= start) return 0;
    const key = JSON.stringify([config.timezone, config.workingHours]);
    if (businessCalendar?.key !== key) {
        businessCalendar = { key, intervals: new Map(), hours: new Map(config.workingHours.map(row => [row.day, row])) };
    }
    const { hours, intervals } = businessCalendar;
    const first = localDay(start, config.timezone).getTime();
    const last = localDay(end, config.timezone).getTime();
    let elapsed = 0;
    for (let day = first; day <= last; day += DAY_MS) {
        const row = hours.get(new Date(day).getUTCDay());
        if (!row?.enabled) continue;
        if (!intervals.has(day)) {
            const endpoints = [row.start, row.end].map(time => {
                const [hour, minute] = time.split(':').map(Number);
                return instantForWallTime(day + hour * HOUR_MS + minute * 60000, config.timezone);
            });
            if (intervals.size >= 2048) intervals.delete(intervals.keys().next().value);
            intervals.set(day, endpoints);
        }
        const [opens, closes] = intervals.get(day);
        elapsed += Math.max(0, Math.min(end, closes) - Math.max(start, opens));
    }
    return elapsed;
}

function isCompleted(ticket) {
    return ticket.status === 'resolved' || ticket.status === 'closed';
}

function resolvedAtOf(ticket) {
    return isCompleted(ticket) ? ticket.resolvedAt || ticket.updatedAt || ticket.createdAt : null;
}

function slaStage(timing, pending = false, warningAt = Infinity) {
    if (!timing) return null;
    const { elapsed, limit } = timing;
    const remaining = limit - elapsed;
    const state = remaining < 0 ? 'breach' : pending && elapsed >= warningAt ? 'warning' : 'ok';
    return { elapsed, limit, remaining, state, pending };
}

function calculateSla(ticket, now = Date.now(), config = settings) {
    const policy = config.sla[ticket.priority];
    const completedAt = resolvedAtOf(ticket);
    const start = Date.parse(ticket.createdAt);
    const responseLimit = policy.firstResponse * 60000;
    const resolutionLimit = policy.resolution * HOUR_MS;
    const elapsed = (end, limit) => ({ elapsed: businessElapsed(start, end, config), limit });
    const complete = completedAt && ticket.slaCompletion;
    if (complete) {
        return { firstResponse: slaStage(complete.firstResponse), resolution: slaStage(complete.resolution) };
    }
    const end = completedAt ? Date.parse(completedAt) : now;
    const responseEnd = ticket.firstResponseAt ? Date.parse(ticket.firstResponseAt) : end;
    const firstResponse = ticket.firstResponseAt || !completedAt
        ? slaStage(elapsed(responseEnd, responseLimit), !ticket.firstResponseAt, responseLimit * 0.8)
        : null;
    const warningAt = Math.min(resolutionLimit, policy.escalation * HOUR_MS);
    const resolution = slaStage(elapsed(end, resolutionLimit), !completedAt, warningAt);
    return { firstResponse, resolution };
}

function freezeSla(ticket, config = settings) {
    const { firstResponse, resolution } = calculateSla(ticket, Date.now(), config);
    const timing = stage => stage && { elapsed: stage.elapsed, limit: stage.limit };
    return { firstResponse: timing(firstResponse), resolution: timing(resolution) };
}

function slaFor(ticket, now = Date.now()) {
    const stages = calculateSla(ticket, now);
    const states = [stages.firstResponse?.state, stages.resolution.state];
    const state = states.includes('breach') ? 'breach' : states.includes('warning') ? 'warning' : 'ok';
    const labels = { ok: 'js.slaOk', warning: 'js.slaWarning', breach: 'js.slaBreach' };
    return { ...stages, state, label: t(labels[state]) };
}

function slaCompletionSummary(list) {
    const done = list.filter(isCompleted);
    const compliant = done.filter(ticket => slaFor(ticket).state === 'ok').length;
    return { completed: done.length, compliant, rate: done.length ? Math.round(compliant / done.length * 100) : null };
}

function slaCompliance(list) { return slaCompletionSummary(list).rate; }

function avgResolutionMs(list) {
    const done = list.filter(isCompleted);
    if (!done.length) return null;
    return done.reduce((sum, ticket) => sum + calculateSla(ticket).resolution.elapsed, 0) / done.length;
}

function formatDuration(ms) {
    if (ms === null) return '–';
    const seconds = Math.floor(Math.max(0, ms) / 1000);
    if (seconds < 60) return seconds + t('js.unitSec');
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + t('js.unitMin');
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + t('js.unitHour') + ' ' + (minutes % 60) + t('js.unitMin');
    return Math.floor(hours / 24) + t('js.unitDay') + ' ' + (hours % 24) + t('js.unitHour');
}

function downloadFile(name, content, type) {
    var blob = new Blob([content], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
}
function updateMenuToggle() {
    const button = document.getElementById('menuToggle');
    button.hidden = window.innerWidth > 1024;
    if (button.hidden) closeSidebar();
    syncDeskGroups();
}

/* --- Charts --- */
const CHART_COLORS = ['#3b82f6', '#10b981', '#f97316', '#8b5cf6', '#ef4444', '#06b6d4', '#f59e0b'];
function transitionChartUpdate(viewId, update) {
    const view = document.getElementById(viewId);
    view.querySelectorAll('.chart-snapshot').forEach(copy => copy.remove());
    const originals = motionAvailable() && !lightMotion ? [...view.querySelectorAll('.chart-svg:not([hidden])')] : [];
    const copies = originals.map(svg => {
        const copy = svg.cloneNode(true);
        copy.removeAttribute('id');
        copy.querySelectorAll('defs').forEach(defs => defs.remove());
        copy.classList.add('chart-snapshot');
        copy.setAttribute('aria-hidden', 'true');
        return [svg.parentElement, copy];
    });
    update();
    for (const [parent, copy] of copies) {
        parent.append(copy);
        playMotion(copy, [{ opacity: .7 }, { opacity: 0 }], '--motion-component')?.finished.then(() => copy.remove(), () => copy.remove());
    }
    animateCharts(viewId);
}

function animateCharts(viewId) {
    if (!motionAvailable()) return;
    const view = document.getElementById(viewId);
    if (!view) return;
    const timing = motionTiming('--motion-chart');
    view.querySelectorAll('.chart-svg:not([hidden], .chart-snapshot)').forEach(chart => {
        const bars = chart.querySelectorAll('.chart-bar');
        const segments = chart.querySelectorAll('.chart-segment');
        chart.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
        if (bars.length > 40) chart.animate([{ opacity: .55 }, { opacity: 1 }], timing);
        else bars.forEach(bar => {
            bar.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], timing);
        });
        segments.forEach((segment, index) => {
            segment.animate([{ strokeDasharray: '0 100' }, { strokeDasharray: segment.getAttribute('stroke-dasharray') }],
                { ...timing, delay: index * motionDuration('--motion-micro') * .24, fill: 'backwards' });
        });
        const line = chart.querySelector('.chart-trend');
        if (line) line.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], timing);
        const area = chart.querySelector('.chart-area');
        if (area) area.animate([{ opacity: 0, transform: 'scaleY(.6)' }, { opacity: 1, transform: 'none' }], timing);
    });
}

function setupChartTooltips() {
    const page = document.getElementById('page-container');
    let activePoint;
    let tooltip;
    let bounds;
    let tooltipWidth;
    let pointerFrame;
    function hide() {
        cancelAnimationFrame(pointerFrame);
        tooltip?.classList.remove('show');
        activePoint = null;
    }
    function place(event) {
        if (!activePoint) return;
        const x = Math.min(bounds.width - tooltipWidth - 6, Math.max(6, event.clientX - bounds.left + 10));
        const y = Math.max(6, event.clientY - bounds.top - 37);
        tooltip.style.translate = `${x}px ${y}px`;
    }
    page.addEventListener('pointerover', event => {
        const point = event.target.closest('[data-chart-point]');
        if (!point || point === activePoint) return;
        const container = point.closest('.chart-container');
        if (!container) return;
        hide();
        tooltip = container.querySelector('.chart-tooltip');
        if (!tooltip) {
            tooltip = document.createElement('div');
            tooltip.className = 'chart-tooltip';
            tooltip.setAttribute('aria-hidden', 'true');
            container.appendChild(tooltip);
        }
        activePoint = point;
        tooltip.textContent = point.dataset.chartPoint;
        bounds = container.getBoundingClientRect();
        tooltipWidth = tooltip.offsetWidth;
        place(event);
        tooltip.classList.add('show');
        playMotion(tooltip, [{ opacity: 0, transform: 'translateY(5px) scale(.92)' },
            { opacity: 1, transform: 'none' }], '--motion-hover', '--motion-spring');
        const dot = point.querySelector('.chart-point');
        if (dot) playMotion(dot, [{ opacity: 1, transform: 'scale(1)' }, { opacity: .65, transform: 'scale(1.85)' },
            { opacity: 1, transform: 'scale(1)' }], '--motion-drawer');
    });
    page.addEventListener('pointermove', event => {
        cancelAnimationFrame(pointerFrame);
        if (activePoint?.isConnected) pointerFrame = requestAnimationFrame(() => place(event));
        else hide();
    }, { passive: true });
    page.addEventListener('pointerout', event => {
        if (activePoint && !activePoint.contains(event.relatedTarget)) hide();
    });
    window.addEventListener('scroll', hide, { passive: true });
}

function svgSize(svg) {
    const { width, height } = svg.viewBox.baseVal;
    return { w: width, h: height };
}

function setChartEmpty(svg, empty) {
    const container = svg.parentElement;
    container.querySelector('.chart-tooltip')?.classList.remove('show');
    const messageContainer = container.closest('.dashboard-charts .chart-card') || container;
    let message = messageContainer.querySelector('.chart-empty');
    if (empty && !message) {
        message = document.createElement('p');
        message.className = 'chart-empty';
        message.append(document.createElement('span'));
        messageContainer.append(message);
    }
    if (message) {
        message.hidden = !empty;
        message.firstElementChild.textContent = t('charts.noData');
    }
    svg.hidden = empty;
    if (empty) svg.replaceChildren();
}

function drawBarChart(svgId, labels, values, color, completed = []) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const { w, h } = svgSize(svg);
    const left = 42, right = w - 12, top = 18, bottom = h - 36;
    const height = bottom - top;
    const totals = values.map((value, index) => value + (completed[index] || 0));
    const max = totals.reduce((largest, value) => Math.max(largest, value), 0);
    const hasData = max > 0 || (svgId === 'resolutionChart' && labels.length > 0);
    setChartEmpty(svg, !hasData);
    if (!hasData) return;
    const step = Math.max(1, Math.ceil(max / 4));
    const ceiling = step * Math.max(1, Math.ceil(max / step));
    const width = (right - left) / Math.max(labels.length, 1);
    const labelEvery = Math.max(1, Math.ceil(labels.length / Math.floor((right - left) / 58)));
    const number = new Intl.NumberFormat(currentLang, { maximumFractionDigits: 2 });
    let html = '';
    for (let value = 0; value <= ceiling; value += step) {
        const y = bottom - height * value / ceiling;
        html += `<line x1="${left}" y1="${y}" x2="${right}" y2="${y}" stroke="var(--color-border-strong)"/>
            <text x="${left - 6}" y="${y + 4}" text-anchor="end" font-size="13" fill="var(--color-text-muted)">${number.format(value)}</text>`;
    }
    values.forEach((value, index) => {
        const sum = totals[index];
        const x = left + (index + 0.5) * width;
        const totalHeight = sum * height / ceiling;
        const openHeight = value * height / ceiling;
        const doneHeight = totalHeight - openHeight;
        const barWidth = width * 0.64;
        const title = escapeHtml(labels[index] + ' (' + number.format(sum) + ')');
        if (sum > 0) {
            html += `<g class="chart-bar" style="--chart-baseline:${bottom}px" data-chart-point="${title}">
                <rect x="${x - barWidth / 2}" y="${bottom - openHeight}" width="${barWidth}" height="${openHeight}" rx="2" fill="${color}"/>
                <rect x="${x - barWidth / 2}" y="${bottom - totalHeight}" width="${barWidth}" height="${doneHeight}" rx="2" fill="var(--chart-completed)"/>
                ${svgId === 'weeklyChart' ? `<circle class="chart-point" cx="${x}" cy="${bottom - totalHeight}" r="2.6"/>` : ''}
                </g>`;
            if (width >= 28) html += `<text x="${x}" y="${bottom - totalHeight - 4}" text-anchor="middle" font-size="13" fill="var(--color-text-secondary)">${number.format(sum)}</text>`;
        }
        if (index % labelEvery === 0) {
            html += `<text x="${x}" y="${bottom + 19}" text-anchor="middle" font-size="13" fill="var(--color-text-muted)"><title>${escapeHtml(labels[index])}</title>${escapeHtml(truncate(labels[index], 12))}</text>`;
        }
    });
    if (svgId === 'weeklyChart' && totals.length > 1) {
        const points = totals.map((value, index) => (left + (index + .5) * width) + ',' + (bottom - height * value / ceiling));
        html = `<defs><linearGradient id="weekly-trend-fill" x2="0" y2="100%"><stop stop-color="var(--color-primary)" stop-opacity=".28"/><stop offset="1" stop-color="var(--color-primary)" stop-opacity="0"/></linearGradient></defs>
            <polygon class="chart-area" points="${(left + .5 * width)},${bottom} ${points.join(' ')} ${(right - .5 * width)},${bottom}" fill="url(#weekly-trend-fill)"/>` + html;
        html += `<polyline class="chart-trend" points="${points.join(' ')}" pathLength="1" fill="none" stroke="var(--color-accent-text)"
            stroke-dasharray="1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".88"/>`;
    }
    svg.innerHTML = html;
}
function drawPieChart(svgId, entries, legendId) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const legend = document.getElementById(legendId);
    const segments = entries
        .map((entry, index) => ({ ...entry, color: entry.color || CHART_COLORS[index % CHART_COLORS.length] }))
        .filter(entry => entry.value > 0);
    const total = segments.reduce((sum, entry) => sum + entry.value, 0);
    setChartEmpty(svg, !total);
    if (legend) {
        legend.hidden = !total;
        legend.innerHTML = segments.map(entry => `
            <span class="legend-item"><span class="legend-color" style="background:${entry.color}"></span>
                ${escapeHtml(entry.label)}: ${entry.value}</span>`).join('');
    }
    if (!total) return;

    const { w, h } = svgSize(svg);
    const cx = w / 2;
    const cy = h / 2;
    const outer = Math.min(w, h) / 2 - 12;
    const thickness = outer * 0.36;
    // The stroke is centered on the ring, keeping its outer edge inside the viewBox.
    const radius = outer - thickness / 2;
    let offset = 0;
    const arcs = segments.map(entry => {
        const length = entry.value / total * 100;
        const markup = `<circle class="chart-segment" data-chart-point="${escapeHtml(entry.label + ': ' + entry.value)}" cx="${cx}" cy="${cy}" r="${radius}" pathLength="100" fill="none"
            stroke="${entry.color}" stroke-width="${thickness}" style="--segment-width:${thickness}px" stroke-dasharray="${length} ${100 - length}"
            stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})"/>`;
        offset += length;
        return markup;
    }).join('');
    svg.innerHTML = arcs + `
        <text x="${cx}" y="${cy}" text-anchor="middle" font-size="25" font-weight="700" fill="var(--color-text-primary)">${total}</text>
        <text x="${cx}" y="${cy + 21}" text-anchor="middle" font-size="13" fill="var(--color-text-muted)">${t('charts.total')}</text>`;
}

function dayKey(at, timezone = settings.timezone) {
    return localDay(at, timezone).toISOString().slice(0, 10);
}

function chartDay(key) {
    return new Date(key + 'T00:00:00Z').toLocaleDateString(currentLang, {
        day: '2-digit', month: '2-digit', timeZone: 'UTC'
    });
}

function trendBuckets(days, now = Date.now()) {
    const end = localDay(now).getTime();
    const start = end - (days - 1) * DAY_MS;
    const bucketSize = Math.ceil(days / 14);
    const count = Math.ceil(days / bucketSize);
    const labels = Array.from({ length: count }, (_, index) =>
        chartDay(new Date(start + index * bucketSize * DAY_MS).toISOString().slice(0, 10)));
    const values = new Array(count).fill(0);
    const list = tickets.filter(ticket => {
        const offset = (localDay(Date.parse(ticket.createdAt)).getTime() - start) / DAY_MS;
        if (offset < 0 || offset >= days) return false;
        values[Math.floor(offset / bucketSize)]++;
        return true;
    });
    return { labels, values, list };
}

function renderCharts() {
    const period = document.getElementById('chartPeriod');
    if (!period) return;
    const { labels, values, list } = trendBuckets(Number(period.value) || 30);
    drawBarChart('weeklyChart', labels, values, 'var(--chart-primary)');
    function entries(keys, label, field) {
        return Object.keys(keys).map(key => ({
            label: label(key), value: list.filter(ticket => ticket[field] === key).length
        }));
    }
    drawPieChart('categoryChart', entries(CATEGORIES, categoryLabel, 'category'), 'categoryLegend');
    const priorityColors = ['var(--chart-completed)', 'var(--chart-primary)', 'var(--chart-warning)', 'var(--chart-danger)'];
    const priorities = entries(PRIORITIES, priorityLabel, 'priority').map((entry, index) => ({ ...entry, color: priorityColors[index] }));
    drawPieChart('priorityChart', priorities, 'priorityLegend');
}

/* --- Knowledge base --- */
function sampleArticles() {
    return [
            { id: uid(), title: 'Outlook senkronizasyon hatası çözümü', category: 'troubleshooting', tags: 'outlook, e-posta', status: 'published', content: 'Outlook masaüstü uygulamasında gönderilen e-postalar Sent Items klasörüne düşmüyorsa profili yeniden oluşturun, OST dosyasını onarın ve Exchange bağlantısını kontrol edin.', createdAt: '2026-11-18T09:00:00.000Z', updatedAt: '2026-11-18T09:00:00.000Z' },
            { id: uid(), title: 'VPN bağlantısı nasıl kurulur?', category: 'howto', tags: 'vpn, uzaktan çalışma', status: 'published', content: 'Şirket VPN istemcisini açın, kullanıcı adınızı girin, MFA onayını tamamlayın ve bağlan butonuna basın. Hata alırsanız şifre süresi ve MFA cihazını kontrol edin.', createdAt: '2026-11-17T10:00:00.000Z', updatedAt: '2026-11-19T10:00:00.000Z' },
            { id: uid(), title: 'Bilgi güvenliği politikası özeti', category: 'policy', tags: 'güvenlik, politika', status: 'published', content: 'Parolalar en az 12 karakter olmalı, MFA tüm hesaplarda zorunludur. Şirket verileri kişisel cihazlarda saklanamaz, şüpheli e-postalar bildirilmelidir.', createdAt: '2026-11-10T08:00:00.000Z', updatedAt: '2026-11-10T08:00:00.000Z' },
            { id: uid(), title: 'Şifremi unuttum, ne yapmalıyım?', category: 'faq', tags: 'şifre, hesap', status: 'published', content: 'Giriş ekranındaki "Şifremi unuttum" bağlantısından e-posta adresinize sıfırlama bağlantısı gönderilir. Bağlantı 30 dakika geçerlidir.', createdAt: '2026-11-12T13:00:00.000Z', updatedAt: '2026-11-12T13:00:00.000Z' }
        ];
}

function storeArticles(next) {
    persistData({ [ARTICLES_KEY]: next });
    articles = next;
    renderArticles();
}
function getFilteredArticles() {
    return articles.filter(function (a) {
        if (kbCategory !== 'all' && a.category !== kbCategory) return false;
        if (!kbSearchVal) return true;
        const tags = Array.isArray(a.tags) ? a.tags.join(' ') : a.tags;
        const hay = [a.title, a.content, tags].join(' ').toLowerCase();
        return hay.indexOf(kbSearchVal) !== -1;
    });
}

function renderArticleTags(article) {
    const values = typeof article.tags === 'string' ? article.tags.split(',') : (article.tags || []);
    const tags = values.map(tag => String(tag).trim()).filter(Boolean);
    return tags.length ? `<div class="article-tags">${tags.map(tag =>
        `<span class="article-tag">${escapeHtml(tag)}</span>`).join('')}</div>` : '';
}

function renderArticles(animate = false) {
    var grid = document.getElementById('articlesGrid'); if (!grid) return;
    var list = getFilteredArticles();
    if (!list.length) {
        grid.innerHTML = '<div class="empty-state"><h3>' + t('js.noArticles') + '</h3><p>' + t('js.noArticlesText') + '</p></div>';
        if (animate) playMotion(grid, [{ opacity: .65 }, { opacity: 1 }], '--motion-hover');
        return;
    }
    grid.innerHTML = list.map(function (a) {
        return '<article class="article-card">'
            + '<div class="article-header"><span class="article-category ' + escapeHtml(a.category || '') + '">' + escapeHtml(kbLabel(a.category)) + '</span><span class="article-status ' + escapeHtml(a.status || '') + '">' + escapeHtml(articleStatusLabel(a.status)) + '</span></div>'
            + '<h3 class="article-title">' + escapeHtml(a.title || '') + '</h3>'
            + '<p class="article-excerpt">' + escapeHtml(truncate(a.content || '', 160)) + '</p>'
            + renderArticleTags(a)
            + '<div class="article-footer"><span>' + formatDate(a.updatedAt || a.createdAt) + '</span><span class="action-buttons">' + recordActions('article', a.id, a.title, ['view', 'edit', 'delete'])
            + '</span></div></article>';
    }).join('');
    if (animate) playMotion(grid, [{ opacity: .65 }, { opacity: 1 }], '--motion-hover');
}
function openArticleModal(article) {
    var modal = document.getElementById('articleModal'); if (!modal) return;
    var form = document.getElementById('articleForm'); if (form) form.reset();
    clearErrors();
    document.getElementById('articleModalTitle').textContent = article ? t('modal.editArticle') : t('modal.newArticle');
    document.getElementById('articleSubmitText').textContent = article ? t('actions.update') : t('actions.create');
    if (article) {
        document.getElementById('articleId').value = article.id;
        document.getElementById('articleTitle').value = article.title || '';
        document.getElementById('articleCategory').value = article.category || '';
        document.getElementById('articleTags').value = typeof article.tags === 'string' ? article.tags : (article.tags || []).join(', ');
        document.getElementById('articleContent').value = article.content || '';
        document.getElementById('articleStatus').value = article.status || 'draft';
    } else {
        document.getElementById('articleId').value = '';
        document.getElementById('articleStatus').value = 'published';
    }
    showModal(modal, document.getElementById('articleTitle'), () => { editingArticleId = null; });
    editingArticleId = article?.id || null;
}

function closeArticleModal() {
    if (activeModal?.overlay.id === 'articleModal') activeModal.close();
}

function handleArticleSubmit(event) {
    event.preventDefault();
    clearErrors();
    const input = id => document.getElementById(id).value.trim();
    let valid = true;
    for (const [id, error, message] of [
        ['articleTitle', 'titleError', 'js.required'], ['articleContent', 'contentError', 'js.required'],
        ['articleCategory', 'articleCategoryError', 'js.selectCategory']
    ]) {
        if (!input(id)) {
            const field = document.getElementById(id);
            field.classList.add('error');
            field.setAttribute('aria-invalid', 'true');
            document.getElementById(error).textContent = t(message);
            valid = false;
        }
    }
    if (!valid) { event.currentTarget.querySelector('.error')?.focus(); return; }
    const data = {
        title: input('articleTitle'), category: input('articleCategory'), tags: input('articleTags'),
        content: input('articleContent'), status: input('articleStatus')
    };
    const id = editingArticleId;
    updateData(() => {
        const previous = id && articles.find(article => article.id === id);
        if (id && !previous) return;
        const updatedAt = new Date(Math.max(Date.now(), Date.parse(previous?.updatedAt) || 0)).toISOString();
        const article = { id: id || uid(), ...data, createdAt: previous?.createdAt || updatedAt, updatedAt };
        storeArticles(previous ? articles.map(item => item.id === id ? article : item) : [article, ...articles]);
        closeArticleModal();
        showToast(t(previous ? 'js.articleUpdated' : 'js.articleCreated'), 'success');
    });
}
function editArticle(id) { var a = articles.find(function (x) { return x.id === id; }); if (a) openArticleModal(a); }

function openArticleDetail(id) {
    const article = articles.find(item => item.id === id);
    if (!article) return;
    const overlay = document.createElement('div');
    const updatedAt = article.updatedAt || article.createdAt;
    overlay.className = 'modal-overlay';
    overlay.id = 'articleDetailOverlay';
    overlay.innerHTML = `
        <div class="modal detail-modal article-detail-modal">
            <div class="modal-header">
                <h3 id="adTitle">${escapeHtml(article.title)}</h3>
                <button type="button" class="modal-close" id="adClose" aria-label="${escapeHtml(t('actions.close'))}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
                </button>
            </div>
            <div class="modal-body article-detail-body">
                <dl class="article-detail-meta">
                    <div class="detail-row"><dt class="detail-label">${t('form.category')}</dt><dd class="detail-value">${escapeHtml(kbLabel(article.category))}</dd></div>
                    <div class="detail-row"><dt class="detail-label">${t('form.status')}</dt><dd class="detail-value">${escapeHtml(articleStatusLabel(article.status))}</dd></div>
                </dl>
                ${renderArticleTags(article)}
                <div class="detail-text">${escapeHtml(article.content)}</div>
                <time class="article-updated" datetime="${escapeHtml(updatedAt)}">${formatDate(updatedAt)}</time>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="adClose2">${t('actions.close')}</button>
                <button type="button" class="btn btn-primary" id="adEdit">${t('actions.edit')}</button>
            </div>
        </div>`;
    const close = mountDialog(overlay, 'adTitle', 'adClose');
    document.getElementById('adClose').addEventListener('click', close);
    document.getElementById('adClose2').addEventListener('click', close);
    document.getElementById('adEdit').addEventListener('click', () => editArticle(id));
}
function deleteArticle(id) {
    var article = articles.find(function (a) { return a.id === id; });
    if (!article) return;
    showConfirmModal({
        title: t('modal.deleteTitle'),
        message: t('modal.deleteArticleConfirm'),
        info: article.title,
        confirmText: t('actions.delete'),
        onConfirm: () => updateData(() => {
            storeArticles(articles.filter(item => item.id !== id));
            showToast(t('js.articleDeleted'), 'success');
        })
    });
}

/* --- Reports --- */
function periodTickets() {
    const period = document.getElementById('reportPeriod').value;
    const today = localDay(Date.now());
    let start = '', end = dayKey(Date.now());
    const from = document.getElementById('reportFrom');
    const to = document.getElementById('reportTo');
    if (period === 'custom') {
        start = from.value;
        end = to.value;
    } else {
        if (period === 'week') today.setUTCDate(today.getUTCDate() - (today.getUTCDay() + 6) % 7);
        if (period === 'month') today.setUTCDate(1);
        if (period === 'quarter') today.setUTCMonth(Math.floor(today.getUTCMonth() / 3) * 3, 1);
        if (period === 'year') today.setUTCMonth(0, 1);
        start = today.toISOString().slice(0, 10);
    }
    const invalid = Boolean(start && end && start > end);
    to.setAttribute('aria-invalid', String(invalid));
    document.getElementById('reportRangeError').hidden = !invalid;
    document.getElementById('exportReportBtn').disabled = invalid;
    if (invalid) return [];
    return tickets.filter(ticket => {
        const day = dayKey(Date.parse(ticket.createdAt));
        return (!start || day >= start) && (!end || day <= end);
    });
}

function teamWorkload(list) {
    const workload = new Map();
    for (const ticket of list) {
        const key = ticket.assignedTo;
        if (!workload.has(key)) workload.set(key, { name: assigneeName(ticket), open: 0, completed: 0 });
        workload.get(key)[isCompleted(ticket) ? 'completed' : 'open']++;
    }
    return [...workload.values()].sort((a, b) => b.open - a.open || b.completed - a.completed);
}

function renderReports() {
    if (!document.getElementById('reportPeriod')) return;
    const list = periodTickets();
    const byDay = new Map();
    const seen = { ok: 0, warning: 0, breach: 0 };
    for (const ticket of list) {
        const day = dayKey(Date.parse(ticket.createdAt));
        byDay.set(day, (byDay.get(day) || 0) + 1);
        seen[slaFor(ticket).state]++;
    }
    const days = [...byDay.keys()].sort();
    drawBarChart('volumeChart', days.map(chartDay), days.map(day => byDay.get(day)), 'var(--chart-primary)');
    drawPieChart('slaChart', [
        { label: t('js.slaOk'), value: seen.ok, color: 'var(--chart-completed)' },
        { label: t('js.slaWarning'), value: seen.warning, color: 'var(--chart-warning)' },
        { label: t('js.slaBreach'), value: seen.breach, color: 'var(--chart-danger)' }
    ], 'slaLegend');
    const resolved = Object.keys(CATEGORIES).map(category => ({
        category, average: avgResolutionMs(list.filter(ticket => ticket.category === category))
    })).filter(entry => entry.average !== null);
    drawBarChart('resolutionChart', resolved.map(entry => categoryLabel(entry.category)),
        resolved.map(entry => Math.round(entry.average / HOUR_MS * 100) / 100), 'var(--chart-warning)');

    const workload = teamWorkload(list);
    drawBarChart('workloadChart', workload.map(item => item.name), workload.map(item => item.open),
        'var(--chart-primary)', workload.map(item => item.completed));
    document.getElementById('workloadBody').innerHTML = workload.map(item =>
        '<tr><td>' + escapeHtml(item.name) + '</td><td>' + item.open + '</td><td>' + item.completed + '</td></tr>').join('');
    document.getElementById('workloadTable').hidden = !workload.length;
    document.getElementById('workloadLegend').hidden = !workload.length;

    const body = document.getElementById('reportDetailsBody');
    const compliance = slaCompliance(list);
    const average = avgResolutionMs(list);
    const done = list.filter(isCompleted).length;
    function row(metric, value, target = '–', ok = null) {
        const badge = ok === null ? '–' : '<span class="sla-badge ' + (ok ? 'sla-ok' : 'sla-warning') + '">'
            + t(ok ? 'js.statusOk' : 'js.statusRisk') + '</span>';
        return '<tr><td>' + escapeHtml(t(metric)) + '</td><td>' + escapeHtml(value) + '</td><td>'
            + escapeHtml(target) + '</td><td>' + badge + '</td></tr>';
    }
    body.innerHTML = row('js.metricTotal', list.length)
        + row('js.metricResolved', done)
        + row('js.metricOpen', list.length - done)
        + row('js.metricSla', compliance === null ? '–' : compliance + '%', '90%', compliance === null ? null : compliance >= 90)
        + row('js.metricAvg', formatDuration(average), formatDuration(24 * HOUR_MS), average === null ? null : average <= 24 * HOUR_MS);
}

function csvCell(value) {
    let text = String(value ?? '');
    if (/^[\t\r\n]|^[\s\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]*[=+@\-＝＋－＠]/u.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
}

function exportReport() {
    const list = periodTickets();
    if (document.getElementById('exportReportBtn').disabled) return;
    const headings = ['detail.ticketId', 'table.subject', 'table.requester', 'table.department', 'table.assignedTo',
        'form.category', 'form.priority', 'form.status', 'table.createdAt', 'table.resolvedAt', 'detail.resolution', 'table.sla'];
    const rows = [headings.map(t)];
    for (const ticket of list) {
        const sla = slaFor(ticket);
        rows.push([ticket.number, ticket.subject, ticket.requester, ticket.department, assigneeName(ticket),
            categoryLabel(ticket.category), priorityLabel(ticket.priority), statusLabel(ticket.status),
            formatDate(ticket.createdAt), formatDate(resolvedAtOf(ticket)),
            formatDuration(isCompleted(ticket) ? sla.resolution.elapsed : null), sla.label]);
    }
    downloadFile('deskflow-report.csv', '\uFEFF' + rows.map(row => row.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
    showToast(t('js.reportExported'), 'success');
}

/* --- Settings --- */
function switchSettingsSection(name) {
    document.querySelectorAll('.settings-nav-item').forEach(tab => {
        const active = tab.dataset.section === name;
        tab.classList.toggle('active', active);
        if (active) tab.setAttribute('aria-current', 'true');
        else tab.removeAttribute('aria-current');
    });
    document.querySelectorAll('.settings-section').forEach(function (el) { el.classList.toggle('active', el.id === name + 'Section'); });
}
function applyAppearance() {
    document.body.dataset.density = settings.compactMode ? 'compact' : 'comfortable';
}
function renderWorkingHours() {
    const grid = document.getElementById('workingHoursGrid');
    if (!grid) return;
    const days = ['js.daySun', 'js.dayMon', 'js.dayTue', 'js.dayWed', 'js.dayThu', 'js.dayFri', 'js.daySat'];
    const headings = ['settings.whDay', 'settings.whStatus', 'settings.whStart', 'settings.whEnd'];
    const header = headings.map(key => `<span data-i18n="${key}">${t(key)}</span>`).join('');
    const rows = settings.workingHours.map(({ day, enabled, start, end }) => {
        const dayKey = days[day];
        const times = [['start', 'settings.whStart', start], ['end', 'settings.whEnd', end]]
            .map(([field, key, value]) => `
                <div>
                    <span class="wh-time-label" data-i18n="${key}">${t(key)}</span>
                    <input type="time" class="wh-time-input" data-i18n-aria="${dayKey} ${key}"
                           data-field="${field}" value="${escapeHtml(value)}" ${enabled ? '' : 'disabled'}>
                </div>
            `).join('');
        return `
            <div class="wh-row${enabled ? '' : ' disabled'}" data-day="${day}">
                <span class="wh-cell-day" data-i18n="${dayKey}">${t(dayKey)}</span>
                <label class="wh-toggle">
                    <input type="checkbox" data-i18n-aria="${dayKey}" data-field="enabled" ${enabled ? 'checked' : ''}>
                    <span class="toggle-track" aria-hidden="true"></span>
                    <span class="toggle-labels" aria-hidden="true">
                        <span class="toggle-label-text active" data-i18n="settings.whOpen">${t('settings.whOpen')}</span>
                        <span class="toggle-label-text inactive" data-i18n="settings.whClosed">${t('settings.whClosed')}</span>
                    </span>
                </label>
                ${times}
            </div>`;
    }).join('');
    grid.innerHTML = '<div class="wh-header" aria-hidden="true">' + header + '</div>' + rows;
}
function renderSlaPolicies() {
    var body = document.getElementById('slaPoliciesBody'); if (!body) return;
    body.innerHTML = ['critical', 'high', 'medium', 'low'].map(function (p) {
        var pol = settings.sla[p] || DEFAULT_SLA[p];
        return '<tr><td><span class="sla-priority ' + p + '" data-i18n="priority.' + p + '">' + priorityLabel(p) + '</span></td>'
            + '<td><input type="number" min="0" step="any" class="sla-input" data-i18n-aria="priority.' + p + ' settings.firstResponse" data-priority="' + p + '" data-field="firstResponse" value="' + pol.firstResponse + '"></td>'
            + '<td><input type="number" min="0" step="any" class="sla-input" data-i18n-aria="priority.' + p + ' settings.resolutionTime" data-priority="' + p + '" data-field="resolution" value="' + pol.resolution + '"></td>'
            + '<td><input type="number" min="0" step="any" class="sla-input" data-i18n-aria="priority.' + p + ' settings.escalationTime" data-priority="' + p + '" data-field="escalation" value="' + pol.escalation + '"></td>'
            + '</tr>';
    }).join('');
}
function renderSettings() {
    function setVal(id, val) { var el = document.getElementById(id); if (el && document.activeElement !== el) el.value = val == null ? '' : val; }
    setVal('companyName', settings.companyName);
    setVal('companyEmail', settings.companyEmail);
    setVal('timezone', settings.timezone);
    setVal('dateFormat', settings.dateFormat);
    setVal('defaultTheme', settings.defaultTheme || 'light');
    Object.keys(DEFAULT_SETTINGS.notifications).forEach(function (id) {
        var el = document.getElementById(id); if (el) el.checked = !!(settings.notifications && settings.notifications[id]);
    });
    var cm = document.getElementById('compactMode'); if (cm) cm.checked = !!settings.compactMode;
    renderWorkingHours();
    renderSlaPolicies();
    applyTranslations();
    renderUsers();
}
let settingsChanged = false;

function bindSettingsEvents() {
    const view = document.getElementById('settingsView');
    view.addEventListener('input', event => {
        const input = event.target;
        if (!input.matches('input:not([type="file"]), select')) return;
        if (input.matches('.wh-row input[type="checkbox"]')) {
            const row = input.closest('.wh-row');
            row.classList.toggle('disabled', !input.checked);
            row.querySelectorAll('input[type="time"]').forEach(time => { time.disabled = !input.checked; });
        }
        settingsChanged = true;
        document.getElementById('unsavedChangesIndicator').hidden = false;
    });
    document.getElementById('saveSettingsBtn').addEventListener('click', saveAllSettings);
    document.getElementById('resetSettingsBtn').addEventListener('click', resetSettingsToDefault);
}

function clearSettingsChanged() {
    settingsChanged = false;
    const indicator = document.getElementById('unsavedChangesIndicator');
    if (indicator) indicator.hidden = true;
}

function saveAllSettings() {
    const el = id => document.getElementById(id);
    const workingHours = [...document.querySelectorAll('.wh-row')].map(row => ({
        day: Number(row.dataset.day),
        enabled: row.querySelector('[data-field="enabled"]').checked,
        start: row.querySelector('[data-field="start"]').value || (!row.querySelector('[data-field="enabled"]').checked ? '09:00' : ''),
        end: row.querySelector('[data-field="end"]').value || (!row.querySelector('[data-field="enabled"]').checked ? '18:00' : '')
    }));
    const sla = structuredClone(DEFAULT_SLA);
    document.querySelectorAll('.sla-input').forEach(input => { sla[input.dataset.priority][input.dataset.field] = input.valueAsNumber; });
    const notificationPrefs = Object.fromEntries(Object.keys(DEFAULT_SETTINGS.notifications).map(id => [id, el(id).checked]));
    let next;
    try {
        next = normalizeSettings({
            companyName: el('companyName').value.trim(), companyEmail: el('companyEmail').value.trim(),
            timezone: el('timezone').value, dateFormat: el('dateFormat').value,
            defaultTheme: el('defaultTheme').value, compactMode: el('compactMode').checked,
            workingHours, sla, notifications: notificationPrefs
        });
    } catch {
        showToast(t('js.invalidSettings'), 'error');
        return;
    }
    updateData(() => {
        const nextDesk = withDeskAudit(deskData, [deskAuditEvent('settings', 'settings')]);
        persistData({ [SETTINGS_KEY]: next, [THEME_KEY]: next.defaultTheme, [DESK_DATA_KEY]: nextDesk });
        deskData = nextDesk;
        settings = next;
        loadTheme();
        applyAppearance();
        clearSettingsChanged();
        refreshDataViews();
        refreshSlaNotifications();
        showToast(t('js.settingsSaved'), 'success');
    });
}

function resetSettingsToDefault() {
    showConfirmModal({
        title: t('modal.resetSettingsTitle'),
        message: t('modal.resetSettingsConfirm'),
        confirmText: t('actions.reset'),
        onConfirm: () => updateData(() => {
            const defaults = structuredClone(DEFAULT_SETTINGS);
            const nextDesk = withDeskAudit(deskData, [deskAuditEvent('settings', 'settings')]);
            persistData({ [SETTINGS_KEY]: defaults, [THEME_KEY]: defaults.defaultTheme, [DESK_DATA_KEY]: nextDesk });
            deskData = nextDesk;
            settings = defaults;
            loadTheme();
            applyAppearance();
            clearSettingsChanged();
            renderSettings();
            refreshDataViews();
            refreshSlaNotifications();
            showToast(t('js.settingsSaved'), 'success');
        })
    });
}

function resetAllData() {
    showConfirmModal({
        title: t('modal.resetDataTitle'),
        message: t('js.resetConfirm'),
        confirmText: t('actions.reset'),
        onConfirm: () => updateData(() => {
            loadDemoData();
            loadLang();
            loadTheme();
            applyTranslations();
            applyAppearance();
            clearSettingsChanged();
            renderSettings();
            refreshDataViews();
            showToast(t('js.dataReset'), 'success');
        })
    });
}

/* --- Users --- */
function sampleUsers(now) {
    return [
        { id: DEMO_ACTOR_ID, name: 'Ayşe Yılmaz', email: 'ayse@example.invalid', role: 'admin', department: 'BT', status: 'active', position: 'Servis Masası Yöneticisi' },
        { id: uid(), name: 'Kemal Demir', email: 'kemal@example.invalid', role: 'agent', department: 'BT', status: 'active', position: 'Ağ Destek Uzmanı' },
        { id: uid(), name: 'Elif Kaya', email: 'elif@example.invalid', role: 'agent', department: 'İK', status: 'active', position: 'Uygulama Destek Uzmanı' },
        { id: uid(), name: 'Mert Çelik', email: 'mert@example.invalid', role: 'viewer', department: 'Muhasebe', status: 'inactive', position: 'Finans Operasyon Uzmanı' }
    ].map((user, index) => ({ ...user, createdAt: new Date(now - (70 - index * 5) * DAY_MS).toISOString() }));
}

function linkDemoTickets(samples, staff, inventory, config) {
    const agents = staff.filter(canAssign);
    return samples.map((ticket, index) => {
        const agent = index % 4 === 0 ? null : agents[index % agents.length];
        const requester = staff[(index + 2) % staff.length];
        const assetIndex = { 0: 0, 3: 1, 7: 2 }[index];
        const team = agent && inventory.teams.find(team => team.members.includes(agent.id));
        const linked = { ...ticket, requester: requester?.name || ticket.requester, department: requester?.department || '', requesterId: requester?.id || null,
            assignedTo: agent?.id ?? null, assignedName: agent?.name || '', teamId: team?.id || null, assetId: inventory.assets[assetIndex]?.id || null,
            demo: true, activities: [{ type: 'created', createdAt: ticket.createdAt }] };
        return { id: ticket.id, ...normalizeTicket(linked, config, true) };
    });
}

function loadDemoData() {
    const now = Date.now();
    const config = structuredClone(DEFAULT_SETTINGS);
    const counter = ticketCounter();
    const staff = sampleUsers(now);
    const samples = sampleTickets(counter, config, now);
    const inventory = deskSeed(staff, samples, { now, timezone: config.timezone });
    const next = linkDemoTickets(samples, staff, inventory, config);
    persistData({
        [STORAGE_KEY]: next, [ARTICLES_KEY]: sampleArticles(), [USERS_KEY]: staff,
        [SETTINGS_KEY]: config, [NOTIFICATIONS_KEY]: [], [COUNTER_KEY]: counter + next.length,
        [DESK_DATA_KEY]: workspaceActive ? withDeskAudit({ ...inventory, audit: deskData.audit }, [deskAuditEvent('reset', 'settings')]) : inventory,
        [SEEDED_KEY]: 1, [SUMMARY_KEY]: '', [THEME_KEY]: config.defaultTheme, [LANG_KEY]: 'tr'
    });
    readRecords();
}

function confirmDemoSamples() {
    showConfirmModal({
        title: t('actions.loadDemoData'), message: t('js.loadDemoConfirm'), confirmText: t('actions.loadDemoData'), primary: true,
        onConfirm: () => updateData(() => {
            const added = addDemoSamples();
            if (added) {
                refreshDataViews();
                renderUsers();
                showToast(t('js.demoLoaded').replace('{count}', added), 'success');
            } else showToast(t('js.demoAlreadyLoaded'), 'info');
        })
    });
}

function addDemoSamples(now = Date.now()) {
    const roster = [
        ['Deniz Acar', 'deniz', 'BT', 'Servis Masası Uzmanı', 'agent'], ['Ece Şahin', 'ece', 'BT', 'Ağ Uzmanı', 'agent'],
        ['Kerem Koç', 'kerem', 'BT', 'Uygulama Destek Uzmanı', 'agent'], ['Seda Akın', 'seda', 'Operasyon', 'Saha Koordinatörü', 'viewer']
    ].map(([name, alias, department, position, role], index) => ({
        id: demoSampleId('users', index), name, email: `${alias}@deskflow-demo.example.invalid`, department, position, role,
        status: 'active', createdAt: new Date(now - (45 - index * 5) * DAY_MS).toISOString()
    }));
    function missingRecords(existing, samples) {
        const ids = new Set(existing.map(record => record.id));
        return samples.filter(sample => !ids.has(sample.id));
    }
    const addedUsers = missingRecords(users, roster);
    const nextUsers = [...addedUsers, ...users];
    const staff = roster.map(sample => nextUsers.find(user => user.id === sample.id));
    const samples = sampleTickets(ticketCounter(), settings, now).map((ticket, index) => ({ ...ticket, id: demoSampleId('tickets', index) }));
    const inventory = deskSeed(staff, samples, { now, timezone: settings.timezone, additive: true });
    const merged = { ...deskData };
    let added = addedUsers.length;
    for (const route of Object.keys(DESK_FORMS)) {
        const additions = missingRecords(deskData[route], inventory[route]);
        const codes = new Set(deskData[route].map(item => item.code));
        for (const item of additions) {
            const base = item.code;
            let suffix = 2;
            while (codes.has(item.code)) item.code = `${base}-${suffix++}`;
            codes.add(item.code);
        }
        merged[route] = [...additions, ...deskData[route]];
        inventory[route] = inventory[route].map(sample => merged[route].find(item => item.id === sample.id));
        added += additions.length;
    }
    const addedTickets = missingRecords(tickets, linkDemoTickets(samples, staff, inventory, settings));
    added += addedTickets.length;
    if (!added) return 0;
    const nextTickets = [...addedTickets, ...tickets];
    const nextDesk = withDeskAudit(merged, [deskAuditEvent('demoLoad', 'settings')]);
    persistData({ [STORAGE_KEY]: nextTickets, [USERS_KEY]: nextUsers, [DESK_DATA_KEY]: nextDesk, [COUNTER_KEY]: ticketCounter(nextTickets) });
    readRecords();
    return added;
}
function renderUsers() {
    var body = document.getElementById('usersTableBody'); if (!body) return;
    if (!users.length) { body.innerHTML = '<tr><td colspan="6" class="empty-state">' + t('js.noUsers') + '</td></tr>'; return; }
    body.innerHTML = users.map(function (u) {
        return '<tr><td>' + escapeHtml(u.name || '') + '</td><td>' + escapeHtml(u.email || '') + '</td>'
            + '<td><span class="user-role ' + escapeHtml(u.role || '') + '">' + escapeHtml(t('staff.' + u.role)) + '</span></td>'
            + '<td>' + escapeHtml(u.department || '-') + '</td>'
            + '<td><span class="user-status ' + escapeHtml(u.status || '') + '">' + escapeHtml(t('staff.' + u.status)) + '</span></td>'
            + '<td><div class="action-buttons">' + recordActions('user', u.id, u.name, ['edit', 'delete']) + '</div></td></tr>';
    }).join('');
}
function openUserModal(user) {
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay show';
    overlay.id = 'userModalOverlay';
    overlay.innerHTML = '<div class="modal modal-sm"><div class="modal-header"><h3 id="uTitle">' + (user ? t('js.editUserTitle') : t('js.addUserTitle')) + '</h3><button class="modal-close" id="uClose" aria-label="' + t('actions.close') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>'
        + '<form class="modal-body" id="uForm" novalidate>'
        + '<div class="form-row"><div class="form-group full-width"><label for="uName">' + t('js.userName') + ' <span class="required">*</span></label><input type="text" id="uName" maxlength="100" value="' + escapeHtml(user ? user.name || '' : '').replace(/"/g, '&quot;') + '"></div></div>'
        + '<div class="form-row"><div class="form-group full-width"><label for="uEmail">' + t('table.email') + ' <span class="required">*</span></label><input type="email" id="uEmail" maxlength="120" value="' + escapeHtml(user ? user.email || '' : '').replace(/"/g, '&quot;') + '"></div></div>'
        + '<div class="form-row"><div class="form-group"><label for="uRole">' + t('table.role') + '</label><select id="uRole"><option value="admin"' + (user && user.role === 'admin' ? ' selected' : '') + '>' + t('staff.admin') + '</option><option value="agent"' + (!user || user.role === 'agent' ? ' selected' : '') + '>' + t('staff.agent') + '</option><option value="viewer"' + (user && user.role === 'viewer' ? ' selected' : '') + '>' + t('staff.viewer') + '</option></select></div>'
        + '<div class="form-group"><label for="uStatus">' + t('table.status') + '</label><select id="uStatus"><option value="active"' + (!user || user.status === 'active' ? ' selected' : '') + '>' + t('staff.active') + '</option><option value="inactive"' + (user && user.status === 'inactive' ? ' selected' : '') + '>' + t('staff.inactive') + '</option></select></div></div>'
        + '<div class="form-row"><div class="form-group full-width"><label for="uDept">' + t('table.department') + '</label><input type="text" id="uDept" maxlength="100" value="' + escapeHtml(user ? user.department || '' : '').replace(/"/g, '&quot;') + '"></div></div>'
        + '<div class="form-row"><div class="form-group full-width"><label for="uPosition">' + t('desk.position') + '</label><input type="text" id="uPosition" maxlength="100" value="' + escapeHtml(user?.position || '') + '"></div></div>'
        + '<div class="modal-footer"><button type="button" class="btn btn-secondary" id="uCancel">' + t('actions.cancel') + '</button><button type="submit" class="btn btn-primary">' + t('actions.save') + '</button></div></form></div>';
    const close = mountDialog(overlay, 'uTitle', 'uName');
    document.getElementById('uClose').addEventListener('click', close);
    document.getElementById('uCancel').addEventListener('click', close);
    document.getElementById('uForm').addEventListener('submit', event => {
        event.preventDefault();
        const value = id => document.getElementById(id).value.trim();
        let data;
        try {
            data = normalizeUser({
                name: value('uName'), email: value('uEmail'), department: value('uDept'),
                role: value('uRole'), status: value('uStatus'), position: value('uPosition'), createdAt: user ? user.createdAt : new Date().toISOString()
            });
        } catch {
            showToast(t('js.invalidUser'), 'error');
            return;
        }
        updateData(() => {
            const saved = { id: user?.id || uid(), ...data };
            if (user && !users.some(item => item.id === user.id)) return;
            const next = user ? users.map(item => item.id === user.id ? saved : item) : [saved, ...users];
            persistDeskRelations(withDeskAudit(deskData, [deskAuditEvent('userSave', 'users', saved)]), tickets, next);
            renderUsers();
            refreshDeskPage();
            close();
            showToast(t('js.userSaved'), 'success');
        });
    });
}
function editUser(id) { var u = users.find(function (x) { return x.id === id; }); if (u) openUserModal(u); }
function deleteUser(id) {
    var user = users.find(function (u) { return u.id === id; });
    if (!user) return;
    if (deskActor()?.id === id) return showToast(t('desk.actorRequired'), 'error');
    showConfirmModal({
        title: t('modal.deleteTitle'),
        message: t('modal.deleteUserConfirm'),
        info: user.name + (user.email ? ' — ' + user.email : ''),
        confirmText: t('actions.delete'),
        onConfirm: () => updateData(() => {
            const current = users.find(item => item.id === id);
            if (!current) return;
            const next = users.filter(item => item.id !== id);
            const nextTickets = tickets.map(ticket => ticket.assignedTo === id
                ? { ...ticket, assignedName: current.name }
                : ticket);
            persistDeskRelations(withDeskAudit(deskData, [deskAuditEvent('recordDelete', 'users', current)]), nextTickets, next);
            renderUsers();
            showToast(t('js.userDeleted'), 'success');
        })
    });
}

/* --- Backups and legacy records --- */
function requireData(condition, field) {
    if (!condition) throw new Error('Invalid ' + field);
}

function record(value, field) {
    requireData(value && typeof value === 'object' && !Array.isArray(value), field);
    return value;
}

function stringValue(value, field, required = false) {
    requireData(typeof value === 'string' && (!required || value.trim()), field);
    return value;
}

function enumValue(value, allowed, field) {
    requireData(allowed.includes(value), field);
    return value;
}

function dateValue(value, field) {
    const iso = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/;
    const match = typeof value === 'string' && iso.exec(value);
    requireData(match && Number.isFinite(Date.parse(value))
        && new Date(match[1]).toISOString().slice(0, 10) === match[1], field);
    return new Date(value).toISOString();
}

function finiteNumber(value, field) {
    requireData(Number.isFinite(value) && value >= 0, field);
    return value;
}

function normalizeSettings(source, legacy = false) {
    record(source, 'settings');
    const result = structuredClone(DEFAULT_SETTINGS);
    for (const key of ['companyName', 'companyEmail']) {
        if (Object.hasOwn(source, key)) result[key] = stringValue(source[key], key);
    }
    if (legacy && result.companyName === 'IT Help Desk Demo') result.companyName = DEFAULT_SETTINGS.companyName;
    if (Object.hasOwn(source, 'timezone')) {
        result.timezone = enumValue(source.timezone, ['Europe/Istanbul', 'UTC', 'Europe/London', 'America/New_York'], 'timezone');
    }
    if (Object.hasOwn(source, 'dateFormat')) {
        result.dateFormat = enumValue(source.dateFormat, ['tr-TR', 'en-US', 'ISO'], 'date format');
    }
    if (Object.hasOwn(source, 'defaultTheme')) {
        result.defaultTheme = enumValue(source.defaultTheme, ['light', 'dark', 'system'], 'theme');
    }
    if (Object.hasOwn(source, 'compactMode')) {
        requireData(typeof source.compactMode === 'boolean', 'compact mode');
        result.compactMode = source.compactMode;
    }

    if (Object.hasOwn(source, 'workingHours')) {
        requireData(Array.isArray(source.workingHours), 'working hours');
        const seen = new Set();
        for (const row of source.workingHours) {
            record(row, 'working day');
            requireData(Number.isInteger(row.day) && row.day >= 0 && row.day <= 6 && !seen.has(row.day), 'working day');
            requireData(typeof row.enabled === 'boolean', 'working day status');
            seen.add(row.day);
            const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
            const valid = typeof row.start === 'string' && typeof row.end === 'string'
                && time.test(row.start) && time.test(row.end) && (!row.enabled || row.start < row.end);
            requireData(valid || legacy, 'working time range');
            const index = result.workingHours.findIndex(day => day.day === row.day);
            const { start, end } = valid ? row : DEFAULT_SETTINGS.workingHours[index];
            result.workingHours[index] = { day: row.day, enabled: row.enabled, start, end };
        }
        requireData(legacy || (seen.size === 7 && result.workingHours.some(row => row.enabled)), 'working week');
        if (legacy && !result.workingHours.some(row => row.enabled)) result.workingHours = structuredClone(DEFAULT_SETTINGS.workingHours);
    }
    if (Object.hasOwn(source, 'sla')) {
        record(source.sla, 'SLA');
        for (const [priority, policy] of Object.entries(source.sla)) {
            enumValue(priority, Object.keys(DEFAULT_SLA), 'SLA priority');
            record(policy, 'SLA policy');
            for (const key of Object.keys(DEFAULT_SLA[priority])) {
                if (Object.hasOwn(policy, key)) {
                    const value = finiteNumber(policy[key], key);
                    requireData(Number.isSafeInteger(value * (key === 'firstResponse' ? 60000 : HOUR_MS)), key);
                    requireData(key === 'escalation' || value > 0 || legacy, key);
                    if (key === 'escalation' || value > 0) result.sla[priority][key] = value;
                }
            }
        }
    }
    if (Object.hasOwn(source, 'notifications')) {
        record(source.notifications, 'notification preferences');
        for (const key of Object.keys(result.notifications)) {
            if (!Object.hasOwn(source.notifications, key)) continue;
            requireData(typeof source.notifications[key] === 'boolean', key);
            result.notifications[key] = source.notifications[key];
        }
    }
    return result;
}

function validateCollection(source, field, validate) {
    requireData(Array.isArray(source), field);
    const seen = new Set();
    return source.map(item => {
        record(item, field);
        const id = stringValue(item.id, field + ' ID', true);
        requireData(!seen.has(id), 'duplicate ' + field + ' ID');
        seen.add(id);
        return { id, ...validate(item) };
    });
}

function normalizeActivity(activity) {
    record(activity, 'activity');
    const type = enumValue(activity.type, ['created', 'status', 'priority', 'assignment', 'note', 'resolution', 'edited'], 'activity type');
    const result = { type, createdAt: dateValue(activity.createdAt, 'activity date') };
    if (Object.hasOwn(activity, 'description')) result.description = stringValue(activity.description, 'activity description');
    if (['status', 'priority', 'assignment'].includes(type) && result.description === undefined) {
        requireData(Object.hasOwn(activity, 'from') && Object.hasOwn(activity, 'to'), 'activity change');
    }
    for (const key of ['from', 'to']) {
        if (!Object.hasOwn(activity, key)) continue;
        const allowed = type === 'status' ? Object.keys(STATUSES) : type === 'priority' ? Object.keys(PRIORITIES) : null;
        result[key] = allowed ? enumValue(activity[key], allowed, 'activity ' + key) : stringValue(activity[key], 'activity ' + key);
    }
    return result;
}

function normalizeTicket(ticket, config, strict) {
    const createdAt = dateValue(ticket.createdAt, 'creation date');
    const updatedAt = dateValue(ticket.updatedAt, 'update date');
    const status = enumValue(ticket.status, Object.keys(STATUSES), 'status');
    const completed = isCompleted({ status });
    requireData(updatedAt >= createdAt, 'update date');
    const resolvedAt = ticket.resolvedAt == null ? (completed ? updatedAt : null) : dateValue(ticket.resolvedAt, 'resolution date');
    requireData(resolvedAt === null || (completed && resolvedAt >= createdAt && resolvedAt <= updatedAt), 'resolution date');
    let firstResponseAt = ticket.firstResponseAt == null ? null : dateValue(ticket.firstResponseAt, 'response date');
    if (firstResponseAt && (firstResponseAt < createdAt || firstResponseAt > (resolvedAt || updatedAt))) {
        requireData(!strict && !ticket.slaCompletion, 'response date');
        firstResponseAt = null;
    }

    const activities = Object.hasOwn(ticket, 'activities') ? ticket.activities : [];
    const internalNotes = Object.hasOwn(ticket, 'internalNotes') ? ticket.internalNotes : [];
    requireData(Array.isArray(activities) && Array.isArray(internalNotes), 'ticket history');
    const slaAlerts = Object.hasOwn(ticket, 'slaAlerts') ? ticket.slaAlerts : [];
    const alertKeys = ['firstResponse:warning', 'firstResponse:breach', 'resolution:warning', 'resolution:breach'];
    requireData(Array.isArray(slaAlerts) && slaAlerts.every(key => alertKeys.includes(key))
        && new Set(slaAlerts).size === slaAlerts.length, 'SLA alerts');

    const number = stringValue(ticket.number, 'ticket number', true);
    requireData(!strict || ticketSuffix(number) > 0, 'ticket number');
    const result = {
        number, status, createdAt, updatedAt, resolvedAt, firstResponseAt, slaAlerts,
        subject: stringValue(ticket.subject, 'subject', true),
        requester: stringValue(ticket.requester, 'requester', true),
        department: stringValue(ticket.department ?? '', 'department'),
        category: enumValue(ticket.category, Object.keys(CATEGORIES), 'category'),
        priority: enumValue(ticket.priority, Object.keys(PRIORITIES), 'priority'),
        description: stringValue(ticket.description, 'description', true),
        assignedTo: ticket.assignedTo == null ? null : stringValue(ticket.assignedTo, 'assignee', true),
        assetId: ticket.assetId == null ? null : stringValue(ticket.assetId, 'asset id', true),
        teamId: ticket.teamId == null ? null : stringValue(ticket.teamId, 'team id', true),
        requesterId: ticket.requesterId == null ? null : stringValue(ticket.requesterId, 'requester id', true),
        catalogId: ticket.catalogId == null ? null : enumValue(ticket.catalogId, Object.keys(SERVICE_CATALOG), 'catalog item'),
        assignedName: stringValue(ticket.assignedName ?? '', 'assignee name'),
        solutionNote: stringValue(ticket.solutionNote ?? '', 'resolution note'),
        activities: activities.map(normalizeActivity),
        internalNotes: internalNotes.map(note => {
            if (typeof note === 'string') return { text: note, createdAt: null };
            record(note, 'internal note');
            return { text: stringValue(note.text, 'note', true), createdAt: note.createdAt == null ? null : dateValue(note.createdAt, 'note date') };
        })
    };
    if (ticket.demo === true) result.demo = true;
    if (ticket.slaCompletion != null) {
        requireData(completed, 'SLA snapshot');
        const snapshot = record(ticket.slaCompletion, 'SLA snapshot');
        function timing(value) {
            record(value, 'SLA timing');
            return { elapsed: finiteNumber(value.elapsed, 'elapsed time'), limit: finiteNumber(value.limit, 'SLA target') };
        }
        result.slaCompletion = {
            firstResponse: snapshot.firstResponse === null ? null : timing(snapshot.firstResponse),
            resolution: timing(snapshot.resolution)
        };
        requireData(Boolean(firstResponseAt) === Boolean(result.slaCompletion.firstResponse), 'SLA response snapshot');
    } else {
        result.slaCompletion = completed ? freezeSla(result, config) : null;
    }
    return result;
}

function normalizeArticle(article) {
    const tags = Object.hasOwn(article, 'tags') ? article.tags : '';
    requireData(typeof tags === 'string' || (Array.isArray(tags) && tags.every(tag => typeof tag === 'string')), 'article tags');
    const createdAt = dateValue(article.createdAt, 'article creation date');
    const updatedAt = dateValue(article.updatedAt, 'article update date');
    requireData(updatedAt >= createdAt, 'article update date');
    return {
        title: stringValue(article.title, 'article title', true),
        content: stringValue(article.content, 'article content', true),
        category: enumValue(article.category, ['troubleshooting', 'howto', 'policy', 'faq'], 'article category'),
        status: enumValue(article.status, ['draft', 'published'], 'article status'),
        tags, createdAt, updatedAt
    };
}

function normalizeUser(user) {
    const email = stringValue(user.email, 'staff email', true);
    requireData(/^[^\s@]+@[^\s@]+$/.test(email), 'staff email');
    return {
        name: stringValue(user.name, 'staff name', true), email,
        department: stringValue(user.department ?? '', 'staff department'),
        position: stringValue(user.position ?? '', 'staff position'),
        createdAt: user.createdAt == null ? null : dateValue(user.createdAt, 'staff creation date'),
        role: enumValue(user.role, ['admin', 'agent', 'viewer'], 'staff role'),
        status: enumValue(user.status, ['active', 'inactive'], 'staff status')
    };
}

function normalizeNotification(notification) {
    const type = enumValue(notification.type, ['new', 'status', 'assignment', 'sla', 'slaWarning', 'slaBreach', 'completed', 'summary', 'test'], 'notification type');
    requireData(typeof notification.read === 'boolean', 'notification read state');
    const result = {
        type, read: notification.read, createdAt: dateValue(notification.createdAt, 'notification date'),
        ticketId: notification.ticketId == null ? null : stringValue(notification.ticketId, 'notification ticket', true)
    };
    if (Object.hasOwn(notification, 'title')) {
        result.title = stringValue(notification.title, 'notification title');
        result.message = stringValue(notification.message ?? '', 'notification message');
    } else {
        result.value = stringValue(notification.value, 'notification value');
        result.number = stringValue(notification.number, 'notification number');
        if (type === 'status') enumValue(result.value, Object.keys(STATUSES), 'notification status');
        if (type === 'slaWarning' || type === 'slaBreach') enumValue(result.value, ['firstResponse', 'resolution'], 'notification SLA stage');
    }
    return result;
}

function validateBackup(source, { legacyStorage = false } = {}) {
    record(source, 'backup');
    if (Object.hasOwn(source, 'version')) enumValue(source.version, [1, 2], 'backup version');
    if (Object.hasOwn(source, 'exportedAt')) dateValue(source.exportedAt, 'export date');
    const select = (key, fallback) => Object.hasOwn(source, key) ? source[key] : fallback;
    if (source.version === 2) {
        requireData(source.serviceDesk?.version === 2, 'service desk records');
        for (const key of [...Object.keys(DESK_FORMS), 'audit']) requireData(Array.isArray(source.serviceDesk[key]), key);
    }
    const normalizedDesk = normalizeDeskData(select('serviceDesk', deskData));
    const config = normalizeSettings(select('settings', settings), legacyStorage);
    const nextUsers = ensureDeskActor(validateCollection(select('users', users), 'staff', normalizeUser), normalizedDesk.actorId);
    const nextArticles = validateCollection(select('articles', articles), 'articles', normalizeArticle);
    const nextNotifications = validateCollection(select('notifications', notifications), 'notifications', normalizeNotification);
    const nextTickets = validateCollection(source.tickets, 'tickets', ticket => normalizeTicket(ticket, config, !legacyStorage));
    const seen = new Set();
    let counter = Math.max(ticketCounter(nextTickets), validCounter(select('ticketCounter', 0)));
    const usersById = new Map(nextUsers.map(user => [user.id, user.name]));
    for (const ticket of nextTickets) {
        if (seen.has(ticket.number) || (legacyStorage && !ticketSuffix(ticket.number))) {
            requireData(legacyStorage, 'duplicate ticket number');
            ticket.number = ticketNumber(++counter);
        }
        seen.add(ticket.number);
        if (!ticket.assignedName && ticket.assignedTo) ticket.assignedName = usersById.get(ticket.assignedTo) || '';
    }
    const options = {};
    if (Object.hasOwn(source, 'summaryDay')) {
        const value = source.summaryDay;
        requireData(value === '' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)), 'summary date');
        if (value) dateValue(value + 'T00:00:00Z', 'summary date');
        options[SUMMARY_KEY] = value;
    }
    if (Object.hasOwn(source, 'theme')) options[THEME_KEY] = enumValue(source.theme, ['light', 'dark', 'system'], 'theme');
    if (Object.hasOwn(source, 'language')) options[LANG_KEY] = enumValue(source.language, ['tr', 'en'], 'language');
    const linked = reconcileDeskRelations(normalizedDesk, nextTickets, nextUsers);
    return { tickets: linked.tickets, serviceDesk: linked.data, articles: nextArticles, users: nextUsers, settings: config, notifications: nextNotifications, counter, options };
}

function exportData() {
    const payload = {
        version: 2, tickets, articles, users, settings, notifications, serviceDesk: deskData, ticketCounter: ticketCounter(),
        summaryDay: readStored(SUMMARY_KEY, ''),
        theme: localStorage.getItem(THEME_KEY)?.replace(/^"|"$/g, '') || settings.defaultTheme, language: currentLang, exportedAt: new Date().toISOString()
    };
    downloadFile('deskflow-backup.json', JSON.stringify(payload, null, 2), 'application/json');
    showToast(t('js.dataExported'), 'success');
}

async function importData(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    let source;
    try {
        source = JSON.parse(await file.text());
    } catch {
        showToast(t('js.dataInvalid'), 'error');
        return;
    }
    await updateData(() => {
        let data;
        try {
            data = validateBackup(source);
        } catch {
            showToast(t('js.dataInvalid'), 'error');
            return;
        }
        const restored = withDeskAudit(data.serviceDesk, [deskAuditEvent('import', 'settings')]);
        persistData({
            [STORAGE_KEY]: data.tickets, [ARTICLES_KEY]: data.articles, [USERS_KEY]: data.users,
            [SETTINGS_KEY]: data.settings, [NOTIFICATIONS_KEY]: data.notifications,
            [COUNTER_KEY]: data.counter, [SEEDED_KEY]: 1, [DESK_DATA_KEY]: restored, ...data.options
        });
        readRecords();
        loadLang();
        loadTheme();
        applyTranslations();
        applyAppearance();
        clearSettingsChanged();
        renderSettings();
        refreshDataViews();
        showToast(t('js.dataImported'), 'success');
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
