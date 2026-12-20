# Testing and verification

## Automated coverage

The current tests are a mix of backend HTTP tests with mocked model operations and frontend component/service tests with mocked API responses. They do not constitute a live Atlas integration test or manual end-to-end session.

| Area | Automated coverage |
| --- | --- |
| Backend authentication | Registration/login validation, password hashing and comparison behavior, duplicate registration, public response fields, JWT cookie attributes, `/me`, logout, invalid/expired sessions, origin checks, auth rate limit |
| Backend tickets | CRUD contracts, validation and protected fields, owner-scoped list/detail/update/delete, same non-disclosing `404`, search escaping, filters, deterministic sorting, bounded pagination |
| Backend dashboard and models | Owner-scoped status/priority aggregation, empty statistics, user/ticket schema constraints, timestamps, indexes, hidden password hash |
| Backend runtime and health | Configuration validation and origin normalization, startup ordering, liveness response, idempotent graceful shutdown and timeout behavior |
| Frontend authentication and routing | Auth/session restoration, guest/protected redirects, internal return destination, login/register validation, logout failure handling, session-expiry handling |
| Frontend ticket workflows | Service contracts, form validation, URL-backed search/filter/sort/pagination, loading/error/empty states, create/edit/delete, confirmation, ownership-facing errors, unsaved-change and browser navigation blocking |
| Frontend dashboard | Statistics and recent-ticket rendering, category counts, empty states, independent loading/errors/retries, refresh, request cancellation |
| Frontend navigation/accessibility | Mobile drawer visibility, focus entry/return/containment, Escape/backdrop dismissal, route-change closure and desktop resize |

## Reproduce automated checks

Run these commands from the repository root:

```powershell
npm --prefix backend test
npm --prefix frontend run test
npm --prefix frontend run lint
npm --prefix frontend run build
```

### Results verified in this workspace

Verified on 2026-12-20:

| Command | Result |
| --- | --- |
| `npm --prefix backend test` | Pass: 9 suites, 75 tests |
| `npm --prefix frontend run test` | Pass: 14 suites, 135 tests |
| Total | Pass: 23 suites, 210 tests |
| `npm --prefix frontend run lint` | Pass |
| `npm --prefix frontend run build` | Pass |
| `npm --prefix backend audit` | Nonzero exit: 19 moderate vulnerability findings in transitive dependencies |
| `npm --prefix frontend audit` | Pass: 0 vulnerabilities reported |

The backend audit output names transitive `glob` and `minimatch` findings in the Jest/Nodemon dependency tree and suggests force-updating packages. No audit fix was run; this documentation-only phase must not change manifests or lockfiles. Audit findings are dependency metadata, not proof of exploitability in this application's usage.

## Manual integration testing checklist

This is a checklist for a future manual run; the boxes are intentionally unchecked because no manual integration evidence was produced in this documentation phase.

- [ ] Start the backend with a dedicated non-production Atlas database and start the frontend with its configured API URL.
- [ ] Register a new test account; sign out and sign back in; refresh the page and verify session restoration; sign out again and verify protected API access is rejected.
- [ ] Create, list, search, filter, sort, paginate, open, edit, and delete a disposable test ticket; verify the dashboard statistics and recent-ticket list refresh.
- [ ] Sign in as a second test user and verify the first user's tickets cannot be listed, opened, edited, or deleted by that account.
- [ ] Verify invalid input, duplicate registration, invalid credentials, expired session, unavailable backend, and unavailable database produce the expected visible behavior.
- [ ] Verify app liveness remains distinct from database readiness when the database is unavailable.
- [ ] Restart the backend with `SIGINT` and `SIGTERM`; verify the HTTP listener and database connection close.
- [ ] Restore any deliberately changed test fixture only inside the disposable test database.

## Security testing checklist

Automated tests cover several of these behaviors (noted in the coverage table); the following manual checklist remains unverified:

- [ ] Confirm browser storage and responses do not expose the JWT, password, or password hash; confirm session cookie attributes in local and HTTPS production-like environments.
- [ ] Verify missing, malformed, expired, and invalidly signed cookies receive `401` on protected APIs.
- [ ] Verify cross-origin register/login/logout/create/update/delete requests are rejected and permitted same-origin requests work.
- [ ] Verify repeated login/registration attempts are rate-limited and note that the current limit is per process.
- [ ] Attempt to submit owner IDs, unknown fields, query operators, repeated parameters, oversized search terms, and out-of-range pagination.
- [ ] Verify a second user cannot infer or mutate another user's ticket through detail, update, delete, list, or dashboard APIs.
- [ ] Verify duplicate registration behavior is understood as account enumeration exposure.
- [ ] Review Atlas network access, database-user privileges, production secret management, TLS, reverse-proxy client IP behavior, and health/readiness monitoring.
- [ ] Review audit advisories and the resolved dependency tree before deployment.

## Responsive and accessibility testing

Automated component tests cover mobile navigation focus handling and route/menu state, and the repository contains desktop/mobile screenshot captures. They do not replace a manual device/browser or assistive-technology test. For a manual run, check:

- [ ] Narrow mobile, tablet, and desktop viewport layouts for horizontal overflow, readable ticket content, and usable form controls.
- [ ] Keyboard-only access to links, buttons, filters, forms, dialogs, mobile drawer, and pagination; visible focus and logical focus return.
- [ ] Screen-reader names, headings, status/error announcements, form labels, required-field errors, and dialog/drawer semantics.
- [ ] Browser zoom, reduced motion preferences, color contrast, and touch target usability.

The screenshots are examples captured at specific viewport sizes, not a formal accessibility or responsive certification.

## Database isolation procedure

The automated backend tests stub Mongoose model operations and do not connect to Atlas; frontend tests mock HTTP calls. Running the test commands above does not require or modify the assessment database. The health test also confirms that `/api/health` does not require a database connection.

For any future live integration run:

1. Create a separate disposable Atlas database and a dedicated least-privilege database user. Do not reuse the original assessment/sample database or any production database.
2. Set `MONGODB_URI` in a local ignored `backend/.env` to the disposable test database only. Do not print or paste the URI in logs/screenshots.
3. Before testing, verify the database name/cluster in the local connection configuration and confirm no app process points at a production URI.
4. Use uniquely named test accounts and disposable ticket records. Run only the explicitly scoped tests.
5. Clean up only the test records/database that were created for that disposable run; never run blanket deletion against a shared or assessment database.

No live integration tests were run for this documentation phase, and no database records were modified.

## Dependency audit commands

```powershell
npm --prefix backend audit
npm --prefix frontend audit
```

The verified backend audit found 19 moderate transitive vulnerability findings and exited nonzero; the frontend audit found zero vulnerabilities. Results can change as registry advisories and lockfiles change. Re-run both commands at review/deployment time. Do not use `npm audit fix --force` without a separately reviewed dependency change.

## Mocked-test limitations

- Backend route tests substitute model behavior; they validate controller/query arguments and response behavior but do not validate actual MongoDB indexes, server version behavior, network access, Atlas credentials, or live aggregation execution.
- Frontend tests use mocked API responses and a DOM test environment; they do not prove browser/network cookie behavior, live cross-origin deployment, real Atlas persistence, or full end-to-end workflows.
- Passing tests and a successful build do not establish deployment readiness, assessment compliance, or the absence of all security issues.
