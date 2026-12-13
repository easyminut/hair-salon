# Lumen Salon

Live queue, appointments, floor, billing. Next.js + Neon Postgres.

## Run

```
cd hair-salon
npm install
npm run dev
```

Open http://localhost:3000

## Demo login

| Role | Mobile | Password |
| Owner | 9000000001 | owner123 |
| Reception | 9000000002 | staff123 |
| Stylist | 9000000003 | staff123 |
| Customer | 9000000004 | cust123 |

First public page load seeds the database.

Env: copy `.env.example` to `.env.local` (`DATABASE_URL`, `AUTH_SECRET`).
