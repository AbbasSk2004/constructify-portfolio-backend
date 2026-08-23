# Constructify API

This is a decoupled Express + MySQL API. It deliberately keeps public reads and admin writes in separate route and controller trees.

## Directory tree

```text
back/
├── config/env.js
├── controllers/
│   ├── admin/
│   │   ├── authController.js
│   │   ├── contentController.js
│   │   ├── projectsController.js
│   │   └── [singleton/collection domain controllers]
│   └── public/
│       ├── contentController.js
│       ├── projectsController.js
│       └── [singleton/collection domain controllers]
├── db/
│   ├── contentRepository.js
│   ├── pool.js
│   ├── projectsRepository.js
│   ├── schema.sql
│   ├── seed.sql
│   └── sectionsRepository.js
├── middleware/
│   ├── auth.js
│   ├── errors.js
│   ├── sectionUpload.js
│   └── upload.js
├── routes/
│   ├── admin/
│   │   ├── authRoutes.js
│   │   ├── collectionsRoutes.js
│   │   └── [singleton routes]
│   └── public/
│       ├── collectionsRoutes.js
│       └── [singleton routes]
├── scripts/
│   ├── createAdmin.js
│   └── seed.js
├── services/
│   ├── mediaService.js
│   └── revalidateCache.js
├── utils/
│   ├── httpError.js
│   └── projectInput.js
├── .env.example
├── package.json
└── server.js
```

## Run

1. Copy `.env.example` to `.env` and set every secret and database value.
2. Run the DDL: `mysql < db/schema.sql`.
3. Install backend dependencies: `npm install` from this directory.
4. Seed sample content: `npm run db:seed`.
5. Create an admin: `npm run create-admin -- admin@example.com "strong-password" "Admin Name"`.
6. Start development mode: `npm run dev`.

The API listens on `http://localhost:5000` by default.

## Endpoints

Public singleton bundles:

- `GET /api/public/site`
- `GET /api/public/hero`
- `GET /api/public/about`
- `GET /api/public/services`
- `GET /api/public/projects`

Public collections:

- `GET /api/public/projects/items?category=residential`
- `GET /api/public/services/items`
- `GET /api/public/nav-items`
- `GET /api/public/social-links`
- `GET /api/public/hero-counters`
- `GET /api/public/about-features`
- `GET /api/public/track-record-stats`
- `GET /api/public/project-categories`
- `GET /api/public/projects/:id`

Admin (all require the HTTP-only JWT cookie):

- `POST /api/admin/auth/login` with `{ "email": "...", "password": "..." }`
- `GET /api/admin/auth/me`
- `POST /api/admin/auth/logout`
- `GET|PUT /api/admin/site`
- `GET|PUT /api/admin/hero` (`bgImage` upload supported)
- `GET|PUT /api/admin/about` (`mainImage` and `secondaryImage` uploads supported)
- `GET|PUT /api/admin/services` (`featureCardImage` upload supported)
- `GET|PUT /api/admin/projects`
- `GET|POST|PUT|DELETE /api/admin/projects/items[/:id]`
- `GET|POST|PUT|DELETE /api/admin/services/items[/:id]`
- `GET|POST|PUT|DELETE /api/admin/nav-items[/:id]`
- `GET|POST|PUT|DELETE /api/admin/social-links[/:id]`
- `GET|POST|PUT|DELETE /api/admin/hero-counters[/:id]`
- `GET|POST|PUT|DELETE /api/admin/about-features[/:id]`
- `GET|POST|PUT|DELETE /api/admin/track-record-stats[/:id]`
- `GET|POST|PUT|DELETE /api/admin/project-categories[/:id]`

Project create/update accepts JSON URLs or `multipart/form-data`. Upload the primary image in `image` and additional images in repeated `gallery` fields. Existing gallery URLs can be supplied as a JSON array in `galleryImages`. Uploaded files are sent to Cloudinary before their secure URLs are stored in MySQL.

After each successful project create, update, or delete, the API POSTs `{ "tags": ["projects"] }` to `NEXT_REVALIDATE_URL` with `x-revalidate-secret: NEXT_REVALIDATE_SECRET`.
