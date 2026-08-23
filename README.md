# Constructify API

The Express REST API for Constructify. This repository is the backend only and is deployed
independently from the Next.js frontend.

Public endpoints are read-only. Admin endpoints use an HTTP-only JWT cookie and are protected by
authentication and rate limiting. MySQL owns the content data, Cloudinary owns uploaded images,
and successful mutations notify the frontend revalidation webhook.

## Stack

- Node.js 20 and Express
- MySQL with `mysql2` connection pooling
- HTTP-only JWT authentication
- Multer and Cloudinary uploads
- Helmet, CORS, cookie-parser, and express-rate-limit
- Docker deployment on Render

## Local Development

```bash
npm ci
npm run dev
```

The API listens on `http://localhost:5000` unless `PORT` is configured.

Initialize the database and admin account before using protected routes:

```bash
mysql < db/schema.sql
npm run db:seed
npm run create-admin -- admin@example.com "strong-password" "Admin Name"
```

## Environment Variables

Set production values in the Render service dashboard. `FRONTEND_URL` must be the exact Vercel
origin, without a path or trailing slash. Do not use `*` when credentialed CORS is enabled.

| Variable | Required | Value |
| --- | --- | --- |
| `NODE_ENV` | Yes |  |
| `PORT` | Provided by Render |  |
| `FRONTEND_URL` | Yes |  |
| `DATABASE_URL` | Yes, unless using `DB_*` |  |
| `DB_HOST` | Only without `DATABASE_URL` |  |
| `DB_PORT` | Only without `DATABASE_URL` |  |
| `DB_NAME` | Only without `DATABASE_URL` |  |
| `DB_USER` | Only without `DATABASE_URL` |  |
| `DB_PASSWORD` | Only without `DATABASE_URL` |  |
| `DB_CONNECTION_LIMIT` | No |  |
| `JWT_SECRET` | Yes |  |
| `JWT_EXPIRES_IN` | No |  |
| `JWT_COOKIE_MAX_AGE_MS` | No |  |
| `JWT_COOKIE_NAME` | Yes |  |
| `COOKIE_SECURE` | No |  |
| `CLOUDINARY_CLOUD_NAME` | Yes for uploads |  |
| `CLOUDINARY_API_KEY` | Yes for uploads |  |
| `CLOUDINARY_API_SECRET` | Yes for uploads |  |
| `NEXT_REVALIDATE_URL` | Yes |  |
| `NEXT_REVALIDATE_SECRET` | Yes |  |

For production, the API automatically sets authentication cookies with `HttpOnly`, `Secure`, and
`SameSite=None`. The frontend and backend must use HTTPS. The frontend's server-side auth proxy
forwards the cookie to this API for protected SSR and Server Action requests.

## Docker

Build and run the same image used by Render:

```bash
docker build -t constructify-api .
docker run --rm -p 5000:5000 --env-file .env constructify-api
```

The container uses Node 20 Alpine, installs production dependencies with `npm ci --omit=dev`, runs
as the non-root `node` user, and starts with `node server.js`.

## Render Deployment

1. Create a Render Web Service from this backend repository.
2. Select Docker as the runtime. The repository-root `Dockerfile` is used automatically.
3. Configure every required environment variable in Render.
4. Set `FRONTEND_URL` to the exact deployed Vercel origin.
5. Set `NEXT_REVALIDATE_URL` to the Vercel `/api/revalidate` endpoint.
6. Deploy and verify `GET /health` before testing admin login.

Render supplies `PORT`; Express reads it at runtime. Do not bake environment files or secrets into
the image.

## API Overview

Public reads are served under `/api/public/*`. Authenticated mutations and live admin reads are
served under `/api/admin/*`. Key endpoints include:

- `GET /health`
- `POST /api/admin/auth/login`
- `GET /api/admin/auth/me`
- `POST /api/admin/auth/logout`
- `PUT /api/admin/profile`
- `GET|PUT /api/admin/hero`
- `GET|PUT /api/admin/about`
- `GET|PUT /api/admin/services`
- `GET|PUT /api/admin/projects`
- Collection CRUD under `/api/admin/hero-counters`, `/api/admin/about-features`,
  `/api/admin/track-record-stats`, `/api/admin/services/items`, and `/api/admin/projects/items`
