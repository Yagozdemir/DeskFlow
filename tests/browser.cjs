const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const project = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

async function until(check, label) {
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
        const value = await check();
        if (value) return value;
        await delay(50);
    }
    throw new Error('Timed out: ' + label);
}

async function connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
        socket.addEventListener('open', resolve, { once: true });
        socket.addEventListener('error', reject, { once: true });
    });
    let counter = 0;
    const pending = new Map();
    const errors = [];
    socket.addEventListener('close', () => {
        for (const task of pending.values()) {
            clearTimeout(task.timer);
            task.reject(new Error('DevTools connection closed'));
        }
        pending.clear();
    });
    socket.addEventListener('message', event => {
        const message = JSON.parse(event.data);
        if (message.method === 'Runtime.exceptionThrown') {
            const details = message.params.exceptionDetails;
            errors.push(details.exception?.description || details.text);
        }
        if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
            errors.push(message.params.args.map(argument => argument.description || argument.value).join(' '));
        }
        const task = pending.get(message.id);
        if (!task) return;
        pending.delete(message.id);
        clearTimeout(task.timer);
        if (message.error) task.reject(new Error(message.error.message));
        else task.resolve(message.result);
    });

    function send(method, params = {}) {
        const id = ++counter;
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, 10000);
            pending.set(id, { resolve, reject, timer });
            socket.send(JSON.stringify({ id, method, params }));
        });
    }

    async function evaluate(expression) {
        const { exceptionDetails, result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
        return result.value;
    }

    return { send, evaluate, errors, close: () => socket.close() };
}

async function openBrowser(chrome, profile, downloads) {
    const activePort = path.join(profile, 'DevToolsActivePort');
    await fs.rm(activePort, { force: true });
    const args = [
        '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
        '--disable-background-networking', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'
    ];
    const browser = spawn(chrome, args, { stdio: 'ignore', windowsHide: true });
    const exited = new Promise(resolve => browser.once('exit', resolve));
    let startError;
    browser.on('error', error => { startError = error; });
    let cdp;
    async function close(graceful = false) {
        if (browser.pid && browser.exitCode === null && browser.signalCode === null) {
            if (graceful && cdp) {
                cdp.send('Browser.close').catch(() => {});
                if (!(await Promise.race([exited.then(() => true), delay(5000, false)]))) {
                    throw new Error('Browser did not shut down cleanly');
                }
            } else {
                browser.kill();
                await Promise.race([exited, delay(1500)]);
            }
        }
        cdp?.close();
    }
    try {
        const port = await until(async () => {
            if (startError) throw startError;
            if (browser.exitCode !== null) throw new Error('Browser exited with ' + browser.exitCode);
            const file = await fs.readFile(activePort, 'utf8').catch(() => '');
            return file.split(/\s/)[0];
        }, 'browser DevTools');
        const target = await until(async () => (await browserTargets(port)).find(item => item.type === 'page'), 'DevTools page');
        cdp = await connect(target.webSocketDebuggerUrl);
        await cdp.send('Runtime.enable');
        await cdp.send('Page.enable');
        await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
        return { cdp, port, close };
    } catch (error) {
        await close();
        throw error;
    }
}

async function browserTargets(port) {
    try {
        const response = await fetch('http://127.0.0.1:' + port + '/json/list');
        if (!response.ok) return [];
        const targets = await response.json();
        return Array.isArray(targets) ? targets : [];
    } catch {
        return [];
    }
}

async function main() {
    const chrome = process.env.DESKFLOW_CHROME || (process.platform === 'win32'
        ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'chromium');
    const liveUrl = process.env.DESKFLOW_TEST_URL;
    const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'deskflow-browser-'));
    const downloads = path.join(profile, 'downloads');
    await fs.mkdir(downloads);
    const server = http.createServer(async (request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        const file = pathname === '/deskflow/' ? 'index.html' : pathname.slice('/deskflow/'.length);
        if (!pathname.startsWith('/deskflow/') || !/^[\w./-]+$/.test(file) || file.includes('..')) {
            response.writeHead(404).end();
            return;
        }
        try {
            const content = await fs.readFile(path.join(project, file));
            response.writeHead(200, { 'Content-Type': (mime[path.extname(file)] || 'text/plain') + '; charset=utf-8' });
            response.end(content);
        } catch {
            response.writeHead(404).end();
        }
    });
    let browser;
    try {
        if (!liveUrl) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        const url = liveUrl || 'http://127.0.0.1:' + server.address().port + '/deskflow/';
        browser = await openBrowser(chrome, profile, downloads);
        if (process.env.DESKFLOW_ENTERPRISE_TEST) {
            await enterpriseScenarios(browser.cdp, url, downloads, Number(process.env.DESKFLOW_ENTERPRISE_TEST));
            assert.deepEqual(browser.cdp.errors, [], 'enterprise browser console');
            return;
        }
        await scenarios(browser.cdp, url, downloads, browser.port);
        assert.deepEqual(browser.cdp.errors, [], 'browser runtime and console errors');
        // SLA warning markers can legitimately advance while the browser is closed.
        const readTickets = "JSON.parse(localStorage.getItem('helpdesk_tickets')).map(({ slaAlerts, ...ticket }) => ticket)";
        const records = await browser.cdp.evaluate(readTickets);
        const preferences = await browser.cdp.evaluate("localStorage.getItem('helpdesk_settings')");
        await signInForRestart(browser.cdp, true);
        await browser.close(true);

        browser = await openBrowser(chrome, profile, downloads);
        await browser.cdp.send('Page.navigate', { url: url.split('#')[0] + '#tickets' });
        await until(() => browser.cdp.evaluate('document.querySelector("#ticketsView.active") && !document.getElementById("workspace").hidden'), 'remembered session after process restart');
        assert.equal(await browser.cdp.evaluate('localStorage.getItem("deskflow_demo_session")'), '1');
        assert.deepEqual(await browser.cdp.evaluate(readTickets), records, 'ticket records after remembered restart');
        assert.equal(await browser.cdp.evaluate("localStorage.getItem('helpdesk_settings')"), preferences);
        await browser.cdp.evaluate('signOut()');
        await until(() => browser.cdp.evaluate('Boolean(document.getElementById("loginForm"))'), 'login after clearing remembered session');
        await signInForRestart(browser.cdp, false);
        await browser.close(true);

        browser = await openBrowser(chrome, profile, downloads);
        await browser.cdp.send('Page.navigate', { url: url.split('#')[0] + '#dashboard' });
        await until(() => browser.cdp.evaluate('location.hash === "#login" && !document.getElementById("login-container")?.hidden'), 'temporary session ends after process restart');
        assert.deepEqual(await browser.cdp.evaluate('["localStorage", "sessionStorage"].map(name => window[name].getItem("deskflow_demo_session"))'), [null, null]);
        assert.deepEqual(await browser.cdp.evaluate(readTickets), records, 'ticket records after temporary restart');
        assert.equal(await browser.cdp.evaluate("localStorage.getItem('helpdesk_settings')"), preferences);
        await browser.cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        await browser.cdp.evaluate('localStorage.removeItem("deskflow_brand_intro")');
        await browser.cdp.send('Page.reload');
        await until(() => browser.cdp.evaluate('localStorage.getItem("deskflow_brand_intro") && !document.getElementById("login-container").hidden'), 'reduced-motion first visit');
        assert.equal(await browser.cdp.evaluate('document.getElementById("brandIntro").hidden && !document.querySelector("#introName span")'), true);
        assert.deepEqual(browser.cdp.errors, [], 'browser console after restart');
        console.log('PASS full browser shutdown and restart with both session types');
        console.log('PASS browser console');
    } finally {
        await browser?.close();
        if (server.listening) server.close();
        await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(error => {
            console.warn('Temporary Chrome profile ' + profile + ' retained: ' + error.code);
        });
    }
}

async function signInForRestart(cdp, remember) {
    await until(() => cdp.evaluate('Boolean(document.getElementById("loginForm")) && !document.getElementById("login-container").hidden'), 'login before restart');
    await cdp.evaluate(`document.getElementById('loginUsername').value = 'admin';
        document.getElementById('loginPassword').value = 'admin';
        document.getElementById('loginRemember').checked = ${remember};
        document.getElementById('loginForm').requestSubmit();`);
    await until(() => cdp.evaluate('document.getElementById("dashboardView") && !document.getElementById("workspace").hidden'), 'dashboard before restart');
}

