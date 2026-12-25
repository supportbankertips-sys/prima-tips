# Altima Tips — MongoDB + Vercel application

Responsive Next.js + TypeScript platform starter for football predictions, free/premium tips, email-or-phone registration, login, member dashboard, VIP subscription expiry in East Africa Time, theme switching and a server-side Paylork integration boundary.

## Stack
- Next.js App Router
- TypeScript / React
- MongoDB Atlas + Prisma MongoDB connector
- Vercel deployment
- Paylork Kenya and Global payment adapter

## 1. Create MongoDB Atlas database
1. Create a MongoDB Atlas project and cluster.
2. Create a database user with a strong password.
3. Configure Network Access for Vercel. Prefer Atlas network access controls appropriate to your deployment; do not leave the database publicly open without considering the security implications.
4. Copy the Atlas connection string and replace username, password and database name.
5. Ensure the cluster is a replica set (Atlas clusters are replica-set based). Prisma interactive transactions used by payment webhooks require transaction-capable MongoDB deployment.

Set `DATABASE_URL` to a string similar to:
```env
DATABASE_URL="mongodb+srv://USERNAME:PASSWORD@cluster-name.xxxxx.mongodb.net/prima_tips?retryWrites=true&w=majority"
```
URL-encode special characters in the database password.

## 2. Run locally
Requirements: Node.js 20+ and a MongoDB Atlas cluster (or local replica set).

```bash
npm install
cp .env.example .env
# Fill DATABASE_URL, AUTH_SECRET, APP_URL and Paylork credentials.
npx prisma generate
npx prisma db push
npm run dev
```
Open http://localhost:3000.

MongoDB Prisma setup uses `provider = "mongodb"` and ObjectId-backed document IDs. Use `prisma db push`; Prisma Migrate is not supported for MongoDB.

## 3. Deploy to Vercel
1. Push this project to a GitHub, GitLab or Bitbucket repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset: Next.js.
4. Add the environment variables below under **Project → Settings → Environment Variables**. Add them for Production, Preview and Development as appropriate.
5. Deploy. The included `vercel.json` uses the Next.js framework and runs Prisma generation before build; `postinstall` also generates the Prisma client.
6. After setting/changing `DATABASE_URL`, redeploy. Run `npx prisma db push` from a trusted local/admin environment when the schema changes; do not expose database credentials in client-side code.

### Required Vercel environment variables
- `DATABASE_URL` — MongoDB Atlas connection string
- `AUTH_SECRET` — long, random secret (32+ bytes)
- `APP_URL` — deployed canonical URL, e.g. `https://your-domain.vercel.app`
- `PAYLORK_KENYA_API_KEY`
- `PAYLORK_GLOBAL_API_KEY`
- `PAYLORK_WEBHOOK_SECRET`
- `PAYLORK_KENYA_BASE_URL`
- `PAYLORK_GLOBAL_BASE_URL`
- `PAYLORK_KENYA_ENABLED`
- `PAYLORK_GLOBAL_ENABLED`

All payment credentials must remain server-only. Never prefix secrets with `NEXT_PUBLIC_`.

## 4. Paylork integration
The adapter in `lib/paylork.ts` is a server-side integration boundary for the Kenya STK and Global collections flows. Verify endpoint paths, merchant permissions, payload fields, provider availability, signature headers and webhook payloads against your active Paylork account and the current documentation before production. Run test transactions before accepting customer payments. The webhook route rejects events that fail signature verification.

Documentation:
- https://docs.paylorke.com
- https://docs.paylorke.com/global-payments

## 5. Package prices
Example prices are in `lib/plans.ts`:
- Daily: KES 250
- Weekly: KES 1,000
- Monthly: KES 3,000

Change these values before launch. The checkout route obtains price values from server-side configuration, not from the browser. Confirm whether your Paylork merchant API expects amounts in major or minor currency units and adjust the adapter consistently before production.

## 6. Subscription expiry
- Daily: next midnight in Africa/Nairobi.
- Weekly: midnight seven calendar days after activation.
- Monthly: midnight on the corresponding date in the following calendar month.
- Server-side access checks determine whether premium content is available.

For reliable expiry processing at scale, add a scheduled Vercel Cron Job or another trusted scheduler to mark expired subscriptions. The current dashboard and premium route also refresh stale subscription states on access.

## 7. Main routes
- `/` — homepage, free tips and VIP packages
- `/register`, `/login` — authentication
- `/dashboard` — member dashboard and payment history
- `/premium` — gated premium tips
- `/admin` — basic admin overview (ADMIN role only)
- `/api/checkout` — authenticated payment initiation
- `/api/paylork/webhook` — payment webhook

## 8. Production work still required
This is a full-stack starter, not a fully audited production service. Before launch:
- Build full admin CRUD screens for publishing/editing/deleting tips, managing members, and reviewing/refunding payments.
- Verify Paylork merchant configuration and end-to-end payment/webhook behavior.
- Add webhook event reconciliation and provider status verification where Paylork requires it.
- Add rate limiting, bot protection, email/phone verification, password reset and MFA for administrators.
- Add CSRF/origin protection and audit logs for privileged operations.
- Add a trusted scheduled expiry job and operational monitoring.
- Add privacy policy, terms, age gating, responsible gambling resources and country-specific legal compliance.
- Have the payment amount units and package prices confirmed with Paylork before live checkout.

## Disclaimer
Altima Tips provides predictions and informational content, not guaranteed outcomes or financial advice. Add legal-age controls, responsible-gambling messaging and country-specific restrictions before public launch.
