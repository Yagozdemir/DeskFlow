const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('HTML fragments avoid Live Server reload injection', () => {
    const project = path.resolve(__dirname, '..');
    for (const directory of ['components', 'pages']) {
        const folder = path.join(project, directory);
        for (const filename of fs.readdirSync(folder).filter(name => name.endsWith('.html'))) {
            const html = fs.readFileSync(path.join(folder, filename), 'utf8');
            // Live Server injects into exact SVG end tags; a space before > keeps fragments intact.
            assert.doesNotMatch(html, /<\/(?:body|head|svg)>/i, directory + '/' + filename);
        }
    }
});

function app() {
    function storage() {
        const records = new Map();
        return {
            getItem: key => records.get(key) ?? null,
            setItem: (key, value) => records.set(key, String(value)),
            removeItem: key => records.delete(key)
        };
    }
    const localStorage = storage();
    const sessionStorage = storage();
    const context = vm.createContext({
        localStorage,
        sessionStorage,
        structuredClone,
        window: { matchMedia: () => ({ matches: false }) },
        document: { readyState: 'loading', addEventListener() {} }
    });
    for (const file of ['service-desk.js', 'app.js']) {
        const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
        vm.runInContext(source, context, { filename: file });
    }
    return {
        run: code => vm.runInContext(code, context),
        localStorage,
        sessionStorage
    };
}

test('an unchecked sign-in preserves a remembered marker shared with another tab', () => {
    const { run, localStorage, sessionStorage } = app();
    run('rememberDemoSession(true)');
    run('rememberDemoSession(false)');
    assert.equal(localStorage.getItem('deskflow_demo_session'), '1');
    assert.equal(sessionStorage.getItem('deskflow_demo_session'), null);
    run('clearDemoSession()');
    run('rememberDemoSession(false)');
    assert.equal(localStorage.getItem('deskflow_demo_session'), null);
    assert.equal(sessionStorage.getItem('deskflow_demo_session'), '1');
});

test('invalid demo markers are removed without changing tickets or preferences', () => {
    const { run, localStorage, sessionStorage } = app();
    localStorage.setItem('deskflow_demo_session', 'legacy-invalid');
    sessionStorage.setItem('deskflow_demo_session', '{}');
    localStorage.setItem('helpdesk_tickets', '[{"id":"saved"}]');
    localStorage.setItem('helpdesk_theme', 'dark');
    assert.equal(run('hasDemoSession()'), false);
    assert.equal(localStorage.getItem('deskflow_demo_session'), null);
    assert.equal(sessionStorage.getItem('deskflow_demo_session'), null);
    assert.equal(localStorage.getItem('helpdesk_tickets'), '[{"id":"saved"}]');
    assert.equal(localStorage.getItem('helpdesk_theme'), 'dark');
});

const ticket = {
    id: 'test-id', number: 'HD-2026-0007', status: 'open', priority: 'critical',
    subject: 'Monitor unavailable', requester: 'Operations', department: 'IT',
    description: 'No display', category: 'hardware',
    createdAt: '2026-12-11T14:55:00.000Z', updatedAt: '2026-12-11T14:55:00.000Z'
};

test('Istanbul business time includes the next working day and excludes the weekend', () => {
    const { run } = app();
    assert.equal(run(`businessElapsed(Date.parse('2026-12-11T14:55Z'), Date.parse('2026-12-14T06:10Z'))`), 15 * 60000);
    assert.equal(run(`businessElapsed(Date.parse('2026-12-12T09:00Z'), Date.parse('2026-12-13T15:00Z'))`), 0);
    assert.equal(run(`businessElapsed(Date.parse('2026-12-14T04:00Z'), Date.parse('2026-12-14T06:30Z'))`), 30 * 60000);
});

test('custom working days and both New York DST transitions use actual business minutes', () => {
    const { run } = app();
    run(`settings.timezone = 'America/New_York';
        settings.workingHours = [{ day: 0, enabled: true, start: '01:00', end: '04:00' }];`);
    assert.equal(run(`businessElapsed(Date.parse('2026-03-08T00:00Z'), Date.parse('2026-03-09T00:00Z'))`), 2 * 3600000);
    assert.equal(run(`businessElapsed(Date.parse('2026-11-01T00:00Z'), Date.parse('2026-11-02T00:00Z'))`), 4 * 3600000);
    run(`settings.workingHours[0].start = '02:30';`);
    assert.equal(run(`businessElapsed(Date.parse('2026-03-08T00:00Z'), Date.parse('2026-03-09T00:00Z'))`), 30 * 60000);
});