async function scenarios(cdp, url, downloads, port) {
    const { send, evaluate } = cdp;
    const q = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
    const wait = (expression, name) => until(async () => {
        try { return await evaluate(expression); } catch (error) {
            if (/context|navigation/i.test(error.message)) return false;
            throw error;
        }
    }, name || expression);
    const exists = selector => wait('Boolean(' + q(selector) + ')', selector);
    const value = (selector, value) => evaluate(`{
        const field = ${q(selector)};
        field.value = ${JSON.stringify(value)};
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
    }`);
    const click = selector => evaluate(q(selector) + '.click()');
    const theme = async (selector, selected) => {
        await click(selector);
        await wait(`document.body.dataset.theme === '${selected}' && !document.body.classList.contains('theme-switching') && !document.documentElement.classList.contains('theme-reveal')`, selected + ' theme finished');
    };
    const text = selector => evaluate(q(selector) + '.textContent.trim()');
    const records = (key = 'tickets') => evaluate("JSON.parse(localStorage.getItem('helpdesk_" + key + "'))");
    const route = async (name, view = name) => {
        await evaluate(`location.hash = ${JSON.stringify(name)}`);
        await exists('#' + view + 'View.active');
    };
    const reload = async (view = 'dashboard') => {
        await send('Page.reload');
        await delay(200);
        await exists('#' + view + 'View.active');
    };
    const key = async (key, code, windowsVirtualKeyCode, modifiers = 0) => {
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode, modifiers });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode, modifiers });
    };
    const escape = () => key('Escape', 'Escape', 27);
    const upload = content => evaluate(`{
        const file = document.querySelector('#importFile');
        const transfer = new DataTransfer();
        transfer.items.add(new File([${JSON.stringify(content)}], 'deskflow-test.json', { type: 'application/json' }));
        file.files = transfer.files;
        file.dispatchEvent(new Event('change', { bubbles: true }));
    }`);
    const downloaded = filename => until(() => fs.readFile(path.join(downloads, filename), 'utf8').catch(() => ''), filename);

    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1080, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: url.split('#')[0] + '#tickets' });
    const loginVisible = 'document.getElementById("loginPage") && !document.getElementById("login-container").hidden';
    await wait(loginVisible, 'login shown for protected route');
    assert.equal(await evaluate('localStorage.getItem("deskflow_brand_intro")'), '1');
    assert.equal(await evaluate('document.querySelectorAll("#introName span").length'), 8);
    await wait('document.getElementById("brandIntro").hidden', 'brand intro completes');
    await send('Page.reload');
    await wait(`(${loginVisible}) && !document.querySelector('#introName span')`, 'the intro only plays once');
    assert.equal(await evaluate('location.hash'), '#login');
    assert.equal(await text('#loginTitle'), 'Tekrar hoş geldiniz');
    assert.equal(await evaluate('document.getElementById("workspace").hidden'), true);
    assert.equal(await evaluate('Boolean(document.getElementById("ticketsView"))'), false);
    await value('#loginLang', 'en');
    assert.equal(await text('#loginTitle'), 'Welcome back');
    if (process.env.DESKFLOW_LOGIN_SCREENSHOT) {
        await evaluate('document.fonts.ready.then(() => true)');
        await delay(430);
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        await fs.writeFile(process.env.DESKFLOW_LOGIN_SCREENSHOT, Buffer.from(shot.data, 'base64'));
    }
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".login-page")).gridTemplateColumns.split(" ").length'), 1);
    await theme('#loginTheme', 'light');
    await theme('#loginTheme', 'dark');
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1080, deviceScaleFactor: 1, mobile: false });
    await click('#loginSubmit');
    assert.match(await text('#loginError'), /Enter your username/);
    assert.equal(await evaluate('document.activeElement.id'), 'loginUsername');
    await value('#loginUsername', 'admin');
    await value('#loginPassword', 'incorrect');
    await click('#loginPasswordToggle');
    assert.equal(await evaluate('document.getElementById("loginPassword").type'), 'text');
    await click('#loginPasswordToggle');
    assert.equal(await evaluate('document.getElementById("loginPassword").type'), 'password');
    await click('#loginSubmit');
    assert.match(await text('#loginError'), /incorrect/);
    const enterLogin = async (remember = false) => {
        await value('#loginUsername', 'admin');
        await value('#loginPassword', 'admin');
        if (remember) await click('#loginRemember');
        await evaluate('document.getElementById("loginPassword").focus()');
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
        await wait('document.getElementById("dashboardView") && !document.getElementById("workspace").hidden', 'signed-in dashboard');
    };
    const marker = '["localStorage", "sessionStorage"].map(name => window[name].getItem("deskflow_demo_session"))';
    await enterLogin();
    assert.deepEqual(await evaluate(marker), [null, '1']);
    assert.equal(await evaluate('document.getElementById("loginPassword")?.value || ""'), '');
    await reload();
    assert.deepEqual(await evaluate(marker), [null, '1']);
    await click('.sidebar-profile summary');
    await click('.sidebar-profile [data-action="sign-out"]');
    await wait(loginVisible, 'sidebar sign-out');
    assert.deepEqual(await evaluate(marker), [null, null]);
    await evaluate('location.hash = "#reports"');
    await wait('location.hash === "#login"', 'protect reports after sign-out');
    const newTarget = await send('Target.createTarget', { url: 'about:blank' });
    const target = await until(async () => (await browserTargets(port)).find(item => item.id === newTarget.targetId), 'second browser tab');
    const second = await connect(target.webSocketDebuggerUrl);
    try {
        await second.send('Runtime.enable');
        await second.send('Page.navigate', { url: url.split('#')[0] + '#reports' });
        await until(() => second.evaluate(loginVisible), 'second tab initially locked');
        await send('Page.bringToFront');
        await enterLogin(true);
        await until(() => second.evaluate('document.getElementById("dashboardView") && !document.getElementById("workspace").hidden'), 'second tab follows remembered login');
        await second.evaluate('rememberDemoSession(false)');
        assert.deepEqual(await evaluate(marker), ['1', null]);

        await click('.sidebar-profile summary');
        await click('.sidebar-profile [data-action="sign-out"]');
        await wait(loginVisible, 'remembered sign-out in first tab');
        await until(() => second.evaluate(loginVisible), 'remembered sign-out in second tab');
        assert.deepEqual(await evaluate(marker), [null, null]);
        assert.deepEqual(await second.evaluate(marker), [null, null]);

        await signInForRestart(second, false);
        assert.equal(await evaluate(loginVisible), true, 'temporary sign-in stays in its tab');
        await enterLogin();
        assert.deepEqual(await evaluate(marker), [null, '1']);
        assert.deepEqual(await second.evaluate(marker), [null, '1']);
        await click('.sidebar-profile summary');
        await click('.sidebar-profile [data-action="sign-out"]');
        await wait(loginVisible, 'temporary sign-out in first tab');
        await until(() => second.evaluate(loginVisible), 'temporary sign-out in second tab');
        assert.deepEqual(await evaluate(marker), [null, null]);
        assert.deepEqual(await second.evaluate(marker), [null, null]);
        assert.deepEqual(second.errors, []);
    } finally {
        await send('Target.closeTarget', { targetId: newTarget.targetId });
        second.close();
    }
    await enterLogin(true);
    assert.deepEqual(await evaluate(marker), ['1', null]);
    await reload();
    assert.deepEqual(await evaluate(marker), ['1', null]);
    console.log('PASS login guard, localized validation, password toggle, Enter, both session stores, tab synchronization and sidebar sign-out');

    await click('#sidebarCollapse');
    await wait('document.getElementById("sidebar").offsetWidth === 76', 'collapsed sidebar');
    assert.equal(await evaluate('document.getElementById("sidebarCollapse").getAttribute("aria-expanded")'), 'false');
    assert.equal(await evaluate('document.querySelector(".nav-link.active").title'), 'Dashboard');
    await reload();
    await wait('document.getElementById("sidebar").offsetWidth === 76', 'collapsed sidebar saved');
    await click('#sidebarCollapse');
    await wait('document.getElementById("sidebar").offsetWidth > 200', 'expanded sidebar');
    await click('.header-profile summary');
    await wait('document.querySelector(".header-profile").open', 'header profile');
    await escape();
    assert.equal(await evaluate('document.querySelector(".header-profile").open'), false);
    assert.equal(await evaluate("document.querySelectorAll('#statsGrid .stat-card').length"), 8);
    const initial = await records();
    assert.equal(initial.length, 10);
    await value('#langSelect', 'en');
    assert.equal(await evaluate('document.getElementById("chartPeriod").value'), '30');
    await value('#chartPeriod', '90');
    assert.match(await text('#categoryLegend'), /Hardware/);
    const chartLayout = await evaluate(`(() => {
        const heights = selector => [...document.querySelectorAll(selector)].map(node => node.offsetHeight);
        const contained = [...document.querySelectorAll('#categoryChart circle, #priorityChart circle')].every(circle => {
            const edge = circle.r.baseVal.value + Number(circle.getAttribute('stroke-width')) / 2;
            const box = circle.ownerSVGElement.viewBox.baseVal;
            return circle.cx.baseVal.value + edge < box.width && circle.cy.baseVal.value + edge < box.height;
        });
        const chartsFit = [...document.querySelectorAll('.dashboard-charts .chart-svg')].every(svg => {
            const box = svg.getBoundingClientRect();
            const card = svg.closest('.chart-card').getBoundingClientRect();
            return box.left >= card.left && box.right <= card.right && box.bottom <= card.bottom;
        });
        return { stats: heights('.stat-card'), charts: heights('.chart-card'), contained, chartsFit };
    })()`);
    assert.equal(new Set(chartLayout.stats).size, 1);
    assert.equal(new Set(chartLayout.charts).size, 1);
    assert.ok(chartLayout.charts.every(height => height >= 300 && height <= 320));
    assert.equal(chartLayout.chartsFit, true);
    assert.equal(chartLayout.contained, true);
    assert.equal(await evaluate(`(() => {
        const saved = tickets;
        tickets = [];
        renderCharts();
        const messages = [...document.querySelectorAll('.chart-card .chart-empty:not([hidden]) > span')];
        const centered = messages.length === 3 && messages.every(message => {
            const content = message.getBoundingClientRect();
            const card = message.closest('.chart-card').getBoundingClientRect();
            return Math.abs(content.x + content.width / 2 - card.x - card.width / 2) < 1
                && Math.abs(content.y + content.height / 2 - card.y - card.height / 2) < 1;
        });
        tickets = saved;
        renderCharts();
        return centered;
    })()`), true, 'each empty message centers in its card');
    assert.ok(await evaluate('Boolean(document.querySelector("#weeklyChart .chart-trend"))'));
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await value('#chartPeriod', '7');
    assert.equal(await evaluate('[...document.querySelectorAll(".chart-bar, .chart-segment, .chart-trend")].some(shape => shape.getAnimations().length)'), false);
    await send('Emulation.setEmulatedMedia', { features: [] });
    await value('#chartPeriod', '90');
    assert.ok(await evaluate('[...document.querySelectorAll(".chart-bar, .chart-segment, .chart-trend")].some(shape => shape.getAnimations().length)'));
    await wait('![...document.querySelectorAll("#weeklyChart .chart-bar")].some(shape => shape.getAnimations().length)', 'bar draw complete');
    const chartPoint = await evaluate(`(() => {
        const box = document.querySelector('#weeklyChart .chart-bar rect').getBoundingClientRect();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    })()`);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...chartPoint });
    await wait('Boolean(document.querySelector(".chart-tooltip.show"))', 'chart tooltip follows a plotted value');
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
    console.log('PASS chart draws and reduced-motion chart updates');
    const capture = process.env.DESKFLOW_SCREENSHOT;
    if (capture) {
        await value('#chartPeriod', '30');
        await wait('document.querySelector("#sidebar").getBoundingClientRect().left >= -1');
        await evaluate('document.activeElement.blur(); document.fonts.ready.then(() => true)');
        await delay(500);
        const screenshot = await send('Page.captureScreenshot', { format: 'png' });
        await fs.writeFile(capture, Buffer.from(screenshot.data, 'base64'));
    }
    await evaluate('document.getElementById("globalSearch").focus()');
    await click('#globalSearch');
    await wait('document.activeElement.id === "commandInput"', 'search opens the command palette');
    assert.equal(await evaluate('document.getElementById("commandInput").getAttribute("aria-activedescendant")'), 'command-option-0');
    await key('ArrowDown', 'ArrowDown', 40);
    assert.equal(await evaluate('document.getElementById("commandInput").getAttribute("aria-activedescendant")'), 'command-option-1');
    await key('ArrowUp', 'ArrowUp', 38);
    await escape();
    assert.equal(await evaluate('document.activeElement.id'), 'globalSearch');
    await key('k', 'KeyK', 75, 2);
    await wait('document.activeElement.id === "commandInput"', 'Ctrl+K opens the command palette');
    await value('#commandInput', 'unmatched-command-test');
    assert.equal(await evaluate('document.getElementById("commandEmpty").hidden'), false);
    await value('#commandInput', 'bilgi guvenligi');
    await key('Enter', 'Enter', 13);
    await exists('#articleDetailOverlay.show');
    assert.match(await text('#adTitle'), /Bilgi güvenliği/i);
    await escape();
    await click('#globalSearch');
    await value('#commandInput', 'VPN');
    await key('Enter', 'Enter', 13);
    await exists('#ticketDetailOverlay.show');
    assert.match(await text('#tdTitle'), /VPN/i);
    await escape();
    await click('#globalSearch');
    await value('#commandInput', 'VPN');
    await evaluate('[...document.querySelectorAll(".command-option")].find(option => option.textContent.includes("Show matching tickets")).click()');
    await wait('location.hash === "#tickets" && document.getElementById("ticketFilterCount")?.textContent.trim() === "1 active filter"', 'matching tickets from the palette');
    assert.equal(await text('#ticketFilterCount'), '1 active filter');
    await click('#clearTicketFilters');
    await click('#globalSearch');
    await value('#commandInput', 'new support ticket');
    await key('Enter', 'Enter', 13);
    await exists('#ticketModal.show');
    await escape();
    await click('#globalSearch');
    await value('#commandInput', 'change theme');
    await key('Enter', 'Enter', 13);
    await wait('document.body.dataset.theme === "light" && !document.documentElement.classList.contains("theme-reveal")', 'theme from the palette');
    await evaluate('window.savedViewTransition = document.startViewTransition; document.startViewTransition = undefined');
    await theme('#themeToggle', 'dark');
    await evaluate('document.startViewTransition = window.savedViewTransition');
    await click('#globalSearch');
    await value('#commandInput', 'dashboard');
    await key('Enter', 'Enter', 13);
    await exists('#dashboardView.active');
    console.log('PASS command palette keyboard navigation, focus, no results, page, article, ticket, new ticket and theme actions');
    await route('dashboard');
    for (const [width, height] of [[2560, 1440], [1920, 1080], [1366, 768], [768, 1024], [390, 844]]) {
        await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
        for (const [hash, view] of [['dashboard', 'dashboard'], ['tickets', 'tickets'], ['reports', 'reports'], ['knowledge', 'knowledge'], ['settings', 'settings']]) {
            await route(hash, view);
            const overflow = await evaluate(`document.documentElement.scrollWidth <= innerWidth ? [] : [
                document.documentElement.scrollWidth,
                ...[...document.querySelectorAll('main, header, .view.active, .view.active > *, .top-bar > *')]
                    .filter(node => node.getBoundingClientRect().right > innerWidth + 1)
                    .map(node => node.id || node.className)]`);
            assert.deepEqual(overflow, [], hash + ' width ' + width);
            const clipped = await evaluate(`[...document.querySelectorAll('.chart-svg, .stat-card, .table-container')].some(node => {
                const box = node.getBoundingClientRect();
                return box.width > 0 && (box.left < -1 || box.right > innerWidth + 1);
            })`);
            assert.equal(clipped, false, hash + ' component bounds at ' + width);
            if (width === 1920 && hash === 'tickets') {
                assert.ok(await evaluate('Array.from(document.querySelectorAll("#ticketsView .table-container")).every(table => table.scrollWidth <= table.clientWidth + 1)'));
            }
        }
    }
    const schedule = await evaluate(`[...document.querySelectorAll('.wh-row')].map(row => ({
        enabled: row.querySelector('input[type="checkbox"]').checked,
        timesDisabled: [...row.querySelectorAll('input[type="time"]')].every(time => time.disabled),
        inputWidth: row.querySelector('input[type="time"]').getBoundingClientRect().width
    }))`);
    assert.equal(schedule.length, 7);
    assert.ok(schedule.every(row => row.enabled !== row.timesDisabled && row.inputWidth > 65));
    await route('tickets');
    const sizes = await evaluate(`[...document.querySelectorAll('.ticket-filters select')].map(select => select.offsetHeight)`);
    assert.equal(sizes.length, 6);
    assert.equal(new Set(sizes).size, 1);
    assert.equal(await evaluate('getComputedStyle(document.querySelector("#sidebar")).visibility'), 'hidden');
    await click('#menuToggle');
    assert.equal(await evaluate('document.querySelector("#menuToggle").getAttribute("aria-expanded")'), 'true');
    await wait('document.activeElement.dataset.page === "tickets"', 'mobile navigation focus').catch(async error => {
        const state = await evaluate(`(() => {
            const sidebar = document.querySelector('#sidebar');
            const link = sidebar.querySelector('.nav-link.active');
            return {
                hash: location.hash, focus: document.activeElement.outerHTML.slice(0, 150),
                sidebar: sidebar.className, visibility: getComputedStyle(link).visibility,
                target: link.dataset.page
            };
        })()`);
        throw new Error(error.message + ' ' + JSON.stringify(state));
    });
    assert.equal(await evaluate('getComputedStyle(document.querySelector("#sidebarOverlay")).display'), 'block');
    await escape();
    assert.equal(await evaluate('document.activeElement.id'), 'menuToggle');
    await click('#createTicketBtn');
    await exists('#ticketModal.show');
    assert.equal(await evaluate('document.activeElement.id'), 'ticketSubject');
    assert.ok(await evaluate('document.querySelector("#ticketModal .modal").getBoundingClientRect().width <= innerWidth'));
    await escape();
    assert.equal(await evaluate('Boolean(document.querySelector("#ticketModal.show"))'), false);
    await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    await evaluate(`(async () => {
        for (const hash of ['reports', 'knowledge', 'settings', 'dashboard', 'tickets']) {
            location.hash = hash;
            await new Promise(resolve => setTimeout(resolve, 3));
        }
    })()`);
    await exists('#ticketsView.active');
    console.log('PASS startup, relative fragments, route switches, 5 viewports and modal keyboard focus');

    await click('#notificationBell');
    await click('#clearNotificationsBtn');
    await wait('getComputedStyle(document.querySelector("#notificationBadge")).display === "none"');
    await click('#notificationBell');
    const staff = (await records('users')).find(user => user.role === 'agent');
    await click('#createTicketBtn');
    await value('#ticketSubject', 'QA Monitor <b>plain text</b>');
    await value('#ticketRequester', '  =1+2');
    await value('#ticketDepartment', 'Operations');
    await value('#ticketCategory', 'hardware');
    await value('#ticketPriority', 'high');
    await value('#ticketDescription', 'Check the display');
    await value('#ticketAssignee', staff.id);
    await click('#modalSubmit');
    await wait('document.querySelector("#allTicketsBody").textContent.includes("QA Monitor")');
    const created = (await records())[0];
    assert.equal(created.assignedTo, staff.id);
    assert.equal(await evaluate('Boolean(document.querySelector("#allTicketsBody b"))'), false);
    assert.equal(await evaluate('document.querySelector("#notificationBell svg").getAnimations().length'), 1);
    await click('#notificationBell');
    await click('#markAllReadBtn');
    await wait('document.querySelector("#notificationBadge").hidden');
    await click('#notificationList .notification-item');
    await exists('#ticketDetailOverlay #tdTitle');
    assert.ok((await text('#tdTitle')).includes(created.number));
    assert.match(await text('#tdMetadata'), /Operations/);
    assert.equal(await evaluate('document.querySelectorAll(".ticket-drawer progress").length'), 2);
    await value('#tdStatus', 'in_progress');
    await value('#tdPriority', 'low');
    await value('#tdResolution', 'Replaced cable');
    await click('#tdForm button[type=submit]');
    await wait('document.querySelector("#tdActivity").textContent.includes("Priority changed")');
    await value('#tdNote', 'Technician inspected the port');
    await click('#tdAddNote');
    await wait('document.querySelector("#tdNotes").textContent.includes("Technician inspected")');
    await value('#tdStatus', 'resolved');
    await click('#tdForm button[type=submit]');
    await wait('JSON.parse(localStorage.helpdesk_tickets)[0].status === "resolved"');
    assert.ok((await records())[0].slaCompletion);
    assert.ok((await records('notifications')).some(notification => notification.type === 'completed' && notification.ticketId === created.id));
    await escape();
    await value('#searchInput', 'QA Monitor');
    await wait('document.querySelectorAll("#allTicketsBody tr").length === 1');
    await value('#assigneeFilter', 'unassigned');
    assert.match(await text('#allTicketsBody'), /No support tickets|No tickets/i);
    await value('#assigneeFilter', 'staff:' + staff.id);
    assert.match(await text('#allTicketsBody'), /QA Monitor/);
    assert.equal(await text('#ticketFilterCount'), '2 active filters');
    await click('#clearTicketFilters');
    assert.equal(await text('#ticketFilterCount'), '0 active filters');
    assert.equal(await evaluate('document.getElementById("searchInput").value'), '');
    await reload('tickets');
    assert.equal((await records())[0].internalNotes.length, 1);
    if (await evaluate('Boolean(document.querySelector("#ticketDetailOverlay"))')) await escape();
    console.log('PASS tickets, assignment, filters, notes, activity, completion and notification link');

    await route('reports');
    await value('#reportPeriod', 'custom');
    assert.equal(await evaluate('getComputedStyle(document.querySelector("#reportFrom")).display === "none"'), false);
    const date = await evaluate(`dayKey(Date.parse(${JSON.stringify(created.createdAt)}))`);
    await value('#reportFrom', date);
    await value('#reportTo', date);
    const sameDay = await evaluate(`tickets.filter(ticket => dayKey(Date.parse(ticket.createdAt)) === ${JSON.stringify(date)})`);
    assert.equal(await text('#reportDetailsBody tr:first-child td:nth-child(2)'), String(sameDay.length));
    assert.match(await text('#workloadBody'), new RegExp(staff.name));
    const axis = await evaluate(`[...document.querySelectorAll('#volumeChart text[text-anchor="end"]')].map(node => node.textContent)`);
    assert.deepEqual(axis, Array.from({ length: sameDay.length + 1 }, (_, index) => String(index)));
    const staffCompleted = sameDay.filter(ticket => ticket.assignedTo === staff.id && ['closed', 'resolved'].includes(ticket.status)).length;
    assert.equal(await evaluate(`Array.from(document.querySelectorAll('#workloadBody tr')).find(row => row.cells[0].textContent === ${JSON.stringify(staff.name)}).cells[2].textContent`), String(staffCompleted));
    await click('#exportReportBtn');
    const csv = await downloaded('deskflow-report.csv');
    assert.match(csv, /QA Monitor/);
    assert.match(csv, /"'=1\+2"/);
    await value('#reportTo', '2000-01-01');
    assert.equal(await evaluate('document.querySelector("#exportReportBtn").disabled'), true);
    assert.equal(await evaluate('document.querySelector("#reportRangeError").hidden'), false);

    await route('knowledge');
    await click('#createArticleBtn');
    await value('#articleTitle', 'QA Article <i>plain</i>');
    await value('#articleCategory', 'faq');
    await value('#articleContent', 'Instructions <b>remain text</b>.');
    await click('#articleModalSubmit');
    await wait('document.querySelector("#articlesGrid").textContent.includes("QA Article")');
    await click('.kb-category[data-category="faq"]');
    await value('#kbSearch', 'remain text');
    await wait('document.querySelectorAll("#articlesGrid .article-card").length === 1');
    const articleActions = await evaluate(`Array.from(document.querySelectorAll('.article-footer .action-btn'), button => {
        const icon = button.querySelector('svg').getBoundingClientRect();
        return [button.offsetWidth, button.offsetHeight, icon.width > 0 && icon.height > 0];
    })`);
    assert.deepEqual(articleActions, [[36, 36, true], [36, 36, true], [36, 36, true]]);
    await click('[data-action="view-article"]');
    await exists('#articleDetailOverlay');
    assert.equal(await evaluate('Boolean(document.querySelector("#articleDetailOverlay .detail-text b"))'), false);
    assert.equal(await text('#adClose2'), 'Close');
    assert.ok(await evaluate(`(() => {
        const [category, status] = document.querySelectorAll('.article-detail-meta .detail-row');
        const left = category.getBoundingClientRect();
        const right = status.getBoundingClientRect();
        return left.top === right.top && left.right < right.left;
    })()`));
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
    assert.ok(await evaluate(`(() => {
        const bounds = document.querySelector('.article-detail-modal').getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= innerWidth;
    })()`));
    await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    await click('#adEdit');
    await value('#articleContent', 'Edited instructions');
    await click('#articleModalSubmit');
    await value('#kbSearch', 'QA Article');
    await wait('document.querySelector("#articlesGrid").textContent.includes("Edited instructions")');
    await click('[data-action="delete-article"]');
    await click('#deleteConfirm');
    await wait('!document.querySelector("#articlesGrid").textContent.includes("QA Article")');
    console.log('PASS reports, custom range, CSV download and knowledge base CRUD');

    await route('settings');
    await click('[data-section="notifications"]');
    await click('#notifyNewTicket');
    await click('#saveSettingsBtn');
    await wait('JSON.parse(localStorage.helpdesk_settings).notifications.notifyNewTicket === false');
    await click('[data-section="users"]');
    await click('[data-action="edit-user"][data-id="' + staff.id + '"]');
    await value('#uStatus', 'inactive');
    await click('#uForm button[type="submit"]');
    await wait(`JSON.parse(localStorage.helpdesk_users).some(user => user.id === ${JSON.stringify(staff.id)} && user.status === "inactive")`);
    await route('tickets');
    await click('#createTicketBtn');
    assert.equal(await evaluate(`Array.from(document.querySelector('#ticketAssignee').options).some(option => option.value === ${JSON.stringify(staff.id)})`), false);
    await escape();
    await click('[data-action="edit-ticket"][data-id="' + created.id + '"]');
    assert.equal(await evaluate('document.querySelector("#ticketAssignee").value'), staff.id);
    await escape();
    await route('settings');
    await click('[data-section="users"]');
    await click('[data-action="delete-user"][data-id="' + staff.id + '"]');
    await click('#deleteConfirm');
    await wait(`!JSON.parse(localStorage.helpdesk_users).some(user => user.id === ${JSON.stringify(staff.id)})`);
    assert.equal((await records())[0].assignedName, staff.name);
    await click('[data-section="data"]');
    await click('#exportDataBtn');
    const backup = await downloaded('deskflow-backup.json');
    await upload('{invalid json');
    await wait('document.querySelector("#toast").textContent.includes("Invalid")');
    assert.equal((await records()).length, initial.length + 1);
    await upload(JSON.stringify({ ...JSON.parse(backup), users: [{ id: 'bad' }] }));
    await wait('document.querySelector("#toast").textContent.includes("Invalid")');
    assert.equal((await records()).length, initial.length + 1);
    await upload(JSON.stringify({ tickets: [] }));
    await wait('JSON.parse(localStorage.helpdesk_tickets).length === 0');
    await route('reports');
    assert.equal(await evaluate('document.querySelectorAll("#reportsView .chart-empty:not([hidden])").length'), 4);
    assert.equal(await evaluate('document.querySelector("#workloadLegend").hidden'), true);
    await route('dashboard');
    assert.equal(await evaluate('document.querySelectorAll("#dashboardView .chart-empty:not([hidden])").length'), 3);
    await route('settings');
    await reload('settings');
    assert.equal((await records()).length, 0, 'empty storage must remain empty after refresh');
    await click('[data-section="data"]');
    await upload(backup);
    await wait('JSON.parse(localStorage.helpdesk_tickets).length === ' + (initial.length + 1));
    assert.equal((await records())[0].solutionNote, 'Replaced cable');
    assert.equal((await records())[0].assignedName, staff.name);
    await route('tickets');
    await click('[data-action="delete-ticket"][data-id="' + created.id + '"]');
    await click('#deleteConfirm');
    await wait('JSON.parse(localStorage.helpdesk_tickets).length === ' + initial.length);
    await click('#createTicketBtn');
    await value('#ticketSubject', 'QA Replacement');
    await value('#ticketRequester', 'Operations');
    await value('#ticketCategory', 'hardware');
    await value('#ticketPriority', 'critical');
    await value('#ticketDescription', 'Check the display again');
    await click('#modalSubmit');
    await wait('JSON.parse(localStorage.helpdesk_tickets)[0].subject === "QA Replacement"');
    const replacement = (await records())[0];
    assert.notEqual(replacement.number, created.number);
    assert.ok(!(await records('notifications')).some(notification => notification.type === 'new' && notification.ticketId === replacement.id));
    await click('[data-action="edit-ticket"][data-id="' + replacement.id + '"]');
    await value('#ticketSubject', 'QA Replacement edited');
    await click('#modalSubmit');
    await wait('JSON.parse(localStorage.helpdesk_tickets)[0].subject === "QA Replacement edited"');
    await theme('#themeToggle', 'light');
    await route('dashboard');
    await value('#chartPeriod', '90');
    const lightBar = await evaluate('getComputedStyle(document.querySelector("#weeklyChart rect")).fill');
    const contrast = () => evaluate(`(() => {
        const light = input => {
            const [r, g, b] = input.match(/\\d+(?:\\.\\d+)?/g).slice(0, 3).map(Number).map(channel => {
                const value = channel / 255;
                return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        return ['#createTicketBtn', '#chartPeriod', '#recentTicketsBody .status-badge'].map(selector => {
            const style = getComputedStyle(document.querySelector(selector));
            const pair = [light(style.color), light(style.backgroundColor)].sort((a, b) => a - b);
            return (pair[1] + 0.05) / (pair[0] + 0.05);
        });
    })()`);
    await wait('!document.body.classList.contains("theme-switching")', 'light transition finished');
    const lightContrast = await contrast();
    assert.ok(lightContrast.every(ratio => ratio >= 4.5), 'light mode text contrast: ' + lightContrast.join(', '));
    await theme('#themeToggle', 'dark');
    await wait('!document.body.classList.contains("theme-switching")', 'theme transition finished');
    const darkBar = await evaluate('getComputedStyle(document.querySelector("#weeklyChart rect")).fill');
    assert.notEqual(lightBar, darkBar, 'chart series colors follow the theme');
    const darkContrast = await contrast();
    assert.ok(darkContrast.every(ratio => ratio >= 4.5), 'dark mode text contrast: ' + darkContrast.join(', '));
    await theme('#themeToggle', 'light');
    await route('tickets');
    await value('#langSelect', 'tr');
    await reload('tickets');
    assert.equal(await evaluate('document.documentElement.lang'), 'tr');
    assert.equal(await evaluate('document.body.dataset.theme'), 'light');
    assert.equal(await text('#pageTitle'), 'Destek Talepleri');
    console.log('PASS JSON round trip, invalid imports, staff deletion, ticket edit/delete, counter, preferences and persistence');

    await route('settings');
    await click('[data-section="data"]');
    await evaluate(`window.qaNow = Date.parse('2026-12-07T06:12:00Z'); Date.now = () => window.qaNow;`);
    const alertTicket = {
        ...replacement, id: 'qa-sla-alert', updatedAt: '2026-12-07T06:00:00.000Z',
        createdAt: '2026-12-07T06:00:00.000Z', status: 'open', slaAlerts: [],
        firstResponseAt: null, resolvedAt: null, slaCompletion: null
    };
    await upload(JSON.stringify({ tickets: [alertTicket], notifications: [] }));
    await wait("JSON.parse(localStorage.helpdesk_tickets)[0].id === 'qa-sla-alert'");
    await evaluate('refreshSlaNotifications()');
    await evaluate('refreshSlaNotifications()');
    assert.deepEqual((await records('notifications')).map(notification => notification.type), ['slaWarning']);
    await evaluate(`window.qaNow = Date.parse('2026-12-07T06:16:00Z'); refreshSlaNotifications();`);
    await wait('JSON.parse(localStorage.helpdesk_notifications).length === 2');
    assert.equal((await records('notifications'))[0].type, 'slaBreach');
    await click('#notificationBell');
    await click('#clearNotificationsBtn');
    await wait('document.querySelector("#notificationBadge").hidden');
    await evaluate('refreshSlaNotifications()');
    assert.equal((await records('notifications')).length, 0);
    await click('#notificationBell');
    await click('[data-section="notifications"]');
    await click('#notifySlaBreach');
    await click('#saveSettingsBtn');
    await wait('!JSON.parse(localStorage.helpdesk_settings).notifications.notifySlaBreach');
    await evaluate(`window.qaNow = Date.parse('2026-12-07T10:01:00Z'); refreshSlaNotifications();`);
    assert.equal((await records('notifications')).length, 0);
    console.log('PASS live SLA warning, actual breach, preferences and persisted deduplication');

    await click('[data-section="data"]');
    const beforeReset = (await records('ticket_counter'));
    await click('#resetDataBtn');
    await click('#deleteConfirm');
    await wait('JSON.parse(localStorage.helpdesk_tickets).length === ' + initial.length);
    assert.equal((await records('ticket_counter')), beforeReset + initial.length);
    assert.equal((await records('notifications')).length, 0);
    console.log('PASS explicit demo reset retains the ticket counter');

    const savedTickets = await records();
    await click('.header-profile summary');
    await click('.header-profile [data-action="sign-out"]');
    await wait(loginVisible, 'header sign-out');
    assert.deepEqual(await evaluate(marker), [null, null]);
    assert.deepEqual(await records(), savedTickets);
    await evaluate('location.hash = "#dashboard"');
    await wait('location.hash === "#login" && !document.getElementById("dashboardView")', 'protect dashboard after sign-out');
    console.log('PASS header sign-out preserves tickets and removes the protected page');
}

