# Playbeat Admin — CoreUI Theme — meta.playbeat.digital

Built on CoreUI Free Admin Template theme (Bootstrap 5, sidebar + header + breadcrumb + cards).
Fully functional with live API https://api.playbeat.digital — NOT just static theme.

## Deploy to playbeat-frontend-meta
1. Push index.html to repo playbeat-frontend-meta root
2. Cloudflare Pages > Import playbeat-frontend-meta > Framework None, Build Command empty, Output /
3. Custom Domain: meta.playbeat.digital

## Features
- Overview KPIs from /api/overview (real, computed)
- Orders / Products / Users tables from real API, search/filter/export CSV
- Payments, Analytics/AdSense (Not Connected until server config), Integrations, Audit Log, Settings
- Test Connection diagnostics for all 7 endpoints, health-first
- No demo data, no secrets in frontend. Worker Phase 1 is read-only for writes.
- Theme: CoreUI — header, sidebar nav, breadcrumb, footer, CoreUI cards/widgets.

## Original theme reference
CoreUI Free Angular Admin Template — used as design inspiration only. This build is static HTML + JS wired to Playbeat API, not Angular, so it deploys on Cloudflare Pages with no build step.
