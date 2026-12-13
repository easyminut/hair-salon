# Lumen Salon

Live queue, appointments, floor, billing.

## Demo logins

| Role | Mobile | Password |
|---|---|---|
| Owner | 9000000001 | owner123 |
| Reception | 9000000002 | staff123 |
| Stylist | 9000000003 | staff123 |
| Customer | 9000000004 | cust123 |

## Run

```
cd hair-salon
cp .env.example .env.local
# set DATABASE_URL (Neon) and AUTH_SECRET
npm install
npm run dev
```

Open http://localhost:3000

- `/` wait + 3D floor (no login)
- `/book` queue or slot (login to confirm)
- `/staff` next token + waiting list
- `/owner` hours, QR, revenue
