# StreamVault — Private Invite-Only Video Platform

A full-stack web app for hosting your own private, subscription-based video platform. Works on mobile and desktop.

## Features

- **Google Sign-In** — members log in with their Google/Gmail account
- **Invite-only access** — new users must enter a code given by an existing member
- **Monthly invite codes** — each active subscriber gets one code per month to invite someone
- **Subscription required** — members pay a monthly fee to watch content (Stripe-ready)
- **Owner account** — your email bypasses invites and subscriptions entirely
- **Video upload & streaming** — upload movies/videos with title, description, thumbnail
- **Custom video player** — play/pause, volume, seek, fullscreen, works on mobile
- **Responsive design** — looks great on phones, tablets, and computers

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in:

| Variable | How to get it |
|---|---|
| `DATABASE_URL` | Keep as `file:./dev.db` for local SQLite |
| `NEXTAUTH_SECRET` | Run `openssl rand -base64 32` |
| `NEXTAUTH_URL` | `http://localhost:3000` for local dev, your domain in production |
| `GOOGLE_CLIENT_ID` | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) |
| `GOOGLE_CLIENT_SECRET` | Same as above |
| `OWNER_EMAIL` | Your Gmail address — you will have full access |

### 3. Set up Google OAuth

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project (or use existing)
3. Go to **APIs & Services > Credentials > Create Credentials > OAuth 2.0 Client ID**
4. Application type: **Web application**
5. Add Authorized Redirect URI: `http://localhost:3000/api/auth/callback/google`
6. Copy the Client ID and Secret into your `.env.local`

### 4. Initialize the database

```bash
npm run db:push
```

### 5. Run the app

```bash
npm run dev
```

Open http://localhost:3000 — sign in with your owner email and you are in!

---

## How It Works

### User Flow

```
Visit site -> Sign in with Google
    |
New user?
    |-- Owner email -> Full access immediately
    +-- Other -> Enter invite code -> Subscribe -> Watch videos

Existing member with active subscription -> Watch videos
Subscription expired -> Redirect to subscribe page
```

### Invite System

- Every active subscriber gets **one invite code per month**
- Go to **Dashboard > Monthly Invite Code > Generate My Code**
- Share the code with one person — it expires in 30 days and can only be used once
- The invited person signs in with Google, enters the code, then subscribes

### Subscription

- The subscribe page is currently wired to a manual activation endpoint (for testing)
- To add **real payments**, integrate Stripe:
  1. Add `stripe` package: `npm install stripe`
  2. Create a Stripe checkout session in `/api/subscription/checkout/route.js`
  3. Handle Stripe webhooks in `/api/subscription/webhook/route.js`
  4. Update user's `subscriptionStatus` and `subscriptionEnd` from webhook

### Uploading Videos

- Only the Owner account can upload
- Go to the **Upload** page (visible in nav when logged in as owner)
- Supports MP4, MOV, AVI, MKV
- Add a title, optional description, and optional thumbnail image
- Videos are stored in `public/uploads/videos/` (move to S3/Cloudflare R2 for production)

---

## Production Deployment

### Recommended: Deploy on a VPS (DigitalOcean, Linode, etc.)

1. Point your domain to the server
2. Set `NEXTAUTH_URL` to your domain (e.g. `https://yourdomain.com`)
3. Add your domain to Google OAuth allowed redirect URIs
4. Use PostgreSQL instead of SQLite (change `DATABASE_URL` and schema provider to `postgresql`)
5. Store videos on **Cloudflare R2** or **AWS S3** instead of local disk
6. Use **PM2** or **Docker** to keep the app running

### Deploy on Vercel

```bash
npx vercel
```

Note: Vercel has a 4.5MB API body limit. For video uploads use Cloudflare R2 with presigned URLs.

---

## Changing the Subscription Price

Default is **$9.99/month**. To change:
- Edit `amount` in `app/api/subscription/route.js` (value in cents, e.g. `1499` = $14.99)
- Update the displayed price in `app/subscribe/page.js`

---

## File Structure

```
app/                    Next.js App Router pages and API routes
  page.js               Home (video grid)
  login/                Google sign-in page
  invite/               Enter invite code
  subscribe/            Subscription page
  upload/               Upload video (owner only)
  watch/[id]/           Video player page
  dashboard/            User dashboard and invite codes
  api/                  Backend API routes
components/             Reusable React components
lib/                    Auth helpers, Prisma client, utilities
prisma/schema.prisma    Database schema
public/uploads/         Uploaded videos and thumbnails (gitignored)
```
