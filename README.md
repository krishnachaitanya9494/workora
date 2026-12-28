# Workora

Workora is a Next.js workforce operations prototype for time entry, attendance, timesheets, and employee versus manager reconciliation. The repository includes a client-side demo with synthetic sample records and import tools for CSV and Excel files.

## Project status

This repository is a demonstration, not a production workforce system. Admin and employee sign-in are client-side demo flows, and records are stored in browser `localStorage`. They do not provide identity verification, server-side authorization, shared persistence, audit-grade history, or protection for employee data. Do not deploy with real employee records or use it for payroll decisions until those services are implemented and reviewed.

## Run locally

Requirements: Node.js 20 or newer and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The current demo credentials, where shown, are public test values and must never be treated as secure credentials.

## Available commands

```sh
npm run dev      # Start the local development server
npm run build    # Create a production build
npm run start    # Serve a completed production build
npm audit        # Check installed dependencies for known advisories
```

## Application map

```text
src/app/                         Next.js routes and root layout
src/app/(workspace)/             Manager and shared workspace routes
src/app/(portals)/admin/         Standalone admin portal route (/admin)
src/app/(portals)/employee/      Standalone employee portal route (/employee)
src/components/navigation/       Workspace shell and navigation
src/components/portals/admin/    Admin reconciliation and import UI
src/components/portals/employee/ Employee self-entry UI
src/components/workspace/timesheets/ Manager timesheet UI
src/lib/                         Demo data, domain rules, parsing, storage helpers
public/images/                   Static UI assets
```

The route groups keep the three experiences organized without changing their URLs: `/admin` and `/employee` are standalone portals; the remaining product routes use the manager/workspace shell.

## Data and security

- `src/lib/punchReportData.js` contains generated synthetic demo records. Never commit real employee names, employee IDs, attendance timestamps, uploaded reports, credentials, or exports.
- Spreadsheet parsing and reconciliation run in the browser. Uploaded records are not protected by a server-side access boundary.
- `localStorage` is device- and browser-specific and can be inspected or changed by the person using that browser.
- Admin demo authentication is not an authorization control. Routes and data are not protected by server-side sessions or role checks.
- Use a private, access-controlled repository for any work that includes company or employee information. A deployment needs an approved identity provider, server-side authorization, database, audit logging, retention rules, and a documented privacy/security review.

See [SECURITY.md](SECURITY.md) for reporting and data-handling guidance.

## Production work still required

1. Replace browser-only demo authentication with server-validated SSO or equivalent, and enforce employee/admin permissions on every server operation.
2. Move employee, punch, self-entry, submission, and clarification data to a secured database with tenant and employee access controls.
3. Add server-side validation, audit history, retention/deletion policy, backups, monitoring, and an approved deployment configuration.
4. Add automated coverage for date/time parsing, reconciliation, permissions, and the employee/admin workflows.
5. Remove any sensitive material from Git history before treating a public repository as safe for production development. Removing a file from the latest revision does not erase earlier commits.

## Pull requests

Changes should include a short summary, screenshots for UI changes, and the checks performed. The GitHub Actions workflow runs a production build for pull requests and pushes to `main`.
