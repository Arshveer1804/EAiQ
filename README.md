# KPMG EAiQ

The AI orchestration layer for managing IT assets: one knowledge-graph-grounded, auditable view of every asset, risk and change.

Next.js 15 · React 19 · Tailwind. Pages:

| Path | What it is |
|---|---|
| `/` | Welcome story |
| `/platform` | The intelligence layer, knowledge-graph demo, Gemini stack, shared agents |
| `/data-center`, `/enterprise` | The two packs, four agents each |
| `/{data-center,enterprise,platform}/[agent]` | Agent workflow pages |
| `/{...}/[agent]/demo` | Interactive demos (synthetic data) |
| `/features`, `/features/[slug]` | The 24 features |
| `/knowledge-graph` | Ontology, traversal paths and the grounded-answer demo |

Agent content lives in `src/data/eaiq.ts` and `src/data/eaiqFeatures.ts`.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill it in, see below
npm run dev
```

## Configuration and sign-in

> **Temporary open access.** For now **no sign-in is required**: visitors are treated as a guest admin, and `/login` simply continues to the site. To require sign-in again, set `OPEN_ACCESS=false` (and `SESSION_SECRET`, below). While the site is open, anyone with the URL can use it, including routes that call the Claude API (capped at 30 requests a minute across all guests, per server instance). The guest is never given an SSO token for other agent apps.

Until `AUTH_USERS` is set, the three original demo accounts (`superuser@`, `puru@`, `platformuser@knexus.ai`) keep working with their existing passwords. They are stored as hashes in `src/lib/users.ts`, **temporarily**, and those passwords were published in this repository's history. Set `AUTH_USERS` to replace them, then delete `LEGACY_USERS`. If `AUTH_USERS` is set but invalid, sign-in fails closed (HTTP 503).

| Variable | Purpose |
|---|---|
| `SESSION_SECRET` | Signs session cookies. **Required in production**, 32+ random characters: `openssl rand -base64 48` |
| `AUTH_USERS` | JSON array of `{ email, name, role, passwordHash }`. `role` is `admin` or `restricted` |
| `ANTHROPIC_API_KEY` | Claude API (chat, search, assessments, portfolio, enterprise-architecture) |
| `SSO_SHARED_SECRET` | Signs the SSO hand-off to other agent apps |

Create a password hash (12+ characters) and paste it into `AUTH_USERS`:

```bash
node scripts/hash-password.mjs
```

Hashes use `:` separators on purpose: Next.js expands `$` inside `.env` files and would corrupt a `$`-style hash.

### How sessions are protected

- The session cookie is an HMAC-SHA256 signed token with an 8 hour expiry; it cannot be forged or edited without `SESSION_SECRET`. It is `HttpOnly`, `SameSite=Lax` and `Secure` in production.
- Passwords are stored only as salted scrypt hashes and compared in constant time; unknown emails cost the same as wrong passwords.
- Login is throttled per account and IP. Claude-calling routes are rate limited per user.
- Every `/api` route requires a valid session (401 otherwise). Restricted accounts are blocked from `/forge`, `/api/chat` and `/api/assessments/*`.
- The post-login `redirect` parameter only accepts same-site paths.

The rate limiter is in memory and per server instance. For a hard limit across several serverless instances, back `src/lib/rateLimit.ts` with a shared store (Redis / Vercel KV).
