# Snap B2B

Shopify B2B app built with Remix, providing pricing, quantity breaks, draft orders, net terms, and customer management for B2B merchants.

## Tech Stack
- Remix (Vite) on Node.js 18/20+
- Shopify App Remix (`@shopify/shopify-app-remix`)
- Prisma with PostgreSQL
- Polaris for admin UI, Radix + Tailwind for custom components
- Shopify Extensions: theme-extension, discount-function, b2b-draft-order

## Project Structure
- `app/routes/` - Remix routes (admin pages + API endpoints)
- `app/services/` - Server-side business logic (*.server.ts)
- `app/modules/` - Feature modules (auto-tag, order-limit, quantity-break)
- `app/components/` - Shared UI components
- `extensions/` - Shopify app extensions (theme-extension, discount-function, b2b-draft-order)
- `prisma/` - Database schema and migrations
- `registrationForm/` - Standalone React app for B2B registration (separate npm project)
- `vite-quick-order-form/` - Standalone quick order form (separate npm project)
- `scripts/` - Utility scripts

## Route Naming Patterns
- `app.*` - Admin UI pages (rendered in Shopify admin)
- `api.proxy.*` - Storefront-facing endpoints (called via app proxy)
- `api.admin.*` - Internal admin API endpoints
- `api.cron.*` - Scheduled job endpoints

## Development Commands
- Install: `npm install`
- Dev: `npm run dev` (runs `shopify app dev`)
- Build: `npm run build`
- DB setup: `npm run setup` (prisma generate + migrate deploy)
- Build registration form: `npm run build:form` (outputs to theme-extension assets)
- Build quick order form: `npm run build:quick-order-form`
- Deploy extensions (dev): `npm run deploy-ext:dev`
- Deploy extensions (prod): `npm run deploy-ext:prod`

## Key Conventions
- Service files use `.server.ts` suffix for server-only code
- Shopify app config: `shopify.app.dev.toml` (dev), `shopify.app.prod.toml` (prod), `shopify.app.toml` (default/local)
- `registrationForm/` and `vite-quick-order-form/` are separate npm projects — run `npm install` inside them independently

## Gotchas
- `b2b-draft-order.sever.ts` has a typo in filename (sever, not server) — do not rename without updating all imports

<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **snap-b2b-develop** (16362 symbols, 31196 relationships, 300 execution flows). Use the GitNexus MCP tools to understand code, assess impact, and navigate safely.

> If any GitNexus tool warns the index is stale, run `npx gitnexus analyze` in terminal first.

## Always Do

- **MUST run impact analysis before editing any symbol.** Before modifying a function, class, or method, run `gitnexus_impact({target: "symbolName", direction: "upstream"})` and report the blast radius (direct callers, affected processes, risk level) to the user.
- **MUST run `gitnexus_detect_changes()` before committing** to verify your changes only affect expected symbols and execution flows.
- **MUST warn the user** if impact analysis returns HIGH or CRITICAL risk before proceeding with edits.
- When exploring unfamiliar code, use `gitnexus_query({query: "concept"})` to find execution flows instead of grepping. It returns process-grouped results ranked by relevance.
- When you need full context on a specific symbol — callers, callees, which execution flows it participates in — use `gitnexus_context({name: "symbolName"})`.

## Never Do

- NEVER edit a function, class, or method without first running `gitnexus_impact` on it.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis.
- NEVER rename symbols with find-and-replace — use `gitnexus_rename` which understands the call graph.
- NEVER commit changes without running `gitnexus_detect_changes()` to check affected scope.

## Resources

| Resource | Use for |
|----------|---------|
| `gitnexus://repo/snap-b2b-develop/context` | Codebase overview, check index freshness |
| `gitnexus://repo/snap-b2b-develop/clusters` | All functional areas |
| `gitnexus://repo/snap-b2b-develop/processes` | All execution flows |
| `gitnexus://repo/snap-b2b-develop/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
|------|---------------------|
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->
