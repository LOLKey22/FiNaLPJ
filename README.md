# Simple Task Manager — Login page

This repository contains a small Task Manager demo with a simple login page, a user home, and an admin area. It uses a minimal Express backend with Prisma/SQLite for persistence.

Contents

- `login.html` — login form
- `home.html` — simplified user home (assignments table)
- `admin.html` — admin UI with assignment management
- `styles.css` — shared styling
- `server.js` — Express server and API endpoints
- `prisma/` — Prisma schema, migrations and `dev.db` SQLite DB

Quick start

1. Install dependencies

```bash
npm install
```

2. Start the server

```bash
npm start
```

3. Open the app in your browser:

http://localhost:3000/login.html

Demo credentials

- Admin: `admin@example.com` / `adminpass`
- User: `user@example.com` / `userpass`

Notes

- The project includes a local SQLite DB (in `prisma/dev.db`) and Prisma client files.
- For development it's fine to run as-is, but don't commit `node_modules` or `prisma/dev.db` to a public repo — consider adding them to `.gitignore` before publishing.
- If you need me to push this repository to the remote GitHub URL you provided, I can continue resolving any remaining merge conflicts and complete the push (authentication may be required).

Enjoy!
