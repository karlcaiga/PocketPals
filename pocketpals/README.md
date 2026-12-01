# PocketPals - Smart Budget Buddy 💰

PocketPals is a full-stack personal budgeting web application designed to help users track expenses, manage multiple budgets, and save toward financial goals. It features a clean, responsive UI built with Tailwind CSS and is powered by a Node.js/Express backend connected to a MySQL database.

## 🚀 Features
- **Secure Authentication**: User registration and login using JSON Web Tokens (JWT) and password hashing (`bcrypt`).
- **Dashboard**: Real-time statistics, interactive donut charts, and a daily spending trend line chart.
- **Budget Management**: Create new budgets that archive previous expenses and start fresh cycles.
- **Expense Tracking**: Log expenses with categories, descriptions, and dates.
- **Goal Setting & Saving**: Create financial goals and securely transfer funds from your active budget to your goals.
- **History Log & Trash**: View a comprehensive history of all expenses. Soft-deleted items move to a "Recently Deleted" bin where they can be restored, and are permanently purged 30 days after deletion.
- **Smart Insights**: Dynamic tips and stats based on actual user spending habits.

## 💻 Tech Stack
**Frontend:**
- HTML5 & Vanilla JavaScript
- Tailwind CSS (compiled via CLI)
- Custom SVG Icons

**Backend:**
- Node.js & Express.js
- MySQL (via `mysql2`)
- JSON Web Tokens (JWT) for auth
- Bcrypt.js for password hashing

## 📁 Project Structure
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

## ⚙️ Getting Started

**Prerequisites:** Node.js 18+ and a running MySQL 8+ server.

### 1. Create the database

```bash
mysql -u root -p < server/schema.sql
```

This creates the `pocketpals` database and the `users`, `budgets`, `expenses`, `goals`, and `goal_contributions` tables (see `server/schema.sql`). If you use an existing database, create the `goal_contributions` table from that file before running this version, then create a MySQL user for the database instead of editing the script.

### 2. Configure the backend

```bash
cd server
cp .env.example .env
```

Open `server/.env` and fill in your MySQL credentials and a long random `JWT_SECRET`. Required keys:

| Key | Purpose |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `JWT_SECRET` | Signing key for auth tokens — must be long and private |
| `PORT` | API port (defaults to `3000`) |
| `CORS_ORIGINS` | Optional comma-separated frontend origins; defaults to localhost/127.0.0.1 on any port |

`.env` is git-ignored; never commit it.

### 3. Run the API

```bash
cd server
npm install
npm start        # or: npm run dev  (auto-restarts on file changes)
```

The API listens on `http://localhost:3000`. Confirm it can reach MySQL:

```bash
curl http://localhost:3000/api/health
```

### 4. Build and serve the frontend

```bash
# from the pocketpals/ folder
npm install
npm run build:css
```

Serve the folder over HTTP (don't open the HTML via `file://`), e.g. with VS Code Live Server or:

```bash
npx serve .
```

Then open the served URL and register an account.

> The frontend hardcodes the API base URL as `http://127.0.0.1:3000/api` in `js/store.js` and `js/auth.js`. If you change `PORT` or host the API elsewhere, update both files.

## 🔌 API Reference

All `/api/data/*` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Create an account (`fullName`, `email`, `username`, `password`) |
| `POST` | `/api/auth/login` | Log in with `username` (or email) + `password`; returns a 7-day JWT |
| `POST` | `/api/auth/reset-password` | Set a new password from `username` + `newPassword` (demo flow; see the security note below) |
| `GET` | `/api/health` | Database connectivity check |
| `GET` | `/api/data` | All budgets, expenses, goals, trash, and the current user |
| `POST` | `/api/data/expenses` | Add an expense |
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

## 📝 Notes & Limitations

- **Trash retention** is enforced lazily: expired items are purged on the next `GET /api/data` for that user, not by a background scheduler.
- **Token revocation:** every authenticated request confirms the user still exists, so tokens for deleted accounts are rejected immediately. Tokens are not otherwise revocable before their 7-day expiry (there is no token blacklist).
- **CORS** uses an allowlist: set `CORS_ORIGINS` to your frontend origin(s) in production. When unset, only `localhost`/`127.0.0.1` origins (any port) are permitted.
- Amounts use `DECIMAL(12,2)`; the API rejects zero, negative, and non-numeric amounts.
- **Password reset is a demo flow:** `POST /api/auth/reset-password` currently accepts a username and a new password without a reset token or email verification. Replace it with an expiring, single-use token flow before deploying to production.
- **Repository history:** an older `pocketpals-nobackend.zip` archive may still exist in past commits. It is ignored by `.gitignore`, is not part of the current source, and was never used at runtime.

## ✨ Page Features
- Dashboard: Dynamic donut and line charts, fixed-height side-by-side Goals and Recent Expenses cards (with internal scrolling), and inline Edit/Delete options for Goals.
- Add: Tabbed interface (Expense, Goal, Save to Goal) with an auto-default to the Expense tab.
- Log: Sticky date headers inside a single scrollable container. Search by description, filter by category, and export data to CSV or JSON.
- Insights: Dynamically calculates Average Daily Spend, Highest Spending Day, Top Category, and Budget Runway based on current cycle data.
- Profile: Update display name/email, and delete your account along with all server-side data.

# ⚠️ AI ASSISTANT SECURITY INSTRUCTIONS ⚠️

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