test('first response warnings and breaches use working time and the exact target boundary', () => {
    const { run } = app();
    run(`const ticket = ${JSON.stringify(ticket)};`);
    assert.equal(run(`slaFor(ticket, Date.parse('2026-12-13T09:00Z')).state`), 'ok');
    assert.equal(run(`slaFor(ticket, Date.parse('2026-12-14T06:07Z')).state`), 'warning');
    assert.equal(run(`slaFor(ticket, Date.parse('2026-12-14T06:10Z')).firstResponse.remaining`), 0);
    assert.equal(run(`slaFor(ticket, Date.parse('2026-12-14T06:10:00.001Z')).state`), 'breach');
});

test('completion freezes both targets; a late response still fails compliance', () => {
    const { run } = app();
    run(`const ticket = { ...${JSON.stringify(ticket)}, status: 'resolved',
        firstResponseAt: '2026-12-14T06:11:00.000Z', resolvedAt: '2026-12-14T06:12:00.000Z',
        updatedAt: '2026-12-14T06:12:00.000Z' };
        ticket.slaCompletion = freezeSla(ticket);
        settings.timezone = 'UTC';
        settings.sla.critical.firstResponse = 120;`);
    assert.equal(run('slaFor(ticket).firstResponse.elapsed'), 16 * 60000);
    assert.equal(run('slaFor(ticket).firstResponse.limit'), 15 * 60000);
    assert.equal(run('avgResolutionMs([ticket])'), 17 * 60000);
    assert.equal(run('slaCompliance([ticket])'), 0);
    assert.equal(run('slaCompliance([])'), null);
});

test('reopening preserves the original clock and resolution can be frozen again', () => {
    const { run } = app();
    run(`const ticket = normalizeTicket({
        ...${JSON.stringify(ticket)}, status: 'resolved', firstResponseAt: '2026-12-11T14:56:00.000Z',
        resolvedAt: '2026-12-11T14:58:00.000Z', updatedAt: '2026-12-11T14:58:00.000Z',
        slaAlerts: ['firstResponse:warning', 'resolution:warning']
    }, settings, true);
    settings.notifications.notifyStatusChange = false;
    const reopened = ticketChanges(ticket, { status: 'open' }, '2026-12-14T06:10:00.000Z').next;`);
    assert.equal(run('reopened.resolvedAt'), null);
    assert.equal(run('reopened.slaCompletion'), null);
    assert.equal(run('reopened.firstResponseAt'), '2026-12-11T14:56:00.000Z');
    assert.equal(run('JSON.stringify(reopened.slaAlerts)'), '["firstResponse:warning"]');
    assert.equal(run(`slaFor(reopened, Date.parse('2026-12-14T06:10Z')).resolution.elapsed`), 15 * 60000);
});

test('legacy completion migrates without fabricating an activity or first response', () => {
    const { run } = app();
    run(`const migrated = validateBackup({ tickets: [{ ...${JSON.stringify(ticket)}, status: 'closed' }] }).tickets[0];`);
    assert.equal(run('migrated.resolvedAt'), ticket.updatedAt);
    assert.equal(run('migrated.firstResponseAt'), null);
    assert.equal(run('migrated.activities.length'), 0);
    assert.equal(run('migrated.slaCompletion.resolution.elapsed'), 0);
});

test('backup validation retains nested ticket data and rejects malformed records before writes', () => {
    const { run, localStorage } = app();
    localStorage.setItem('helpdesk_ticket_counter', '90');
    run(`const ticket = { ...${JSON.stringify(ticket)}, assignedTo: 'archived', assignedName: 'Previous agent',
        solutionNote: 'Reconnected', internalNotes: [{ text: 'Checked cabling', createdAt: '${ticket.createdAt}' }],
        activities: [{ type: 'note', createdAt: '${ticket.createdAt}' }] };
        const backup = { tickets: [ticket] };
        const validated = validateBackup(backup);`);
    assert.equal(run('validated.tickets[0].internalNotes[0].text'), 'Checked cabling');
    assert.equal(run('validated.tickets[0].activities[0].type'), 'note');
    assert.equal(run('validated.tickets[0].assignedName'), 'Previous agent');
    assert.equal(run('validated.tickets[0].solutionNote'), 'Reconnected');
    assert.equal(run('validated.counter'), 90);
    assert.throws(() => run(`validateBackup({ ...backup, tickets: [ticket, { ...ticket, id: 'second' }] })`), /duplicate ticket number/);
    assert.throws(() => run(`validateBackup({ ...backup, users: [{ id: 'invalid' }] })`), /staff email/);
    assert.throws(() => run(`validateBackup({ ...backup, settings: { notifications: { notifyNewTicket: 'yes' } } })`), /notifyNewTicket/);
    assert.throws(() => run(`validateBackup({ tickets: [{ ...ticket, internalNotes: [null] }] })`), /internal note/);
    assert.throws(() => run(`validateBackup({ tickets: [{ ...ticket, updatedAt: '2026-02-30T09:00:00Z' }] })`), /update date/);
    assert.equal(localStorage.getItem('helpdesk_ticket_counter'), '90');
    assert.equal(localStorage.getItem('helpdesk_tickets'), null);
});

