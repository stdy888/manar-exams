This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates in development.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy this app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out [the Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Account requests, notifications, and WhatsApp

Before deploying the account-request and notification changes, review and apply
`supabase/migrations/20261207000000_secure_notifications_and_account_requests.sql`
to the existing Supabase project. It adds request-processing metadata and
restricts notification table access to each authenticated user's own rows.
It does not delete application data. The migration replaces existing policies
on `notifications` and `teacher_requests`; inspect the current policies first.
The unique active-request index will fail safely if duplicate active requests
already exist; resolve those duplicates without deleting request history, then
retry the migration.

The public registration form creates a pending request only. An owner approval
creates a teacher account without a password and sends a one-time Supabase
password-setup link only when the official WhatsApp Cloud API is configured.
The account can sign in only after the recipient sets a password. Student
accounts and in-platform student notifications are not currently supported.

To enable approved WhatsApp Business Cloud API messaging, set these values in
the server-side environment only:

- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_TEMPLATE_NAME`
- `WHATSAPP_TEMPLATE_LANGUAGE` (for example `ar`)
- `WHATSAPP_GRAPH_API_VERSION` (for example `v25.0`)
- `APP_BASE_URL` (the canonical HTTPS site URL)

Create and get Meta approval for a WhatsApp message template with three body
parameters in this order: recipient full name, login email, and password-setup
link. Until the migration and provider configuration are completed, the
owner UI reports the corresponding setup or send state; it does not report a
message as sent unless Meta returns a message ID.
