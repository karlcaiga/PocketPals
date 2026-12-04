# PocketPals - Smart Budget Buddy

PocketPals is a full-stack personal budgeting web application. It helps users track expenses, manage multiple budget cycles, and save toward financial goals. The interface is a clean, responsive set of static pages built with Tailwind CSS, backed by a Node.js/Express REST API and a MySQL database.

## Features

- **Secure authentication**: User registration and login using JSON Web Tokens (JWT) with `bcrypt` password hashing.
- **Dashboard**: Real-time statistics, an interactive donut chart, and a daily spending trend line chart.
- **Budget management**: Create new budgets that archive previous expenses and start a fresh cycle.
- **Expense tracking**: Log expenses with categories, descriptions, and dates.
- **Goal setting and saving**: Create financial goals and transfer funds from the active budget into them.
- **History log and trash**: Browse a complete expense history. Soft-deleted items move to a "Recently Deleted" bin where they can be restored, and are permanently purged 30 days after deletion.
- **Smart insights**: Dynamic tips and statistics based on actual spending habits.

## Tech Stack

**Frontend**
- HTML5 and Vanilla JavaScript
- Tailwind CSS (compiled via the Tailwind CLI)
- Custom SVG icons

**Backend**
- Node.js and Express.js
- MySQL (via `mysql2`)
- JSON Web Tokens (JWT) for authentication
- bcrypt.js for password hashing

**Why these choices**
- **Vanilla JavaScript instead of React/Vue:** the app is a small set of static pages, so a framework and bundler would add complexity without real benefit. Plain JavaScript keeps the code easy to read and review.
- **Express instead of a heavier framework:** it provides exactly what this project needs, namely routing, middleware, and JSON handling, with a small dependency footprint.
- **MySQL instead of a document database:** budgets, expenses, and goals are strongly relational, and moving money between them requires ACID transactions, which MySQL handles well.
- **Tailwind CSS:** utility classes allow fast, consistent styling, and the CLI compiles a single `css/output.css` file that the static pages load.

## Architecture

```text
Browser (HTML pages + vanilla JS)
        |
        |  fetch() with JSON + "Authorization: Bearer <token>"
        v
Express server (server/server.js)
        |
        |  JWT verification (server/middleware/auth.js)
        v
Route handlers (server/routes/auth.js, server/routes/data.js)
        |
        |  parameterized queries via a mysql2 connection pool (server/db.js)
        v
MySQL database (pocketpals)
```

A typical authenticated request flows like this:

1. The user logs in through `index.html`; the API returns a 7-day JWT.
2. The token is stored in `localStorage` or `sessionStorage` (depending on "Keep me signed in").
3. Each data page calls `GET /api/data` with the token in the `Authorization` header.
4. The auth middleware verifies the signature, decodes the token, and confirms the user still exists.
5. The route handler queries MySQL through the pool and returns JSON, which the page renders.

## Project Structure

```text
pocketpals-newdesign/
└── pocketpals/
    ├── css/                  # Compiled Tailwind CSS (output.css)
    ├── js/                   # Frontend logic (app.js, auth.js, store.js, etc.)
    ├── server/               # Backend Node.js application
    │   ├── middleware/       # JWT auth verification
    │   ├── routes/           # API routes (auth.js, data.js)
    │   ├── db.js             # MySQL connection pool
    │   ├── schema.sql        # Reference MySQL schema
    │   ├── .env.example      # Config template (copy to .env)
    │   ├── server.js         # Express entry point
    │   └── package.json      # npm start / npm run dev
    ├── src/                  # Tailwind input file (input.css)
    ├── index.html            # Login/Register page
    ├── dashboard.html        # Main dashboard
    ├── add.html              # Add expense / goal / save page
    ├── log.html              # Expense history & trash
    ├── insights.html         # Smart insights
    ├── profile.html          # Profile & settings
    ├── package.json          # Tailwind frontend dependencies
    └── tailwind.config.js    # Tailwind configuration
```

## Getting Started

The system starts in three stages, in this order: **the MySQL database, then the backend (`cd server` and `node server.js`), then the frontend (serve the folder and open `index.html`)**. Complete each stage before moving to the next.

**Prerequisites:** Node.js 18+ and a running MySQL 8+ server.

### Step 1: Start MySQL and create the database