test('a failed multi-key write restores preexisting records', () => {
    const { run, localStorage } = app();
    localStorage.setItem('first', '["existing"]');
    const save = localStorage.setItem;
    localStorage.setItem = (key, value) => {
        if (key === 'second') throw new Error('Quota');
        save(key, value);
    };
    assert.throws(() => run(`persistData({ first: ['new'], inserted: [], second: [] })`), /Quota/);
    assert.equal(localStorage.getItem('first'), '["existing"]');
    assert.equal(localStorage.getItem('inserted'), null);
});

test('CSV quotes values and neutralizes formula prefixes after whitespace', () => {
    const { run } = app();
    for (const value of ['=1+2', '  +1', '-3', '@name', '\ttext', '\n=1']) {
        assert.equal(run(`csvCell(${JSON.stringify(value)})`), `"'${value}"`);
    }
    assert.equal(run(`csvCell('Dock "A"; floor 2')`), '"Dock ""A""; floor 2"');
});

test('v1 migration retains the original requester, ticket and demo staff identity', () => {
    const { run } = app();
    run(`const old = { version: 1, tickets: [{ ...${JSON.stringify(ticket)}, assignedTo: 'old-demo', assignedName: 'Original admin' }],
        users: [{ id: 'old-demo', name: 'Original admin', email: 'ayse@company.com', role: 'admin', status: 'active' }] };
        const migration = validateBackup(old);`);
    assert.equal(run('migration.tickets[0].id'), ticket.id);
    assert.equal(run('migration.tickets[0].assignedTo'), 'old-demo');
    assert.equal(run('migration.serviceDesk.actorId'), 'old-demo');
    assert.equal(run('migration.users.length'), 1);
    assert.equal(run(`deskActor([{ ...migration.users[0], email: 'changed@example.invalid' }], migration.serviceDesk.actorId).id`), 'old-demo');
});

test('v2 backup validates related records and detaches unknown IDs without deleting records', () => {
    const { run } = app();
    run(`const time = '${ticket.createdAt}';
        const base = { id: 'asset-1', code: 'AST-1', createdAt: time, updatedAt: time, history: [] };
        const asset = { ...base, name: 'Demo asset', type: 'laptop', status: 'available', userId: 'removed-user' };
        const team = { ...base, id: 'team-1', code: 'TEAM-1', name: 'Test team', members: ['removed-user'], leadId: 'removed-user' };
        const serviceDesk = { ...emptyDeskData(), assets: [asset], teams: [team] };
        const source = { version: 2, serviceDesk, tickets: [{ ...${JSON.stringify(ticket)}, assetId: 'asset-1', teamId: 'team-1', requesterId: 'removed-user', assignedTo: 'removed-user', assignedName: 'Former staff' }] };
        const imported = validateBackup(source);`);
    assert.equal(run('imported.serviceDesk.assets[0].userId'), '');
    assert.equal(run('imported.serviceDesk.teams[0].members.length'), 0);
    assert.equal(run('imported.tickets[0].assetId'), 'asset-1');
    assert.equal(run('imported.tickets[0].teamId'), null);
    assert.equal(run('imported.tickets[0].requesterId'), null);
    assert.equal(run('imported.tickets[0].assignedName'), 'Former staff');
    assert.throws(() => run('validateBackup({ ...source, serviceDesk: { ...serviceDesk, teams: undefined } })'), /Invalid teams/);
    assert.throws(() => run('validateBackup({ ...source, serviceDesk: { ...serviceDesk, assets: [asset, asset] } })'), /duplicate assets id/);
    assert.throws(() => run(`validateBackup({ ...source, serviceDesk: { ...serviceDesk,
        assets: [{ ...asset, purchaseDate: '2026-12-11', warrantyDate: '2026-12-01' }] } })`), /warranty date/);
});

