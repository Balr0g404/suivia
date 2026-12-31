# Suivia

[![tests](https://github.com/Balr0g404/suivia/actions/workflows/tests.yml/badge.svg)](https://github.com/Balr0g404/suivia/actions/workflows/tests.yml)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue.svg)](LICENSE)

Suivia is a self-hostable web app (installable as a PWA) to keep track of **food intake, weight, digestive transit and medication**, with a daily "pillbox" view, reminders and statistics. The interface is in **French**.

> **Not a medical device.** Suivia helps you keep notes and reminders. It does not diagnose, treat or give medical advice, and it does not replace the advice of a health professional.

## Features

- **Food journal**: meals, foods database (with nutrition-label scanning by OCR, done in the browser), calorie budget, nutrient goals, statistics.
- **Weight** tracking with goals, **digestive transit** log, optional **emotions** linked to meals.
- **Treatments**: planned doses grouped by time slots (morning, noon, evening, bedtime or your own), a "to take now" list, one-off intakes with a countdown to the next allowed intake, push reminders.
- **Report for a health professional** (PDF).
- Accounts, optional passkeys and two-factor authentication, an admin area, per-user modules, an option to hide medication names in notifications.

## Stack

Laravel 13 (PHP 8.5) · Inertia + React + TypeScript · PostgreSQL · Web Push. Everything is tested with Pest and Vitest and checked with Pint, PHPStan and TypeScript.

## Run it locally

Requirements: PHP 8.5, Composer, Node 22, PostgreSQL (or Docker with Laravel Sail, see `compose.yaml`).

```bash
composer setup     # installs dependencies, creates .env, migrates, builds assets
composer dev       # starts the app, the queue and Vite
```

Then create an administrator: `php artisan app:create-admin you@example.com --name=You`.

## Tests and checks

```bash
composer ci:check  # frontend checks, type checks, JS tests, Pint, PHPStan, PHP tests
```

## Deploy

A production `Dockerfile` and `docker-compose.prod.yml` are provided, with a step-by-step guide (in French) for Coolify in [`docs/production/coolify.md`](docs/production/coolify.md). `scripts/check-production.sh` checks the production image end to end.

## Your data

Suivia handles **health data**. If you host it for other people you are the data controller: in the EU this means GDPR obligations (legal basis, information, security, breach notification, a data protection impact assessment) and, depending on your use, possibly a certified health-data host (HDS in France). Read [`SECURITY.md`](SECURITY.md) and take advice before opening an instance to the public.

## Contributing

Issues and pull requests are welcome, see [`CONTRIBUTING.md`](CONTRIBUTING.md). To report a vulnerability, follow [`SECURITY.md`](SECURITY.md).

## License

Suivia is free software under the [GNU Affero General Public License v3.0 or later](LICENSE): if you run a modified version as a network service, you must offer its source code to your users.

The **name "Suivia" and its logo are not covered by this license**. Forks and hosted services should use their own name and logo.
