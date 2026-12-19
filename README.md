# DeskFlow

## Local IT portal (v2 preview)

Run `node server.cjs` with Node 26 and open http://127.0.0.1:8787/ in two tabs. Use Personel to create a ticket and IT Destek to claim and close it. Yönetici manages accounts and views workloads. A signed-in IT or administrator tab receives new-ticket events over an authenticated stream. Periodic checks cover updates and stream outages. SQLite data lives in `%LOCALAPPDATA%\DeskFlow\portal.sqlite`. Keep the preview on loopback and use test data only.

Set DESKFLOW_MODE=company to use separate company.sqlite storage without demo login, previews or /v1. On first startup supply DESKFLOW_ADMIN_PASSWORD (8–256 characters) through the environment for the admin account. Remove the bootstrap variable after initialization. Both modes bind to loopback. Company mode does not provide network deployment, TLS or single sign-on.

Opening an existing local database migrates it automatically. Only confirmed creation, message and current closure records are backfilled. Earlier transitions without timestamps remain unknown. Charts count closing events, including repeated closures. Date filters select tickets by local creation day. Report medians use the first public IT response or closure. Reopening rates count distinct tickets reopened out of those closed at least once.

Open Bildirimler and choose Ayarlar to enable sound, choose a tone, adjust volume or play a test. Browser autoplay rules may require interaction after a reload. Suspended tabs may receive events late. Changes to existing tickets do not trigger a new-ticket chime.

Attach screenshots with Ctrl+V, drag and drop, or select up to five files. Each file can be up to 5 MiB with a combined limit of 10 MiB. Supported extensions are PNG, JPG, JPEG, WebP, PDF, TXT, LOG, CSV, DOCX, XLSX and PPTX. Unsubmitted files stay in tab memory and must be selected again after reload. Submitted files are stored with the ticket in SQLite. Only the owner and support roles can retrieve them. File signature checks do not scan for malware.

Run `node --test tests/api.cjs tests/core.test.cjs tests/attachments.cjs tests/timeline.cjs` for API and core tests. Run `node tests/portal-flow.cjs` to verify both modes, notification states, pagination, private notes, waiting, resolution, reopening and accounts. Both browser tests require playwright-core and Chrome. The optional browser test `node tests/portal-media.cjs` needs playwright-core and Chrome (set CHROME_PATH outside the default Windows installation). It uses a temporary in-memory database and verifies file selection, paste, drag and drop, downloads, audio generation, mute and tone choice.

## Original V1 demo

The original interface remains at /v1. Browser data is separate from the portal. The following instructions apply to V1.

DeskFlow is a frontend ITSM portfolio demo by Yağız Özdemir. It stores records in each browser profile and provides labeled sample data on the first sign-in. Sign-in, incident records and service approvals simulate service desk workflows locally. The demo has no backend, server-side multi-user sync, directory integration, automated incident detection or trusted audit trail.

![DeskFlow sign-in screen with a service desk illustration and demo credentials](docs/screenshots/login.png)
![DeskFlow dashboard in dark mode, showing ticket statistics and charts](docs/screenshots/dashboard.png)

## Features

- Split-screen demo sign-in, cross-tab session sync, a collapsible sidebar and responsive workspace
- First-visit brand intro and animated product preview with clearly labeled sample data
- Grouped sidebar, Inbox triage, My Tickets and a full notification centre synchronized with the header
- Command palette with Ctrl+K or ⌘K for navigation, grouped record search, new tickets and theme changes
- Ticket creation, clearable filters, staff and team assignment, internal notes and an activity timeline
- Business-hour SLA monitoring with first-response targets, live remaining times and resolution targets
- Asset inventory, CSV export and maintenance history linked to tickets and the shared user directory
- Support teams with editable leads, member lists, and workload and SLA results derived from existing tickets
- Incident records with linked tickets, impact, urgency and history, plus a service catalogue and request approval simulation
- Filterable local activity history for sign-ins, ticket changes, approvals, inventory and data operations
- Dashboard, date-filtered reports, team workload and CSV export
- Searchable knowledge base, in-app notifications and JSON backup and restore
- Turkish and English interfaces, circular theme transitions with a CSS fallback, and motion that respects reduced-motion preferences

The SLA clock uses the configured weekly schedule and time zone. Resolving or closing a ticket freezes its recorded targets and durations. Reopening resumes calculation from the original creation time and preserves the first response.

## Setup

Built with HTML5, CSS3, vanilla JavaScript, SVG and LocalStorage. Serve the project directory over HTTP.

```sh
python -m http.server 8000
```

Open `http://localhost:8000/`. DeskFlow uses relative URLs and hash routing for static hosts such as GitHub Pages. **Settings → Data Management** provides JSON backup and restore.

## Data and Backups

Schema v2 keeps existing ticket, user, notification and SLA storage keys. Tickets can link to an asset, requester profile, support team and catalogue entry. User profiles have an optional position and creation time. The service desk store holds assets, teams, incidents, service requests, the demo account link and activity history. Views query these shared records directly.

The first start after an upgrade adds the v2 fields and preserves existing records and identifiers. **Settings → Data Management → Load Demo Data** lets you confirm adding a dated sample pack alongside your records. Loading it again adds only missing samples. Backups include the new collections and activity history. The importer still accepts v1 backups and validates the records before writing. When a referenced asset, team, incident ticket or user disappears, the app removes the obsolete link while retaining the related record and its historical text.

## Demo Sign-In

Use **admin** for both the username and password. **Remember me** stores the demo marker in LocalStorage so the session survives a full restart with the same browser profile and site address. A regular sign-in stores the marker in sessionStorage for the current tab. Tabs on the same origin share the remembered session. Signing out clears the session while retaining tickets and preferences.

This sign-in is a client-side navigation demo for GitHub Pages. The credentials are public and provide no authentication or authorization. Only a demo session marker is stored. Keep sensitive information out of the demo.

## Project Structure

| Path | Purpose |
| --- | --- |
| `index.html`, `app.js`, `service-desk.js`, `styles.css`, `favicon.svg` | App shell, shared data and routing, ITSM views, styles and icon |
| `components/` | Header, navigation and shared dialogs |
| `pages/` | Sign-in, dashboard, tickets, knowledge base, reports, settings and the shared ITSM layout |
| `docs/screenshots/` | Sign-in and dashboard screenshots from the running demo |
| `tests/` | JavaScript and headless Chrome tests |

## Testing

Run with Node.js 22 or later. Set `DESKFLOW_CHROME` to the browser executable if Chromium or Chrome is installed outside the default location. The browser suite serves the app under a subdirectory in a fresh profile, and can also use a local Live Server URL through `DESKFLOW_TEST_URL`.

```sh
node --test tests/core.test.cjs
node tests/browser.cjs
```

Run the enterprise browser scenarios with `DESKFLOW_ENTERPRISE_TEST=5` set in the environment. The number selects the last stage to run, so `3` runs Inbox, inventory and incident/request scenarios.

**Yağız Özdemir** · [GitHub](https://github.com/Yagozdemir)
