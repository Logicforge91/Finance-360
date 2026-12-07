# Finance 360 API

Dedicated HTTP service boundary for Finance 360 workspaces.

## Architecture

```text
src/
├── app.js                         # HTTP composition root and error boundary
├── server.js                      # process entry point
├── config/                        # runtime service configuration
├── routes/                        # versioned route matching
├── modules/
│   ├── health/                    # liveness endpoint
│   ├── workspaces/                # identity, members, summaries, access context
│   ├── transactions/              # filters, validation, transfers, presentation
│   └── accounts/                  # account queries and commands
├── domain/                        # permission policy and money invariants
├── shared/
│   ├── errors/                    # transport-safe application errors
│   └── http/                      # body parsing, CORS, responses
├── infrastructure/
│   └── persistence/               # memory, local JSON, and MySQL adapters
├── migrations/                    # database schema bootstrap SQL
└── data/                          # empty-state helpers and test fixtures
```

Requests flow through `app → routes → controller → service → repository`. Authorization is applied in the service/domain layer before records are returned or mutated, so a database repository can later enforce the same policy at query time.

## Run

From the repository root:

```bash
npm run api:start
```

The service listens on `http://localhost:4010` by default. Set `PORT` to use another port.

### Database connection

Set `DATABASE_URL` to use MySQL:

```bash
cp services/finance-api/.env.example services/finance-api/.env

# Create the database once, using a MySQL account with permission to create databases.
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS finance360 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Edit services/finance-api/.env with the real MySQL username and password.
FINANCE_STORAGE=mysql
DATABASE_URL=mysql://finance360:finance360@localhost:3306/finance360
DATABASE_POOL_MAX=10
npm run api:start
```

The backend loads `services/finance-api/.env` automatically. At startup it connects to MySQL, creates `finance360_snapshots` if it does not exist, loads the workspace snapshot, and persists every mutating API request through the MySQL pool. The schema is also available at `migrations/001_finance360_snapshots.sql`.

When `FINANCE_STORAGE=mysql`, startup fails clearly if `DATABASE_URL` is missing or MySQL is unavailable; records will not silently fall back to JSON. Tests can explicitly use the local JSON adapter when needed.

## Development identity

Local requests use the temporary `X-User-Id` header:

```bash
curl -H 'X-User-Id: member-alex' http://localhost:4010/api/v1/workspaces/family-morgan/summary
```

This is only a development adapter. Production must derive the member identity from a verified session or JWT and apply the same authorization policy at the database query boundary.

## Current endpoints

- `GET /api/v1/health`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/me?workspaceId=family-morgan`
- `GET /api/v1/workspaces/:workspaceId/members`
- `GET /api/v1/workspaces/:workspaceId/summary`
- `GET /api/v1/workspaces/:workspaceId/transactions`
- `POST /api/v1/workspaces/:workspaceId/transactions`
- `GET /api/v1/workspaces/:workspaceId/transactions/:transactionId`
- `PATCH /api/v1/workspaces/:workspaceId/transactions/:transactionId`
- `DELETE /api/v1/workspaces/:workspaceId/transactions/:transactionId`
- `GET /api/v1/workspaces/:workspaceId/accounts`
- `POST /api/v1/workspaces/:workspaceId/accounts`
- `GET /api/v1/workspaces/:workspaceId/accounts/:accountId`
- `PATCH /api/v1/workspaces/:workspaceId/accounts/:accountId`
- `POST /api/v1/workspaces/:workspaceId/accounts/:accountId/reconcile`
- `PATCH /api/v1/workspaces/:workspaceId/settings`
- `GET /api/v1/workspaces/:workspaceId/data`
- `PATCH /api/v1/workspaces/:workspaceId/data`
- `GET /api/v1/workspaces/:workspaceId/audit-log`
- `POST /api/v1/workspaces/:workspaceId/invitations`
- `PATCH /api/v1/workspaces/:workspaceId/invitations/:invitationId`
- `PATCH /api/v1/workspaces/:workspaceId/members/:memberId`
- `DELETE /api/v1/workspaces/:workspaceId/members/:memberId`

Transactions use decimal `amount` values at the HTTP boundary and are stored/calculated as integer paise internally. Transfers create two linked ledger entries and are excluded from income and expense totals.

The workspace data endpoints persist the feature modules currently modeled in the client (budgets, goals, loans, investments, bills, splits, categories, and notification preferences) inside the same durable workspace snapshot. Access is checked before data is returned or changed, and member invitations/permission changes are handled by the service rather than only by the browser. Successful workspace mutations create a minimal server-side audit event without storing request bodies or sensitive financial payloads.

The test suite uses an explicit fixture with `MemoryStore` so each run is isolated. The normal server entry point uses MySQL when `DATABASE_URL` is configured, otherwise an empty `JsonFileStore`. Production still needs email verification/MFA, rate limits, normalized domain migrations, secure attachment storage, and provider-backed bank/OCR integrations before handling sensitive financial data at scale.
