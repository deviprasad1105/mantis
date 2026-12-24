# Mantis Parfum

Astro 7 store (server-rendered, SQLite database). Needs Node 22.23.4 or newer.

    nvm use            # picks the version in .nvmrc
    npm install
    npm run dev        # http://localhost:4321 while editing
    npm run build && npm start   # production server
    npm test           # end-to-end checks against the build

- **Admin:** sign in at `/login` with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`. They are read once, when the account is first created.
- **Going live:** set `SITE_URL=https://your-domain` in `.env` before `npm run build`, run behind HTTPS, set `HOST=0.0.0.0` if needed, and make your proxy pass `Host`, `X-Forwarded-Proto` and `X-Forwarded-For`.
- **Data:** everything is in `data/mantis.db`. Back that file up. The host must have a persistent disk.
- **Vercel (trial only):** the build switches to the Vercel adapter by itself. Accounts, orders and admin changes live in a temporary file there and reset often. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the project's environment variables. Real sales on Vercel need a hosted database.
- **Themes:** `src/lib/themes.ts`. **Scent worlds:** `src/lib/scents.ts`.