test('startup preserves v2 enterprise records when original storage keys are absent', () => {
    const { run, localStorage } = app();
    const at = ticket.createdAt;
    localStorage.setItem('helpdesk_service_desk', JSON.stringify({ version: 2, teams: [], incidents: [], requests: [], audit: [],
        assets: [{ id: 'saved', code: 'AST-SAVED', name: 'Existing inventory record', type: 'monitor', status: 'available', createdAt: at, updatedAt: at }] }));
    run('initializeData()');
    assert.equal(JSON.parse(localStorage.getItem('helpdesk_service_desk')).assets[0].id, 'saved');
    assert.deepEqual(JSON.parse(localStorage.getItem('helpdesk_tickets')), []);
});

test('dashboard SLA compliance includes completed tickets and excludes active breaches', () => {
    const { run } = app();
    run(`const base = ${JSON.stringify(ticket)};
        const completed = { ...base, status: 'resolved', slaCompletion: { firstResponse: null, resolution: { elapsed: 60, limit: 120 } } };
        const closed = { ...base, status: 'closed', slaCompletion: { firstResponse: null, resolution: { elapsed: 160, limit: 120 } } };
        const active = { ...base, status: 'open' };`);
    assert.equal(run('slaFor(active, Date.parse("2026-12-15T12:00:00Z")).state'), 'breach');
    assert.deepEqual(JSON.parse(run('JSON.stringify(slaCompletionSummary([completed, closed, active]))')), { completed: 2, compliant: 1, rate: 50 });
    assert.equal(run('slaCompletionSummary([active]).rate'), null);
});

test('confirmed demo seed adds current linked examples without replacing stored records', () => {
    const { run, localStorage } = app();
    const now = Date.parse('2026-12-11T10:25:00Z');
    const oldUser = { id: 'existing-user', name: 'Existing user', role: 'admin', email: 'saved@example.invalid', department: 'IT', status: 'active' };
    const archive = { id: 'existing-asset', code: 'AST-S1', name: 'Existing asset', type: 'monitor', status: 'available', createdAt: ticket.createdAt, updatedAt: ticket.createdAt };
    const oldNotifications = '[{"id":"saved-notification"}]';
    localStorage.setItem('helpdesk_users', JSON.stringify([oldUser]));
    localStorage.setItem('helpdesk_tickets', JSON.stringify([ticket]));
    localStorage.setItem('helpdesk_settings', '{"companyName":"Existing workspace"}');
    localStorage.setItem('helpdesk_notifications', oldNotifications);
    localStorage.setItem('helpdesk_service_desk', JSON.stringify({ version: 2, actorId: oldUser.id, assets: [archive], teams: [], incidents: [], requests: [], audit: [] }));
    run('readRecords()');
    assert.ok(run(`addDemoSamples(${now})`) > 0);
    const stored = key => JSON.parse(localStorage.getItem('helpdesk_' + key));
    assert.deepEqual(stored('tickets').find(record => record.id === ticket.id), ticket);
    assert.deepEqual(stored('users').find(user => user.id === oldUser.id), oldUser);
    assert.deepEqual(stored('service_desk').assets.find(asset => asset.id === archive.id), archive);
    assert.equal(stored('service_desk').actorId, oldUser.id);
    assert.equal(localStorage.getItem('helpdesk_settings'), '{"companyName":"Existing workspace"}');
    assert.equal(localStorage.getItem('helpdesk_notifications'), oldNotifications);
    const demoTickets = stored('tickets').filter(record => record.demo);
    assert.equal(demoTickets.length, 10);
    assert.ok(demoTickets.every(record => Date.parse(record.createdAt) <= now && Date.parse(record.createdAt) > now - 30 * 86400000));
    assert.ok(demoTickets.some(record => record.teamId && record.assignedTo && record.requesterId));
    assert.ok(demoTickets.some(record => record.assetId));
    const desk = stored('service_desk');
    assert.deepEqual(desk.requests.map(request => request.status), ['pending_approval', 'in_progress', 'completed']);
    assert.ok(desk.incidents.every(item => item.ticketIds.length && demoTickets.some(record => record.id === item.ticketIds[0])));
    assert.equal(new Set(desk.assets.map(asset => asset.code)).size, desk.assets.length);
    assert.equal(run(`addDemoSamples(${now + 1000})`), 0);
});