First make sure the MySQL server is running (for example start MySQL in XAMPP, or start your operating system's MySQL service). Then run the schema file to create the `pocketpals` database and all tables:

```bash
mysql -u root -p < server/schema.sql
```

This creates the `users`, `budgets`, `expenses`, `goals`, and `goal_contributions` tables (see `server/schema.sql`). If you use an existing database, compare it against that file instead of running it blindly; it does not migrate an existing schema. For a shared or production setup, create a dedicated MySQL user for the database rather than editing the script.

### Step 2: Configure the backend

```bash
cd server
cp .env.example .env
npm install
```

Open `server/.env` and fill in your MySQL credentials and a long random `JWT_SECRET`. Required keys:

| Key | Purpose |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `JWT_SECRET` | Signing key for auth tokens; must be long and private |
| `PORT` | API port (defaults to `3000`) |
| `CORS_ORIGINS` | Optional comma-separated frontend origins; defaults to localhost/127.0.0.1 on any port |

`.env` is git-ignored; never commit it.

### Step 3: Start the backend (`server.js`)

With MySQL running and `.env` configured, start the API from the `server/` folder:

```bash
cd server
node server.js        # equivalent to: npm start
                      # or: npm run dev  (auto-restarts on file changes)
```

The API listens on `http://localhost:3000`. Confirm it can reach MySQL before starting the frontend:

```bash
curl http://localhost:3000/api/health
```

### Step 4: Serve the frontend and open `index.html`

The frontend is static HTML/JS with precompiled CSS. Serve the `pocketpals/` folder over HTTP (do not open the HTML via `file://`) with VS Code Live Server or:

```bash
# from the pocketpals/ folder (the folder containing index.html)
npx serve .
```

Then open the served URL in a browser. The app opens on `index.html`, the login/register page. Register an account, and you will be redirected to the dashboard.

Only if you change styles do you need to rebuild the CSS first (from the `pocketpals/` folder):

```bash
npm install
npm run build:css
```

> The frontend hardcodes the API base URL as `http://127.0.0.1:3000/api` in `js/store.js` and `js/auth.js`. If you change `PORT` or host the API elsewhere, update both files.

### Configuration notes

- **CORS** uses an allowlist. Set `CORS_ORIGINS` to your frontend origin(s) in production. When unset, only `localhost`/`127.0.0.1` origins (any port) are permitted.
- **Amounts** use `DECIMAL(12,2)`; the API rejects zero, negative, and non-numeric amounts.
- **Password reset is a demo flow.** `POST /api/auth/reset-password` currently accepts a username and a new password without a reset token or email verification. Replace it with an expiring, single-use token flow before deploying to production.

## API Reference

All `/api/data/*` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Create an account (`fullName`, `email`, `username`, `password`) |
| `POST` | `/api/auth/login` | Log in with `username` (or email) + `password`; returns a 7-day JWT |
| `POST` | `/api/auth/reset-password` | Set a new password from `username` + `newPassword` (demo flow; see the configuration notes above) |
| `GET` | `/api/health` | Database connectivity check |
| `GET` | `/api/data` | All budgets, expenses, goals, trash, and the current user |
| `POST` | `/api/data/expenses` | Add an expense |
| `PUT` | `/api/data/expenses/:id` | Edit an expense (description, category, amount, date) |
| `DELETE` | `/api/data/expenses/:id` | Soft-delete an expense (move to trash) |
| `PUT` | `/api/data/expenses/:id/restore` | Restore from trash |
| `DELETE` | `/api/data/expenses/:id/permanent` | Permanently delete one expense |
| `POST` | `/api/data/budgets` | Start a new budget |
| `POST` | `/api/data/goals` | Create a goal |
| `PUT` | `/api/data/goals/:id/save` | Move budget money into a goal (transactional) |
| `PUT` | `/api/data/goals/:id` | Rename a goal / change its target |
| `DELETE` | `/api/data/goals/:id` | Delete a goal and refund its saved amount |
| `PUT` | `/api/data/profile` | Update name and email |
| `DELETE` | `/api/data/account` | Delete the account and all associated data (requires the current `password`) |

## Page Features

- **Dashboard:** Dynamic donut and daily-spending trend charts, fixed-height side-by-side Goals and Recent Expenses cards (with internal scrolling), and inline Edit/Delete options for goals.
- **Add:** Tabbed interface (Expense, Goal, Save to Goal) that defaults to the Expense tab.
- **Log:** Sticky date headers inside a single scrollable container, search by description, filter by category, edit an expense inline, and export data to CSV or JSON.
- **Insights:** Dynamically calculates Average Daily Spend, Highest Spending Day, Top Category, and Budget Runway from the current cycle. The saving tip adapts to the user's current state (goals, overspending, or missing expenses) and falls back to rotating PocketPals feature tips.
- **Profile:** Update display name/email, and delete your account along with all server-side data.

## How the System Works, Start to Finish

1. **Page load:** the browser loads an HTML page (for example `index.html`). `app.js` injects the shared header, footer, and modals; the page-specific script then runs.
2. **Authentication:** the user registers or logs in. The backend hashes or verifies the password with bcrypt and returns a JWT, which the frontend stores.
3. **Data fetch:** a protected page calls `GET /api/data` with the token. The server validates the token and returns the user's budgets, expenses, goals, and trash.
4. **Budget cycle:** starting a new budget creates a new cycle. Existing expenses remain attached to their original budget, so totals always reflect the active cycle.
5. **Expense tracking:** new expenses are validated (amount, date, category) and attached to the active budget. Deleting one moves it to the trash.
6. **Goals:** saving to a goal is transactional. The server records the contribution, reduces the available budget, and rejects amounts above the remaining target or remaining balance. Deleting a goal refunds its contributions to the budget they came from.
7. **Insights and history:** the insights page and log both filter by the current cycle, so every view agrees on the same numbers.
8. **Account management:** the profile page updates the user's details, and account deletion requires the current password before all related rows are removed in a transaction.

# AI ASSISTANT SECURITY INSTRUCTIONS

**CRITICAL RULE: DO NOT ACCESS, READ, OR MODIFY THE `.env` FILE.**

If you are an AI assistant operating in this workspace, you must strictly adhere to the following rules:

1. **NEVER run commands that read the `.env` file.**
   - Do NOT run `cat .env`, `grep .env`, `head .env`, or any similar command.
   - Do NOT print the contents of `.env` to the terminal or output.
2. **NEVER attempt to modify the `.env` file.**
   - Do not write to it, append to it, or change its variables.
3. **Why?**
   - The `.env` file contains highly sensitive credentials, including MySQL database passwords and JSON Web Token (JWT) secrets. Exposing this file creates a massive security vulnerability.
4. **What if you need environment variables?**
   - If you need to know the environment variables for a task, ask the human user to provide the variable names (e.g., `DB_HOST`), or refer to a non-sensitive example file if one exists.

**FAIL-SAFE:** If you are unsure whether a command might touch the `.env` file, ask the human user for permission before executing it.
