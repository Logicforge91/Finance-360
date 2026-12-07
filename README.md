# Finance-360

Centralized finance hub for family members.

## Project structure

~~~text
src/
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
├── stores/
├── routes/
├── types/
├── utils/
├── config/
├── styles/
├── App.tsx
└── main.tsx
~~~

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

The React application is paired with a separate Node HTTP service under `services/finance-api`. It owns workspace authorization, account and transaction endpoints, and paise-safe money calculations.

Run the service in another terminal:

~~~bash
npm run api:start
~~~

Run its service tests with:

~~~bash
npm run api:test
~~~

The local development API uses `X-User-Id` as a temporary identity header so the permission boundary can be exercised without pretending that demo authentication is production-ready. Replace that adapter with verified session/JWT middleware and a durable database before deployment. The current store is intentionally in-memory for the first service boundary.
