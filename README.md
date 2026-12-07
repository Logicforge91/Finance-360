# Finance-360

Centralized finance hub for family members.

## Project structure

~~~text
src/
├── app/                    # application composition and orchestration
│   ├── App.tsx             # authenticated app composition only
│   ├── routes/             # feature workspace router and route boundaries
│   ├── session/            # single-user session identity
│   └── state/              # workspace state, selectors, and mutations
├── assets/
├── components/
│   ├── ui/
│   ├── charts/
│   ├── forms/
│   ├── tables/
│   └── common/
├── layouts/
│   ├── AppLayout.tsx
│   └── AuthLayout.tsx
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── transactions/
│   ├── accounts/
│   ├── budgets/
│   ├── goals/
│   ├── loans/
│   ├── investments/
│   ├── bills/
│   ├── family/
│   ├── expense-split/
│   ├── categories/
│   ├── reports/
│   ├── notifications/
│   └── settings/
├── hooks/
├── services/
├── types/
├── utils/
├── styles/
├── App.tsx                 # stable public entrypoint
└── main.tsx
~~~

The frontend follows a feature-first structure with explicit boundaries:

- `app/` composes the application and owns cross-feature orchestration.
- `features/` owns module UI and domain services for each finance capability.
- `components/` contains reusable presentation primitives only.
- `services/` contains cross-feature policies such as authorization.
- `types/` contains shared domain contracts.
- `data/` contains navigation metadata and non-persistent UI helpers.

The current client is configured for one signed-in workspace owner. Family members
remain available as shared-record participants without becoming alternate client
sessions. Workspace records are loaded through `src/services/api/` and owned by
`useFinanceWorkspace`; a new workspace starts empty and is populated by user actions.

The repository also contains a separately deployable service:

~~~text
services/finance-api/
├── src/
│   ├── config/
│   ├── routes/
│   ├── modules/
│   ├── domain/
│   ├── shared/
│   └── infrastructure/
└── test/
~~~

## Development

~~~bash
npm install
npm run dev
~~~

Create a production build with npm run build.

## Dedicated API service

The React application is paired with a separate Node HTTP service under `services/finance-api`. It owns registration, login, workspace authorization, account and transaction endpoints, and paise-safe money calculations.

Run the service in another terminal:

~~~bash
npm run api:start
~~~

Run its service tests with:

~~~bash
npm run api:test
~~~

The local development API persists registered users and workspace mutations to an ignored JSON file. The browser uses a signed bearer session returned by registration/login; the API does not trust a browser-supplied member identity. Set a long random `SESSION_SECRET` before deployment. Replace the local JSON adapter with a durable database and add email verification/MFA before deployment.
