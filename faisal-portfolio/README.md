# Faisal Ramzan: Portfolio CMS

A full-stack personal portfolio with a private admin dashboard. The public site is a cinematic, fluid-responsive
React app; everything on it (profile, projects, GitHub repos, education, skills, certifications, CV, social links,
settings) is edited from `/admin` - no code changes or VS Code needed after deployment.

> **Concept:** *From code to experience.* The hero layers a code window, its rendered result and a live metric.

## Features

**Public site**
- Hero, About, Professional Profile (card + journey), Skills, Featured project, Projects showcase, Education timeline,
  Certifications, GitHub, Resume, Contact - with a scroll progress bar, optional desktop cursor, light/dark themes.
- Immersive project scenes (image reveal, parallax, floating tech labels, progress rail) → full case-study pages with
  gallery + fullscreen lightbox (keyboard, swipe, zoom) and an accessible HTML5 video player.
- **No fake content.** Sections, links and buttons whose data does not exist (GitHub, LinkedIn, CV, images, case-study text)
  are hidden rather than filled with placeholders. Skills show honest *level labels*, never percentages.
- Universal responsive system: fluid root font-size + `clamp()` type + CSS Grid `auto-fit`, ~6 content-based breakpoints,
  safe-area insets, landscape/short-viewport rules, ultra-wide and 4K/TV scaling, a simplified layout for watch-sized
  screens (≤ 21em), `prefers-reduced-motion`, touch-equivalent interactions (nothing depends on `:hover`).
- SEO: title/meta, Open Graph/Twitter, canonical, `Person` + `CreativeWork` JSON-LD, `robots.txt`, dynamic `sitemap.xml`.

**Admin dashboard** (`/admin/login` → `/admin/dashboard`)
- JWT auth, bcrypt hashing, change password, logout (invalidates sessions), rate-limited login.
- CRUD + reorder for Projects, Education, Skills, Certifications, Social links; Profile, Website & SEO settings.
- **GitHub:** save username → *Sync GitHub* → per repo choose **Import / Import as featured / Ignore**, then Hide/Show/Feature.
  Sync never overwrites fields you edited by hand ("Reset to GitHub" asks for confirmation).
- CV manager (upload, replace, set active, delete), media library, contact messages (unread/read/archived/delete).

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, plain CSS (no UI kit), zero runtime dependencies besides React |
| Backend | Node.js, Express 4, Mongoose, Zod validation, Helmet, CORS allow-list, express-rate-limit, Multer |
| Database | MongoDB (Atlas) |
| Auth | JWT (HS256) + bcryptjs |
| Media | Cloudinary (falls back to local disk for development) |
| Integrations | GitHub REST API (public repos only) |
| Hosting | Vercel (frontend) · Render (API) · MongoDB Atlas |

## Folder structure

```
faisal-portfolio/
├── backend/
│   ├── src/
│   │   ├── server.js            app, security middleware, routes, admin bootstrap
│   │   ├── config.js            validated environment variables
│   │   ├── models/index.js      Admin, Profile, Project, Education, Skill, Certification, SocialLink,
│   │   │                        ContactMessage, GitHubSettings, WebsiteSettings, Resume, Media
│   │   ├── schemas.js           Zod input validation (http(s)-only URLs, length limits)
│   │   ├── middleware/          auth, validation, rate limiters, error handler
│   │   ├── routes/              public.js · auth.js · admin.js
│   │   ├── utils/               storage (Cloudinary/local + file-signature check), github, mailer, slug
│   │   ├── seedData.js · seed.js  starting content taken only from the CV
│   │   └── scripts/syncDefaults.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          Nav, Hero, About/Profile, Skills, Featured, Projects, Sections, Media, Chrome, ui
│   │   ├── pages/               Home, ProjectPage
│   │   ├── admin/               AdminApp, pages, ResourceManager, form inputs (lazy-loaded chunk)
│   │   ├── lib/                 router, api, site/theme context, hooks, seo, img helpers
│   │   ├── content/defaults.json  CV-based fallback shown instantly / when the API is offline
│   │   └── styles/              base.css · public.css · admin.css
│   └── .env.example
├── vercel.json · render.yaml · .gitignore · .env.example · README.md
```

## Installation

Requirements: Node.js ≥ 18.18, a MongoDB database (Atlas free tier is fine).

```bash
git clone <your-repo-url> faisal-portfolio && cd faisal-portfolio
```

### Backend setup
```bash
cd backend
cp .env.example .env        # then edit .env (see below)
npm install
npm run seed                # loads the CV content into an EMPTY database (safe to re-run)
npm run dev                 # http://localhost:5000
```

### Frontend setup
```bash
cd frontend
cp .env.example .env        # leave VITE_API_URL empty for local dev
npm install
npm run dev                 # http://localhost:5173 (Vite proxies /api to :5000)
```

