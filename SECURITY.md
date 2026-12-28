# Security and data handling

## Current status

Workora currently runs as a client-side demonstration. Browser storage and demo credentials do not provide authentication or authorization. Do not enter or upload real personal, attendance, payroll, or biometric data into the demo, and do not rely on it for employment decisions.

## Handling reports

Only use synthetic data in the public repository. Keep any authorized real reports outside the repository and outside public issue comments, pull requests, screenshots, and logs. If real employee data or credentials were committed, removing them from the latest source is not enough: Git history, forks, cached copies, and releases may still contain them.

## Reporting a concern

Do not create a public issue containing personal data or a secret. Contact the repository owner through a private channel and include the affected path or commit without pasting the sensitive value.

## Before production deployment

Require server-side identity and role checks, secure database access, encryption in transit and at rest, audit logging, data retention and deletion controls, backups, monitoring, and a privacy/security review. Replace the demo auth and browser storage before processing real employee records.
