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
│   └── persistence/               # replaceable repository implementations
└── data/                          # local development seed data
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
- `GET /api/v1/me?workspaceId=family-morgan`
- `GET /api/v1/workspaces/:workspaceId/members`
- `GET /api/v1/workspaces/:workspaceId/summary`
- `GET /api/v1/workspaces/:workspaceId/transactions`
- `POST /api/v1/workspaces/:workspaceId/transactions`
- `GET /api/v1/workspaces/:workspaceId/accounts`
- `POST /api/v1/workspaces/:workspaceId/accounts`

Transactions use decimal `amount` values at the HTTP boundary and are stored/calculated as integer paise internally. Transfers create two linked ledger entries and are excluded from income and expense totals.

The first implementation uses an in-memory store so the API contract and permission boundary can be tested independently of the React application. The next production step is replacing `MemoryStore` with a database repository and adding real authentication, migrations, audit logs, rate limits, and secure attachment storage.
