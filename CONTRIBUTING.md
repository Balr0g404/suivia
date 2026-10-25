# Contributing

Thanks for your interest in Suivia. Bug reports, ideas and pull requests are welcome.

## Before you start

- For anything bigger than a small fix, open an issue first to agree on the approach.
- Security problems go through [`SECURITY.md`](SECURITY.md), not public issues.
- By contributing you agree that your work is released under the project's [AGPL-3.0-or-later](LICENSE) license.

## Setup

See the README (`composer setup`, `composer dev`).

## Standards

- Add or update **tests** with every change (Pest for PHP, Vitest for the frontend helpers). Write the test first and watch it fail.
- Run **`composer ci:check`** before pushing: it runs the frontend checks, `tsc`, the JS tests, Pint, PHPStan and the PHP tests.
- Format the frontend with the project formatter (`npx vp fmt <paths>`), not with a bare Prettier.
- Keep the UI in French and accessible: 44 px touch targets, both light and dark themes, no color-only signals.
- Never commit secrets, real user data or personal e-mail addresses; use `example.com` / `example.test` in docs and tests.
- One topic per pull request, with a clear description.

## Commit messages

Short imperative summary, then a few lines of context if needed (`feat:`, `fix:`, `docs:` prefixes are welcome).
