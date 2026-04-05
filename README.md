# Zorvyn — Finance dashboard backend (Node.js + Express)

REST API for users, role-based access, financial records (CRUD + filters), dashboard aggregates, and JWT authentication. Persistence uses **SQLite** via **Prisma**.

## Stack

- **Node.js** (ES modules), **Express**
- **Prisma** + SQLite (`prisma/dev.db`)
- **Zod** validation, **bcryptjs** passwords, **jsonwebtoken** auth

## Setup

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Server default: `http://localhost:3000`

## Demo accounts (after seed)

| Email | Password | Role |
| --- | --- | --- |
| admin@zorvyn.demo | Admin123! | admin |
| analyst@zorvyn.demo | Analyst123! | analyst |
| viewer@zorvyn.demo | Viewer123! | viewer |

## API overview

Send `Authorization: Bearer <access_token>` for protected routes.

| Method | Path | Roles | Description |
| --- | --- | --- | --- |
| POST | `/auth/login` | public | `{ "email", "password" }` → JWT |
| GET | `/auth/me` | any authenticated | Current user |
| GET | `/users` | admin | List users |
| GET | `/users/:id` | admin | Get user |
| POST | `/users` | admin | Create user |
| PATCH | `/users/:id` | admin | Update user |
| GET | `/records` | analyst, admin | List (pagination + filters) |
| GET | `/records/:id` | analyst, admin | Get one |
| POST | `/records` | admin | Create |
| PATCH | `/records/:id` | admin | Update |
| DELETE | `/records/:id` | admin | Soft delete |
| GET | `/dashboard/overview` | viewer, analyst, admin | Summary, category totals, recent activity |
| GET | `/dashboard/insights` | analyst, admin | Overview + weekly/monthly trends |

### Query params (GET `/records`)

- `date_from`, `date_to` (ISO dates)
- `category` (substring match)
- `type`: `income` | `expense`
- `search` (description or category)
- `page`, `page_size` (default page 1, size 20, max 100)

### Access control (assumptions)

- **Viewer**: dashboard overview only; cannot list raw transactions or call insights trends.
- **Analyst**: read records + insights; cannot mutate records or manage users.
- **Admin**: full record CRUD, user management, all dashboard routes.

Financial records are **shared** (single-tenant demo); `created_by_id` is audit metadata.

## Documentation

OpenAPI is not generated automatically; you can explore payloads via **`README`** and trial calls, or import routes into a Swagger tool if you extend the project.

## Tradeoffs

- Aggregates and trends load active rows in memory — appropriate for the assignment scale; for production you would push more into SQL/warehouse.
- Default `JWT_SECRET` in `.env` is for local use only.
