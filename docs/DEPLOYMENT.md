# MediMate Deployment

The current production deployment uses Railway for the backend and database,
and Expo Application Services (EAS) for mobile builds.

Follow the [Quick Deployment Guide](./QUICK_DEPLOY.md) for the complete
step-by-step process, including Railway variables, database setup, endpoint
checks, and configuring the Expo production API URL.

## Required production configuration

### Railway backend

- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: randomly generated secret with at least 32 characters

### EAS app build

- `EXPO_PUBLIC_API_URL`: public Railway backend URL, configured in the EAS
  `production` environment

The API URL is bundled into each app build. Rebuild and reinstall the app after
changing this value.
