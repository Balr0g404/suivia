# Security policy

## Reporting a vulnerability

Please **do not open a public issue** for a security problem. Use GitHub's private reporting: **Security → Report a vulnerability** on this repository. Include what you found, how to reproduce it and the version or commit.

You will get an acknowledgement within a few days. Fixes are published together with a note in the release; we credit reporters who wish it.

## Supported versions

Only the latest release and the `master` branch receive security fixes.

## Running an instance

Suivia stores health data. If you host it, at least:

- serve it over HTTPS only (the production image sets secure cookies and security headers),
- keep `APP_KEY` and the database password secret and outside the repository, and back them up separately,
- encrypt the disks and the backups, and test restoring a backup,
- keep PHP, the base images and the dependencies up to date (`composer audit`, `npm audit` run in CI),
- restrict access to the server and to the admin accounts, and enable two-factor authentication,
- plan for the legal side (GDPR; in France, health-data hosting rules) before accepting other people's data.
