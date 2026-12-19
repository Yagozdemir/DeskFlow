# Changelog

## GitHub Pages

- Open the interactive V2 demo at the project URL. Sample accounts share tickets and files across tabs of the same browser profile using IndexedDB. The installation guide and screenshot gallery moved to preview.html.

## 2.0.0

- Moved the support portal to a local Node.js server with SQLite, staff, IT and administrator accounts. The original browser demo remains available at /v1 in demo mode.
- Added a shared ticket queue with atomic claims, transfers, waiting reasons, reminders, reopening, public replies and private IT notes.
- Added a first-view receipt for staff, separate from ownership, and a timeline for each ticket.
- Added attachment upload, clipboard paste and drag-and-drop, ticket drafts and guided troubleshooting with a review step before submission.
- Added role-specific dashboards, workload and response reports, searchable tickets, notification sounds and per-account onboarding.
- Added Turkish and English UI, two blue themes, animated sign-in, a motion toggle and responsive navigation.
- Fixed overlapping tour controls on small screens and aligned search, date filters and form actions.

## 1.0.0

- Added ticket history, staff assignment, business-hour SLAs and in-app notifications.
- Added date-filtered reports, staff workload, CSV export and validated JSON backups.
- Added demo sign-in, optional remembered sessions and a collapsible navigation rail.
- Fixed remembered sessions across tabs and verified both storage modes after a full browser restart.
- Added reduced-motion-aware transitions for sign-in, navigation, charts and ticket activity.
- Added a first-visit brand intro, animated product preview, interactive KPI cards and circular theme transitions.
- Added a keyboard-accessible command palette for pages, tickets, knowledge articles and common actions.
- Refined both themes, accessible controls, dashboard charts and ticket detail drawers.
- Added repeatable JavaScript and Chrome regression tests.