### MongoDB setup
1. Create a free cluster on MongoDB Atlas → *Database Access*: create a user → *Network Access*: allow your IP
   (use `0.0.0.0/0` for Render, then rely on the strong user password).
2. *Connect → Drivers*: copy the connection string into `MONGO_URI` (add a database name, e.g. `/faisal-portfolio`).

### Environment variables
**backend/.env**

| Variable | Notes |
|---|---|
| `MONGO_URI` | Atlas connection string |
| `JWT_SECRET` | 32+ random chars: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CLIENT_URL` | Frontend origin(s), comma-separated. **Required in production** (CORS + sitemap) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First admin, created automatically if none exists (password ≥ 12 chars) |
| `CLOUDINARY_*` | Cloud name, API key, API secret |
| `GITHUB_TOKEN` | Optional. A token with **no scopes** only raises the rate limit |
| `SMTP_*`, `NOTIFY_EMAIL` | Optional email notification for new contact messages |

**frontend/.env**: `VITE_API_URL` (production: `https://<service>.onrender.com/api`), `VITE_SITE_URL`.
Only public values go here; every `VITE_` variable is visible in the browser.

### GitHub API setup
1. Admin → **GitHub** → enter your username → *Save* (the API verifies the account).
2. Click **Sync GitHub**. Public repositories appear under *To review*.
3. Choose *Import*, *Import as featured* or *Ignore*. Imported repos become project cards; edit them in **Projects**
   (title, description, image, live URL, technologies, category, year, order).
4. No OAuth is required. If you hit the 60 requests/hour unauthenticated limit, create a fine-grained token with
   *Public repositories (read-only)* and set `GITHUB_TOKEN` on the server.

### Cloudinary setup
Create a free account, copy the cloud name / API key / secret into the backend env. Images are delivered with
`f_auto,q_auto` and responsive `srcset` widths. Without Cloudinary, files are written to `backend/uploads` (not persistent on Render's free tier).

### Admin login setup
Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before the first start; open `/admin/login`. Change the password under
**Admin Account** afterwards (this signs out all other sessions). Admin pages are `noindex`, excluded in `robots.txt`
and not linked anywhere on the public site.

If login says "Invalid email or password" (the admin was created earlier with a different password), run `npm run reset-admin` in `backend/` and restart.

## Development
```bash
npm run dev          # in backend/ and frontend/ (two terminals)
npm run seed         # backend: initial CV content (only fills empty collections)
npm run sync-defaults  # backend: regenerate frontend/src/content/defaults.json from seedData.js
```

## Production / Deployment
1. **Database:** MongoDB Atlas (above).
2. **API on Render:** *New → Blueprint* from this repo (`render.yaml`) or a Web Service with root `backend`, build `npm install`,
   start `npm start`. Set the secrets in the dashboard (`CLIENT_URL` = your Vercel URL).
3. **Frontend on Vercel:** import the repo; `vercel.json` builds `frontend/`. Add `VITE_API_URL=https://<render-service>.onrender.com/api`
   and `VITE_SITE_URL=https://<your-domain>`. In `vercel.json` replace `REPLACE-WITH-YOUR-RENDER-SERVICE` (sitemap rewrite).
   The catch-all rewrite makes deep links (`/projects/...`, `/admin/...`) work after refresh.
4. In `frontend/public/robots.txt` uncomment/set the `Sitemap:` line with your domain.
5. Run `npm run seed` once against the production `MONGO_URI` (locally with the production URI, or in Render's shell).
6. Sign in at `/admin/login`, upload your CV, add GitHub / LinkedIn links, project screenshots.

Production checklist: no `localhost` URL remains (the API base is `VITE_API_URL`); CORS only allows `CLIENT_URL`;
`NODE_ENV=production`; secrets exist only as environment variables.

## Security notes
- Passwords: bcrypt (cost 12). JWTs are HS256, 8 h, bound to a `tokenVersion` so logout / password change revokes them.
  The token lives in `sessionStorage` (cleared when the tab closes).
- Every `/api/admin/*` route requires the JWT; all input is validated with Zod; only `http(s)` URLs (and `mailto:` social
  links) are accepted and the frontend re-checks hrefs, so `javascript:` links cannot be stored or rendered.
- Rendering is XSS-safe: user content is rendered as React text, never `dangerouslySetInnerHTML`.
- Uploads: allow-listed types **verified by file signature**, per-type size limits, random server-side filenames.
- Rate limits: login (10/15 min), contact (5/hour/IP + hidden honeypot field), uploads, general API.
- Helmet headers, CORS allow-list, 1 MB JSON body limit, no stack traces in production errors.
- The GitHub token, Mongo URI, JWT secret, Cloudinary and SMTP secrets are server-only environment variables; the public
  API (`/api/public/*`) returns only whitelisted fields. The phone number is public only if "Show phone" is enabled.
- `.env` is git-ignored; `.env.example` files contain placeholders only.
