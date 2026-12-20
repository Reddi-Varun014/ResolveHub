# Screenshot index

There are **219 PNG screenshots** in this folder. This is a categorized index of representative captures; all screenshots remain in place. Screenshots are evidence snapshots, not a guarantee of current live application state or manual test completion.

## Authentication and account flows

- [Registration page](auth-ui-register-page.png)
- [Successful login UI](auth-ui-login-success.png)
- [Successful registration UI](auth-ui-register-success.png)
- [Guest protected-route redirect](auth-ui-protected-redirect.png)
- [Session persistence UI](auth-ui-session-persistence.png)
- [Logout success UI](auth-ui-logout-success.png)
- [Backend authentication API test output](auth-tests.png)

## Ticket workflows

- [Desktop ticket list](ticket-ui-list.png)
- [Mobile ticket list](ticket-ui-mobile-list.png)
- [Create ticket success](ticket-ui-create-success.png)
- [Edit ticket success](ticket-ui-edit-success.png)
- [Delete ticket success](ticket-ui-delete-success.png)
- [Search by title](ticket-ui-search-title.png)
- [Combined filters](ticket-ui-combined-filters.png)
- [Pagination](ticket-ui-pagination-page1.png)
- [Unsaved-change prompt](ticket-ui-unsaved-changes.png)
- [Ticket ownership isolation](ticket-owner-isolation.png)
- [Ticket API test output](ticket-tests.png)

## Dashboard

- [Desktop dashboard](dashboard-ui-desktop.png)
- [Mobile dashboard overview](dashboard-ui-mobile-overview.png)
- [Mobile navigation drawer](dashboard-ui-mobile-sidebar.png)
- [Summary cards](dashboard-ui-summary-cards.png)
- [Status distribution](dashboard-ui-status-distribution.png)
- [Priority distribution](dashboard-ui-priority-distribution.png)
- [Recent tickets](dashboard-ui-recent-tickets.png)
- [Dashboard empty state](dashboard-empty.png)
- [Dashboard API tests](dashboard-tests.png)

## API, database, and runtime captures

- [Health API response](phase9-health-api.png)
- [Backend startup](phase9-backend-startup.png)
- [Ticket list API response](ticket-list.png)
- [Ticket ownership verification](ticket-owner-verified.png)
- [Graceful shutdown](phase9-isolated-shutdown.png)
- [Process/port cleanup](phase9-port-release.png)

## Build, test, and audit captures

- [Backend test run](phase9-backend-tests.png)
- [Frontend test run](phase9-frontend-tests.png)
- [Frontend lint](phase9-lint.png)
- [Frontend build](phase9-build.png)
- [Backend dependency audit](phase9-backend-audit.png)
- [Frontend dependency audit](phase9-frontend-audit.png)

## Responsive and accessibility captures

- [Desktop responsive layout](phase9-desktop-responsive.png)
- [Tablet responsive layout](phase9-tablet-responsive.png)
- [Mobile responsive layout](phase9-mobile-responsive.png)
- [Keyboard accessibility for ticket UI](ticket-ui-keyboard-accessibility.png)
- [Keyboard accessibility for dashboard UI](dashboard-ui-keyboard-accessibility.png)
- [Mobile navigation interaction](frontend-mobile-navigation.png)

## Review before external sharing

Some captures may expose user/account data, password hashes, database identifiers, cookies, or configuration. Review these originals before sharing them publicly; this index does not reproduce sensitive values:

- `Screenshot 2026-12-20 092056.png` visibly contains account/user data and a bcrypt password-hash field.
- `auth-mongodb.png` and `auth-ui-register-mongodb.png` show user records; the password-hash field is present in the capture and may be obscured, so treat both as sensitive.
- `phase9-database-isolation.png` shows a database name and test counts.
- Database-console, authentication/API terminal, audit, and startup captures may reveal account identifiers or environment details depending on the frame. Review `auth-login.png`, `auth-register.png`, `auth-me.png`, `auth-logout.png`, `ticket-mongodb.png`, `ticket-ui-create-mongodb.png`, `ticket-ui-edit-mongodb.png`, `ticket-ui-delete-mongodb.png`, and `phase9-backend-startup.png` before external sharing.

No screenshot was deleted or altered. Do not publish a screenshot containing a password hash, token/cookie, real account credential, database connection string, or sensitive configuration. The pre-existing untracked screenshot and `desktop.ini` were left untouched.
