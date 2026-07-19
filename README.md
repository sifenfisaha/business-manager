# Business Manager

A dashboard for any **make-to-sell / light-manufacturing** business: track what you
**buy** (raw materials), what you **make** with it (production), what you **sell**,
and the **profit** you actually earn — with accurate, recipe-based costing.

Built with Next.js 16 (App Router, Server Actions), PostgreSQL + Drizzle ORM,
Tailwind CSS v4. Currency is Ethiopian Birr (**Br**).

## How the money flows

1. **Suppliers & Purchases** — record what you buy. Stock goes up and each
   material's **weighted-average cost** is recalculated automatically, so cost
   stays accurate even when prices change between orders.
2. **Products & Recipes** — for each product, define its recipe (the materials +
   quantities needed to make **one** unit).
3. **Production** — record a batch. The app pulls materials from stock at their
   real cost, adds optional **labor** and **overhead**, and computes the true
   **cost per finished unit**.
4. **Sales** — sell finished goods. Revenue is recorded and **COGS** (cost of
   what you sold) comes from each product's real cost → **profit per sale**.
5. **Expenses** — rent, utilities, salaries, etc. so you see **net** profit,
   not just gross.
6. **Dashboard** — revenue, gross profit, expenses, net profit, inventory value,
   low-stock alerts, and a 6-month revenue/profit trend.

## Getting started

```bash
# 1. Start PostgreSQL (Docker). Runs on localhost:5434 to avoid clashing
#    with other local databases.
docker compose up -d

# 2. Environment — .env is already created for you (DATABASE_URL + SESSION_SECRET).
#    Reference values live in .env.example.

# 3. Install dependencies
pnpm install

# 4. Apply the database schema
pnpm db:migrate

# 5. (Optional) Load demo data — a sample leather-goods business
pnpm db:seed

# 6. Run the app
pnpm dev        # http://localhost:3000
```

If you ran the seed, sign in with:

- **Email:** `owner@example.com`
- **Password:** `demo1234`

Otherwise, the first visit prompts you to **create the owner account**. Owners can
add staff accounts under **Team**.

## Useful commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm db:generate` | Generate a migration after editing `lib/db/schema.ts` |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:studio` | Open Drizzle Studio to browse data |
| `pnpm db:seed` | Reset & load demo data |

## Design notes

- **Costing:** weighted-average cost for both raw materials and finished goods.
- **Transactions are records, not drafts.** Purchases, production runs and sales
  are immutable once saved (this keeps profit history trustworthy — the
  accounting-correct approach). To fix a mistake, add a correcting entry rather
  than editing history. Master data (materials, products, suppliers) and expenses
  can be edited/deleted freely.
- **Roles:** `owner` (can manage the team) and `staff` (day-to-day operations).
- **Auth:** email/password with database-backed sessions in an httpOnly cookie.

## Project structure

```
app/
  (app)/            Protected dashboard pages (sidebar shell + all screens)
  actions/          Server Actions (the business logic + costing engine)
  login/            Sign-in / first-run owner setup
components/         UI primitives, app shell, charts
lib/
  db/               Drizzle schema, client, migrations, seed
  auth/             Password hashing + sessions
  queries/          Dashboard aggregations
  format.ts         Birr / quantity / date formatting
  money.ts          Rounding + weighted-average costing
```
