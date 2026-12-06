# Quick Deployment Guide

This guide deploys the MediMate backend to Railway and builds the Expo app
against its public URL.

The static website is also deployed at
https://medimate-website-production.up.railway.app. Its doctor directory,
appointment requests, and AI assistant use the Railway backend configured in
`website/app.js`. The website root is the sign-in page; successful patient
authentication opens the separate `app.html` main page. A saved token alone
does not grant access to the app page; sign-in must happen in the current
browser tab. The current doctor records are sample data, not verified
clinicians. Signed-in patients can open **My profile** to update their name,
phone, and optional health and emergency-contact details. Live video calling is
not configured; video selections create appointment requests only.

## Prerequisites

- Railway account
- Expo account
- Railway PostgreSQL service, or another PostgreSQL database

## 1. Create a Railway project and database

1. Create a new project in the Railway dashboard.
2. Add a PostgreSQL service to the project.
3. Install and log in to the Railway CLI, then link the local backend folder to
   the new project:

```bash
npm install -g @railway/cli
railway login
cd backend
railway link
```

Choose the Railway project you just created.

## 2. Deploy the backend

From the `backend` directory, upload and deploy the backend:

```bash
railway up
```

Follow the CLI prompt to create a backend service if it asks. In the Railway
dashboard, open that service's Variables and add:

   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}` (use the actual PostgreSQL
     service name if it is not `Postgres`)
   - `JWT_SECRET` = a randomly generated secret with at least 32 characters
   - `PERPLEXITY_API_KEY` = optional, for AI food analysis

Railway uses the build and start scripts from `backend/package.json`. After
setting the variables, redeploy the backend if Railway does not deploy it
automatically. Generate a public domain for the service in Railway's Networking
settings and save the URL, such as `https://your-service.up.railway.app`.

The backend requires both `DATABASE_URL` and `JWT_SECRET` in production. It
will return an error rather than use temporary in-memory data if either
required setting is missing.

## 3. Create the database tables

Run the schema push from the linked backend directory:

```bash
railway run npm run db:push
```

If prompted, select the backend service. This command uses the service's
`DATABASE_URL`; do not paste database credentials into source files or commit
them.

## 4. Check the backend

Replace the example domain with the public URL Railway generated:

```bash
curl https://your-service.up.railway.app/api/health
curl -X POST https://your-service.up.railway.app/api/auth/guest
```

The health endpoint should return `{"status":"ok"}`. The guest endpoint should
return a token and guest user. Keep the token private.

## 5. Point Expo production builds to Railway

The `preview` and `production` profiles in `expo/eas.json` already point to the
Railway backend URL. Update those values if you change the backend domain, then
build the production app:

```bash
cd expo
npx eas-cli login
npx eas-cli build --platform android --profile production
```

The API URL is embedded in the app at build time. Rebuild and reinstall the
application after changing it.

## Local development

The Expo development profile uses `http://localhost:3000`. Start the backend
and Expo app in separate terminals:

```bash
cd backend
npm run dev
```

```bash
cd expo
npm run start
```

For local development with a persistent database, configure `DATABASE_URL` in
`backend/.env`; otherwise the backend uses its in-memory development database.

## Troubleshooting

### Guest sign-in or login fails

- Confirm `/api/health` returns `{"status":"ok"}`.
- Confirm `DATABASE_URL` and `JWT_SECRET` are set on the Railway backend service.
- Check Railway deployment logs for database or authentication errors.
- Confirm the EAS environment's `EXPO_PUBLIC_API_URL` is the Railway URL, then
  rebuild the app.

### Database tables are missing

Run `railway run npm run db:push` from the backend directory after linking the
Railway project and backend service.

### CORS errors

The backend includes CORS headers for its API routes. Verify the app is calling
the correct Railway domain and that the deployment is active.
