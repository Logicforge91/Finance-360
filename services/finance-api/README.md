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
│   └── persistence/               # memory and local JSON repository implementations
└── data/                          # empty-state helpers and test fixtures
```

Requests flow through `app → routes → controller → service → repository`. Authorization is applied in the service/domain layer before records are returned or mutated, so a database repository can later enforce the same policy at query time.

## Run

From the repository root:

```bash
npm run api:start
```

The service listens on `http://localhost:4010` by default. Set `PORT` to use another port.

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

Transactions use decimal `amount` values at the HTTP boundary and are stored/calculated as integer paise internally. Transfers create two linked ledger entries and are excluded from income and expense totals.

The test suite uses an explicit fixture with `MemoryStore` so each run is isolated. The normal server entry point uses an empty `JsonFileStore`, which writes registered users and local development mutations to `services/finance-api/data/finance360.json` (ignored by git). Set `FINANCE_DATA_FILE` to choose another local file. Production should replace this adapter with a database repository, add email verification/MFA, migrations, audit logs, rate limits, and secure attachment storage.
