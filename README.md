# Static website (GitHub Pages user site)

This repository publishes the static website at `https://<username>.github.io/` (GitHub Pages user site, root path).

It contains only the publishable static site and its deployment workflow:

- `site/` — exported static site: HTML pages, CSS, JavaScript, assets, `sitemap.xml` / `sitemap-index.xml`, `robots.txt`, `404.html` and `.nojekyll`.
- `.github/workflows/pages.yml` — GitHub Actions workflow that validates the artifact and deploys `site/` to GitHub Pages.
- `README.md`, `.gitignore`.

No site builder binaries, internal documentation, credentials or environment files belong in this repository.

The static site was exported with the ROTADIE v1.3.1 builder package. The package's internal version labels are inconsistent (installer 1.3.1, START-HERE v1.3.0, yunqi-cms 1.2.1); the builder binaries are not included in this repository.

## Deployment

- **Pages source:** GitHub Actions (`Settings → Pages → Build and deployment → Source: GitHub Actions`).
- **Trigger:** push to `main`, or manual `workflow_dispatch`.
- **Pipeline:** checkout → pre-publish guard (required files present, no `CNAME`, no legacy verification files) → `actions/upload-pages-artifact` (`path: site`) → `actions/deploy-pages` in the `github-pages` environment.
- **Permissions:** `contents: read`, `pages: write`, `id-token: write`. No repository secrets are used.
- The site is exported locally before being committed; CI does not build the site with the desktop builder.

## Site conventions

- English is the default language and lives at the site root (`/`); the other languages live under `/ar/`, `/de/`, `/es/`, `/fr/`, `/ja/`, `/ko/` and `/pt/`.
- Pages use flat `.html` URLs (for example `/index.html`, `/about.html`, `/es/about.html`). Canonical, hreflang, sitemap and internal links use the same final address.
- `hreflang` alternates cover the 8 languages plus `x-default` (pointing to the English page at the root).
- No custom domain (`CNAME`) and no DNS configuration are part of this repository.

## Updating the site

1. Re-export the site locally with the final site address and run the local publish checks (no `CNAME`; no legacy verification files or metadata; no template form key; no `rotadie.com`, `example.github.io` or `localhost`; 8 languages present; flat `.html` links; `.nojekyll` and `404.html` present).
2. Replace `site/` in this repository with the checked export.
3. Commit and push to `main`, then confirm the workflow run succeeds and the public URL serves the new content.

## Rollback

- Revert the offending commit (or restore the previous `site/` tree), commit and push to `main`; the workflow redeploys the previous content.
- Use the Actions run history to confirm the previous successful deployment and its commit SHA.
- This repository has no custom domain, DNS records, or paid services.

## Security

- Never commit tokens, keys, passwords, `.env` files, personal data or internal documents.
- The deployment workflow uses only the repository-scoped `GITHUB_TOKEN` through the `github-pages` environment and least-privilege permissions.