async function enterpriseScenarios(cdp, url, downloads, stage) {
    const { evaluate, send } = cdp;
    const wait = (expression, label) => until(() => evaluate(expression), label || expression);
    const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const input = (selector, value) => evaluate(`{
        const node = document.querySelector(${JSON.stringify(selector)});
        node.value = ${JSON.stringify(value)};
        node.dispatchEvent(new Event('input', { bubbles: true }));
        node.dispatchEvent(new Event('change', { bubbles: true }));
    }`);
    const route = async name => {
        await evaluate(`location.hash = ${JSON.stringify('#' + name)}`);
        await wait(`document.querySelector('#deskPage.active')?.dataset.route === ${JSON.stringify(name)}`, 'route ' + name);
    };
    await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, mobile: false, deviceScaleFactor: 1 });
    await send('Page.navigate', { url });
    await signInForRestart(cdp, true);
    await wait('document.getElementById("login-container").hidden', 'workspace ready');
    assert.equal(await evaluate('document.querySelectorAll(".desk-nav-group").length'), 4);
    await click('[data-group="operations"] > button');
    assert.equal(await evaluate('document.querySelector("[data-group=operations] .desk-nav-fold").inert'), true);
    await route('my-tickets');
    assert.equal(await evaluate('document.querySelector("[data-group=operations] .desk-nav-fold").inert'), false);
    await route('inbox');
    await click('[data-desk-tab="unassigned"]');
    const ticketId = await evaluate('document.querySelector("[data-desk-action=claim]").dataset.id');
    const currentTicket = `JSON.parse(localStorage.helpdesk_tickets).find(record => record.id === ${JSON.stringify(ticketId)})`;
    await click('[data-desk-action="claim"]');
    await wait(`${currentTicket}.assignedTo === deskActor().id`, 'claimed ticket');
    await route('my-tickets');
    assert.equal(await evaluate(`!!document.querySelector('#deskContent [data-id="${ticketId}"]')`), true);
    await click(`[data-desk-action="ticket"][data-id="${ticketId}"]`);
    await wait('document.getElementById("tdStatus")', 'ticket drawer');
    await input('#tdStatus', 'pending');
    await click('#tdForm button[type=submit]');
    await wait(`${currentTicket}.status === "pending"`, 'pending ticket');
    await click('#tdClose');
    await click('[data-desk-tab="pending"]');
    assert.equal(await evaluate(`!!document.querySelector('#deskContent [data-id="${ticketId}"]')`), true);
    await route('notifications');
    const notificationLayout = () => evaluate(`(() => {
        const table = document.querySelector('#deskContent .desk-table');
        const row = table.tBodies[0].rows[0];
        return {
            messageShare: row.cells[0].getBoundingClientRect().width / table.getBoundingClientRect().width,
            fits: table.parentElement.scrollWidth <= table.parentElement.clientWidth + 1,
            dateColumn: row.cells[1].getClientRects().length > 0,
            mobileDate: row.querySelector('.desk-notice-mobile-time').getClientRects().length > 0,
            actions: row.querySelector('.desk-actions').getClientRects().length > 0
        };
    })()`);
    const desktopNotifications = await notificationLayout();
    assert.ok(desktopNotifications.messageShare > .55, 'notification text uses most of the desktop width');
    assert.equal(desktopNotifications.fits && desktopNotifications.dateColumn && !desktopNotifications.mobileDate, true);
    await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 720, mobile: false, deviceScaleFactor: 1 });
    const mobileNotifications = await notificationLayout();
    assert.equal(mobileNotifications.fits && !mobileNotifications.dateColumn && mobileNotifications.mobileDate && mobileNotifications.actions, true);
    assert.ok(await evaluate('document.getElementById("pageTitle").getBoundingClientRect().right <= document.getElementById("globalSearch").getBoundingClientRect().left'), 'notification title and header controls do not overlap');
    await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, mobile: false, deviceScaleFactor: 1 });
    await click('[data-desk-tab="assignment"]');
    await wait('document.querySelector("[data-desk-action=read]")', 'new assignment notification');
    await click('[data-desk-action="read-all"]');
    await wait('document.getElementById("notificationBadge").hidden', 'notifications synchronized');
    await click('[data-desk-tab="all"]');
    await click('[data-desk-action="create-test-notification"]');
    await wait('document.querySelector("#deskContent tbody .notification-test") && document.getElementById("notificationBadge").textContent === "1"', 'test notification reaches the list and bell');
    assert.equal(await evaluate('document.querySelector("#notificationList .notification-test + .notification-content .notification-title").textContent'), 'Test bildirimi');
    const firstTestNotice = await evaluate('JSON.parse(localStorage.helpdesk_notifications).find(item => item.type === "test").id');
    await click('[data-desk-action="create-test-notification"]');
    await wait(`JSON.parse(localStorage.helpdesk_notifications).find(item => item.type === 'test').id !== ${JSON.stringify(firstTestNotice)}`, 'test notification refreshed');
    assert.equal(await evaluate('JSON.parse(localStorage.helpdesk_notifications).filter(item => item.type === "test").length'), 1);
    await route('sla');
    assert.equal(await evaluate('document.querySelectorAll("#deskSummary .stat-card").length'), 6);
    assert.ok(await evaluate('document.querySelectorAll("#deskContent [data-sla-ticket]").length > 0'));
    await input('#langSelect', 'en');
    assert.equal(await evaluate('document.getElementById("pageTitle").textContent'), 'SLA Monitoring');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, mobile: false, deviceScaleFactor: 1 });
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, mobile: false, deviceScaleFactor: 1 });
    console.log('PASS stage 1: grouped sidebar, Inbox claim, My Tickets, notifications, SLA and responsive layout');
    if (stage < 2) return;

    const field = (name, value) => input('#desk-field-' + name, value);
    const submit = () => click('#deskForm button[type="submit"]');
    const deskRecords = route => `JSON.parse(localStorage.helpdesk_service_desk).${route}`;
    const admin = await evaluate('deskActor().id');
    await route('assets');
    await click('[data-desk-action="add-entity"]');
    await field('name', 'QA Desk Asset');
    await field('type', 'laptop');
    await field('status', 'in_use');
    await field('userId', admin);
    await field('maintenanceNote', 'Battery check');
    await submit();
    const assetRecord = `${deskRecords('assets')}.find(item => item.name === 'QA Desk Asset')`;
    await wait(assetRecord, 'asset saved');
    const assetId = await evaluate(`${assetRecord}.id`);
    await input('#deskToolbar [name="search"]', 'QA Desk Asset');
    assert.equal(await evaluate('document.querySelectorAll("#deskContent tbody tr").length'), 1);
    await click('[data-desk-action="export-assets"]');
    const csv = await until(() => fs.readFile(path.join(downloads, 'deskflow-assets.csv'), 'utf8').catch(() => ''), 'asset csv');
    assert.match(csv, /QA Desk Asset/);
    await click('[data-desk-action="view-entity"]');
    assert.match(await evaluate('document.getElementById("deskDialog").textContent'), /Battery check/);
    await click('#deskDialogClose');
    await route('users');
    await click(`[data-desk-action="view-entity"][data-id="${admin}"]`);
    assert.match(await evaluate('document.getElementById("deskDialog").textContent'), /QA Desk Asset/);
    await click('#deskDialog [data-desk-action="edit-entity"]');
    await input('#uPosition', 'Service Desk Lead');
    await click('#uForm button[type="submit"]');
    await wait(`JSON.parse(localStorage.helpdesk_users).find(item => item.id === '${admin}').position === 'Service Desk Lead'`, 'shared user record');

    await route('teams');
    await click('[data-desk-action="add-entity"]');
    await field('name', 'QA Desk Team');
    await field('leadId', admin);
    await submit();
    const teamRecord = `${deskRecords('teams')}.find(item => item.name === 'QA Desk Team')`;
    await wait(teamRecord, 'team saved');
    const teamId = await evaluate(`${teamRecord}.id`);
    assert.deepEqual(await evaluate(`${teamRecord}.members`), [admin]);
    await evaluate(`editTicket('${ticketId}')`);
    await input('#ticketAsset', assetId);
    await input('#ticketTeam', teamId);
    await input('#ticketRequesterRecord', admin);
    await click('#modalSubmit');
    await wait(`${currentTicket}.assetId === '${assetId}' && ${currentTicket}.teamId === '${teamId}'`, 'ticket links saved');
    await click(`[data-desk-action="view-entity"][data-id="${teamId}"]`);
    await click('#deskDialog [data-desk-action="team-filter"]');
    await wait(`document.getElementById('teamFilter')?.value === '${teamId}'`, 'team ticket filter');
    assert.equal(await evaluate('document.querySelectorAll("#allTicketsBody tr[data-ticket-row]").length'), 1);
    await route('assets');
    await click(`[data-desk-action="delete-entity"][data-id="${assetId}"]`);
    await click('#deleteConfirm');
    await wait(`!${assetRecord} && ${currentTicket}.assetId === null`, 'asset deletion clears ticket reference');
    console.log('PASS stage 2: assets, CSV, user directory, shared requester profile, team assignments and relationship cleanup');
    if (stage < 3) return;

    await route('incidents');
    assert.ok(await evaluate('document.querySelectorAll("#deskContent .desk-demo").length >= 6'));
    await click('[data-desk-action="add-entity"]');
    await field('title', 'QA VPN incident');
    await field('service', 'Remote Access');
    await field('description', 'Demo outage scenario');
    await field('ticketIds', ticketId);
    await submit();
    const incidentRecord = `${deskRecords('incidents')}.find(item => item.title === 'QA VPN incident')`;
    await wait(incidentRecord, 'incident saved');
    const incidentId = await evaluate(`${incidentRecord}.id`);
    await click(`[data-desk-action="view-entity"][data-id="${incidentId}"]`);
    assert.equal(await evaluate(`!!document.querySelector('#deskDialog [data-id="${ticketId}"]')`), true);
    await click('#deskDialog [data-desk-action="edit-entity"]');
    await field('status', 'monitoring');
    await field('cause', 'Demo configuration error');
    await submit();
    await wait(`${incidentRecord}.status === 'monitoring'`, 'incident status updated');
    await click(`[data-desk-action="view-entity"][data-id="${incidentId}"]`);
    await click('#deskDialog [data-desk-action="incident-close"]');
    await wait(`${incidentRecord}.status === 'closed' && ${incidentRecord}.resolvedAt`, 'incident closed');
    assert.match(await evaluate('document.getElementById("deskDialog").textContent'), /Demo configuration error/);
    await click('#deskDialogClose');

    await route('catalog');
    assert.equal(await evaluate('document.querySelectorAll(".desk-catalog-card").length'), 10);
    await click('[data-desk-action="catalog-request"][data-id="network"]');
    assert.equal(await evaluate('document.getElementById("ticketCategory").value'), 'network');
    assert.equal(await evaluate('document.getElementById("ticketSubject").value'), 'Report Network Issue');
    await click('#modalCancel');
    await click('[data-desk-action="catalog-request"][data-id="vpn"]');
    assert.equal(await evaluate('document.getElementById("desk-field-type").value'), 'vpn');
    await field('title', 'QA Catalogue request');
    await field('requesterId', admin);
    await field('description', 'VPN access for the demo environment');
    await submit();
    const requestRecord = `${deskRecords('requests')}.find(item => item.title === 'QA Catalogue request')`;
    await wait(`${requestRecord}?.status === 'requested' && ${requestRecord}.catalogId === 'vpn'`, 'catalog request');
    const requestId = await evaluate(`${requestRecord}.id`);
    await route('requests');
    await click(`[data-desk-action="view-entity"][data-id="${requestId}"]`);
    for (const status of ['pending_approval', 'approved', 'in_progress', 'completed']) {
        await click(`#deskDialog [data-desk-action="request-${status}"]`);
        await wait(`${requestRecord}.status === '${status}'`, 'request transition ' + status);
    }
    assert.equal(await evaluate(`${requestRecord}.history.length`), 5);
    assert.ok(await evaluate(`${requestRecord}.completedAt`));
    await click('#deskDialogClose');
    console.log('PASS stage 3: incident creation, links, edit and close, catalogue prefills and service request approval');
    if (stage < 4) return;

    await route('activity');
    const kinds = await evaluate(`${deskRecords('audit')}.map(entry => entry.kind)`);
    for (const kind of ['login', 'assignment', 'status', 'teamAssignment', 'incidentCreate', 'approval', 'assetCreate', 'assetAssignment']) assert.ok(kinds.includes(kind), kind);
    await input('#deskToolbar [name="kind"]', 'approval');
    assert.match(await evaluate('document.getElementById("deskContent").textContent'), /Service request approved/);
    await input('#deskToolbar [name="from"]', '2099-01-01');
    assert.match(await evaluate('document.getElementById("deskContent").textContent'), /No records/);
    await input('#deskToolbar [name="from"]', '');
    await click('[data-desk-action="audit-open"]');
    await wait('document.querySelector("#deskDialog.show") && location.hash.startsWith("#requests?record=")', 'activity record link');
    await click('#deskDialogClose');
    const search = async (query, group) => {
        await click('#globalSearch');
        await input('#commandInput', query);
        await wait(`!!document.querySelector(${JSON.stringify('.command-group[aria-label="' + group + '"] .command-option')})`, `global group ${group}`);
    };
    for (const [query, group] of [['QA VPN incident', 'Incident Management'], ['QA Catalogue request', 'Service Requests'],
        ['Demo Laptop', 'Asset Management'], ['Service Desk Lead', 'Users'], ['QA Desk Team', 'Support Teams'], ['VPN Access', 'Service Catalogue']]) {
        await search(query, group);
        await click('#commandClose');
    }
    await search('QA VPN incident', 'Incident Management');
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await wait('document.querySelector("#deskDialog.show") && location.hash.startsWith("#incidents?record=")', 'command opens incident detail');
    assert.match(await evaluate('document.getElementById("deskDialogTitle").textContent'), /QA VPN incident/);
    await click('#deskDialogClose');
    assert.equal(await evaluate(`${deskRecords('audit')}.some(entry => entry.detail.includes('Demo configuration error'))`), false);
    console.log('PASS stage 4: activity events, filters, record links and grouped global search');
    if (stage < 5) return;

    await route('assets');
    await click('[data-desk-action="add-entity"]');
    await field('name', 'QA retained monitor');
    await field('type', 'monitor');
    await field('status', 'available');
    await submit();
    const retainedAsset = `${deskRecords('assets')}.find(item => item.name === 'QA retained monitor')`;
    await wait(retainedAsset, 'retained asset saved');
    const retainedId = await evaluate(`${retainedAsset}.id`);
    await click(`[data-desk-action="edit-entity"][data-id="${retainedId}"]`);
    await field('status', 'maintenance');
    await field('maintenanceNote', 'Demo calibration');
    await submit();
    await wait(`${retainedAsset}.status === 'maintenance' && ${retainedAsset}.history.length === 2`, 'asset edit and maintenance history');
    await input('#deskToolbar [name="type"]', 'monitor');
    await input('#deskToolbar [name="status"]', 'maintenance');
    assert.match(await evaluate('document.getElementById("deskContent").textContent'), /QA retained monitor/);
    await evaluate(`editTicket('${ticketId}')`);
    await input('#ticketAsset', retainedId);
    await click('#modalSubmit');
    await wait(`${currentTicket}.assetId === '${retainedId}'`, 'maintained asset links to ticket');

    await route('requests');
    await click('[data-desk-action="add-entity"]');
    await field('title', 'QA decline path');
    await field('type', 'license');
    await field('requesterId', admin);
    await field('description', 'Demo rejection test');
    await submit();
    const declinedRequest = `${deskRecords('requests')}.find(item => item.title === 'QA decline path')`;
    await wait(declinedRequest, 'decline request created');
    const declinedId = await evaluate(`${declinedRequest}.id`);
    await click(`[data-desk-action="view-entity"][data-id="${declinedId}"]`);
    await click('#deskDialog [data-desk-action="request-pending_approval"]');
    await wait(`${declinedRequest}.status === 'pending_approval'`, 'awaiting approval');
    await click('#deskDialog [data-desk-action="request-rejected"]');
    await wait(`${declinedRequest}.status === 'rejected'`, 'rejection');
    assert.equal(await evaluate('document.querySelectorAll("#deskDialog [data-desk-action^=request-]").length'), 0);
    await click('#deskDialogClose');

    await evaluate("location.hash='#settings'");
    await wait('document.querySelector("#settingsView.active")', 'settings loaded');
    await click('[data-section="data"]');
    await click('#exportDataBtn');
    const backupText = await until(() => fs.readFile(path.join(downloads, 'deskflow-backup.json'), 'utf8').catch(() => ''), 'v2 backup');
    const backup = JSON.parse(backupText);
    assert.equal(backup.version, 2);
    assert.ok(backup.serviceDesk.audit.some(item => item.kind === 'rejection'));
    assert.ok(backup.serviceDesk.incidents.some(item => item.id === incidentId));
    assert.ok(backup.tickets.some(item => item.id === ticketId && item.assetId === retainedId && item.teamId === teamId));

    await route('teams');
    await click(`[data-desk-action="edit-entity"][data-id="${teamId}"]`);
    await field('leadId', '');
    await field('members', '');
    await submit();
    await wait(`${currentTicket}.teamId === null && ${currentTicket}.assignedTo === '${admin}'`, 'removing a member detaches the incompatible team');
    await route('incidents');
    await click(`[data-desk-action="delete-entity"][data-id="${incidentId}"]`);
    await click('#deleteConfirm');
    await wait(`!${incidentRecord}`, 'incident deleted');
    await route('requests');
    await click(`[data-desk-action="edit-entity"][data-id="${declinedId}"]`);
    await field('description', 'Updated rejection example');
    await submit();
    await wait(`${declinedRequest}.description === 'Updated rejection example' && ${declinedRequest}.status === 'rejected'`, 'request editing preserves the decision');
    await click(`[data-desk-action="delete-entity"][data-id="${declinedId}"]`);
    await click('#deleteConfirm');
    await wait(`!${declinedRequest}`, 'request deleted');

    // Simulate old storage only inside the isolated test profile, then reload through migration.
    const legacyActor = 'legacy-admin-example';
    await evaluate(`{
        localStorage.removeItem('helpdesk_service_desk');
        localStorage.helpdesk_tickets = JSON.stringify(JSON.parse(localStorage.helpdesk_tickets).map(({ assetId, teamId, requesterId, catalogId, ...ticket }) =>
            ({ ...ticket, assignedTo: ticket.assignedTo === '${admin}' ? '${legacyActor}' : ticket.assignedTo })));
        localStorage.helpdesk_users = JSON.stringify(JSON.parse(localStorage.helpdesk_users).map(({ position, createdAt, ...user }) =>
            user.id === '${admin}' ? { ...user, id: '${legacyActor}', email: 'ayse@company.com' } : user));
    }`);
    await send('Page.reload');
    await wait(`JSON.parse(localStorage.getItem('helpdesk_service_desk'))?.actorId === '${legacyActor}' && !document.getElementById('workspace').hidden`, 'legacy data migrated');
    assert.equal(await evaluate(`${currentTicket}.assignedTo`), legacyActor);
    assert.equal(await evaluate(`${currentTicket}.status`), 'pending');
    assert.equal(await evaluate(`${deskRecords('incidents')}.length`), 0, 'existing workspaces start without automatic sample additions');

    await evaluate("location.hash='#settings'");
    await wait('document.querySelector("#settingsView.active")', 'settings after migration');
    await click('[data-section="data"]');
    const uploadBackup = data => evaluate(`{
        const file = document.getElementById('importFile');
        const transfer = new DataTransfer();
        transfer.items.add(new File([${JSON.stringify(JSON.stringify(data))}], 'enterprise-test.json', { type: 'application/json' }));
        file.files = transfer.files;
        file.dispatchEvent(new Event('change', { bubbles: true }));
    }`);
    await uploadBackup(backup);
    await wait(`${incidentRecord} && ${currentTicket}.teamId === '${teamId}' && ${currentTicket}.assetId === '${retainedId}'`, 'v2 restore');
    assert.ok(await evaluate(`${deskRecords('audit')}.some(item => item.kind === 'import')`));
    assert.equal(await evaluate(`${requestRecord}.status`), 'completed');
    assert.equal(await evaluate(`${declinedRequest}.status`), 'rejected');
    await uploadBackup({ ...backup, serviceDesk: { ...backup.serviceDesk, teams: null } });
    await wait('document.querySelector("#toast.show.error")', 'malformed v2 rejected');
    assert.equal(await evaluate(`${currentTicket}.teamId`), teamId);
    await click('[data-section="data"]');
    const storedBeforeDemo = await evaluate(`({ user: JSON.parse(localStorage.helpdesk_users).find(item => item.id === '${admin}'),
        ticket: ${currentTicket}, settings: localStorage.helpdesk_settings })`);
    await click('#loadDemoDataBtn');
    await wait('document.querySelector("#deleteModal.show #deleteConfirm.btn-primary")', 'demo data requires confirmation');
    await click('#deleteCancel');
    assert.equal(await evaluate('JSON.parse(localStorage.helpdesk_tickets).some(item => item.id.startsWith("deskflow-demo-sample-"))'), false, 'cancelling demo load leaves the store intact');
    await click('#loadDemoDataBtn');
    await click('#deleteConfirm');
    await wait(`${deskRecords('audit')}.some(entry => entry.kind === 'demoLoad')`, 'demo samples added');
    assert.deepEqual(await evaluate(`({ user: JSON.parse(localStorage.helpdesk_users).find(item => item.id === '${admin}'),
        ticket: ${currentTicket}, settings: localStorage.helpdesk_settings })`), storedBeforeDemo, 'demo additions preserve existing records');
    await click('#loadDemoDataBtn');
    await click('#deleteConfirm');
    await wait('document.getElementById("toast").textContent.includes(t("js.demoAlreadyLoaded"))', 'repeat demo load is idempotent');
    await route('notifications');
    const deletedNotice = await evaluate('document.querySelector("[data-desk-action=delete-notification]").dataset.id');
    await click('[data-desk-action="delete-notification"]');
    await click('#deleteConfirm');
    await wait(`!JSON.parse(localStorage.helpdesk_notifications).some(item => item.id === '${deletedNotice}')`, 'notification removed from the shared store');

    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, mobile: false, deviceScaleFactor: 1 });
    const menuRoutes = ['dashboard', 'inbox', 'notifications', 'tickets', 'my-tickets', 'incidents', 'requests', 'sla',
        'assets', 'users', 'teams', 'knowledge', 'catalog', 'reports', 'activity', 'settings'];
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#sidebarNav .nav-link")].map(link => link.dataset.page)'), menuRoutes);
    const originalViews = { dashboard: '#dashboardView', tickets: '#ticketsView', knowledge: '#knowledgeView', reports: '#reportsView', settings: '#settingsView' };
    for (const name of menuRoutes) {
        await click(`#sidebarNav [data-page="${name}"]`);
        const view = originalViews[name] ? `document.querySelector('${originalViews[name]}.active')` : `document.querySelector('#deskPage.active')?.dataset.route === '${name}'`;
        await wait(`location.hash === '#${name}' && document.querySelector('#sidebarNav [aria-current="page"]')?.dataset.page === '${name}' && (${view})`, name + ' sidebar link');
    }
    await evaluate(`editUser('${admin}')`);
    await input('#uName', 'QA $& Account Owner');
    await click('#uForm button[type="submit"]');
    await wait('document.querySelector(".header-profile .profile-label strong").textContent === "QA $& Account Owner"', 'updated demo profile');
    await click('#sidebarNav [data-page="dashboard"]');
    await wait('document.getElementById("dashboardWelcome")?.textContent.includes("QA $& Account Owner")', 'dashboard uses the same account owner');
    const dashboardRate = await evaluate('document.getElementById("slaComplianceValue").dataset.statValue');
    await click('#sidebarNav [data-page="sla"]');
    await wait('document.querySelector("#deskPage.active")?.dataset.route === "sla"', 'SLA view opened from sidebar');
    const slaCards = await evaluate('[...document.querySelectorAll("#deskSummary .stat-value")].map(node => node.textContent)');
    assert.equal(slaCards[4], `${dashboardRate}%`, 'SLA pages use the same completed-ticket compliance');
    assert.match(await evaluate(`document.querySelector('[data-i18n="desk.slaScope"]').textContent`), /Counters cover all dates/);
    await click('[data-desk-tab="breach"]');
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#deskSummary .stat-value")].map(node => node.textContent)'), slaCards, 'SLA table filters do not change counters');
    console.log('PASS confirmed additive demo data, matching identity, SLA scope and all 16 sidebar links');

    for (const [width, lang, theme] of [[1440, 'en', 'dark'], [390, 'tr', 'light']]) {
        await send('Emulation.setDeviceMetricsOverride', { width, height: 844, mobile: false, deviceScaleFactor: 1 });
        await input('#langSelect', lang);
        if (await evaluate('document.body.dataset.theme') !== theme) await evaluate('toggleTheme()');
        await wait(`document.body.dataset.theme === '${theme}' && !document.documentElement.classList.contains('theme-reveal')`);
        for (const name of ['inbox', 'notifications', 'my-tickets', 'sla', 'assets', 'users', 'teams', 'incidents', 'requests', 'catalog', 'activity']) {
            await route(name);
            assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `${name} at ${width}px`);
            if (width === 1440 && ['inbox', 'sla'].includes(name)) {
                assert.ok(await evaluate('((table) => table.scrollWidth <= table.clientWidth + 1)(document.querySelector("#deskContent .table-container"))'), `${name} columns fit on desktop`);
            }
            assert.ok((await evaluate('document.getElementById("pageTitle").textContent')).trim().length > 1);
        }
    }
    await evaluate('signOut()');
    await wait(`${deskRecords('audit')}.some(entry => entry.kind === 'logout') && !document.getElementById('login-container').hidden`, 'logout recorded');
    console.log('PASS stage 5: rejection flow, relationship updates, v1 migration, v2 restore, invalid backups, both themes and mobile routes');
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
