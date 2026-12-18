# Vercel deployment notes

This repository contains a Django API at the repository root and a Vite/React
frontend in `frontend/`. Deploy them as two Vercel projects connected to the
same GitHub repository.

## 1. Database

Vercel Functions do not provide a durable local SQLite disk. Keep your local
SQLite database for development; use a hosted PostgreSQL database (for example,
Neon) for the deployed demo.

Do not upload `db.sqlite3`. The Django settings use PostgreSQL when
`DJANGO_DB_ENGINE=django.db.backends.postgresql` is set and require SSL by
default (`DJANGO_DB_SSLMODE=require`).

## 2. Backend Vercel project

Create a Vercel project from this repository:

- Root Directory: repository root (`./`)
- Framework: allow Vercel to detect Django/Python
- Build command: leave the detected/default setting
- Install command: leave default (Vercel installs root `requirements.txt`)

Set these environment variables for Production (and Preview too if you will use
Preview deployments):

- `DJANGO_SECRET_KEY`: a newly generated, long random secret
- `DJANGO_DEBUG`: `False`
- `DJANGO_ALLOWED_HOSTS`: `.vercel.app`
- `DJANGO_DB_ENGINE`: `django.db.backends.postgresql`
- `DJANGO_DB_NAME`: database name from your hosted PostgreSQL provider
- `DJANGO_DB_USER`: database username
- `DJANGO_DB_PASSWORD`: database password
- `DJANGO_DB_HOST`: database host
- `DJANGO_DB_PORT`: `5432`
- `DJANGO_DB_SSLMODE`: `require`
- `DJANGO_FRONTEND_ORIGIN`: exact deployed frontend URL, e.g. `https://your-frontend.vercel.app`
- `DJANGO_CORS_ALLOWED_ORIGINS`: same exact frontend URL
- `DJANGO_CSRF_TRUSTED_ORIGINS`: same exact frontend URL

Deploy the backend and copy its Vercel URL.

## 3. Frontend Vercel project

Create a second Vercel project from the same GitHub repository:

- Root Directory: `frontend`
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment variable `VITE_API_BASE_URL`: `https://YOUR-BACKEND.vercel.app/api`

Replace the example backend URL with the actual backend deployment URL, then
redeploy the frontend. The frontend defaults to `/api` locally, so local
development behavior is unchanged.

After the frontend has its final URL, update the backend's
`DJANGO_FRONTEND_ORIGIN`, `DJANGO_CORS_ALLOWED_ORIGINS`, and
`DJANGO_CSRF_TRUSTED_ORIGINS` values to that exact URL, then redeploy backend.

## 4. Database setup

After setting the backend environment variables, run migrations against the
hosted PostgreSQL database from your local machine with those same database
environment variables set:

```bash
python manage.py migrate
```

Create a demo administrator with:

```bash
python manage.py createsuperuser
```

If using one of the project's seed scripts, inspect it first and run it only
once. Some seed scripts create or reset users/data. Change all demo passwords
before sharing the site.

## 5. Important limitations for this demo

- Do not deploy real employee, travel, financial, or identity documents.
- Vercel Function local storage is ephemeral. Uploaded receipts, vehicle
  documents, QR images, and other files saved under Django `MEDIA_ROOT` are
  not durable and may disappear between executions. Upload workflows need
  persistent object storage (such as Vercel Blob or another object-storage
  provider) before relying on them.
- Use dummy data and unique demo credentials. Do not expose real production
  records or secrets.
- Vercel Hobby is intended for personal, non-commercial use. A genuinely
  personal project that your boss is only reviewing may fit that purpose;
  if the app is being used to conduct company business or as a company service,
  obtain employer approval or use an appropriate paid/business plan.
