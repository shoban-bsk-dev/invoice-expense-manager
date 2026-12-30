# Invoice & Expense Manager

A full-stack small business invoicing and expense tracking app. Users can signup/login, create invoices and expenses, filter by month, view a dashboard with income/expense/profit, and export invoices as PDF.

## Tech Stack

- **Backend:** Node.js + Express, PostgreSQL (Supabase), JWT authentication, bcrypt password hashing, pdfkit for PDF export
- **Frontend:** React + Vite + Tailwind CSS, React Router, Axios
- **Database:** PostgreSQL hosted on Supabase

## How to Run Locally

### Prerequisites
- Node.js 18+
- PostgreSQL database (e.g., Supabase free tier)

### Backend
```powershell
cd invoice-expense-manager/server
cp .env.example .env
# Edit .env: set DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN
npm install
node dbapply.js        # apply schema + seed
npm start              # server on http://localhost:5000
```

### Frontend
```powershell
cd invoice-expense-manager/client
npm install
npm run dev            # app on http://localhost:5173
```

The frontend proxies `/api` to `http://localhost:5000` via `vite.config.js`.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/api/auth/signup` | Register user |
| POST | `/api/auth/login` | Login, returns JWT |
| POST | `/api/invoices` | Create invoice (auth) |
| GET | `/api/invoices` | List invoices (auth) |
| GET | `/api/invoices/:id` | Get single invoice (auth) |
| PUT | `/api/invoices/:id` | Update invoice (owner/admin) |
| DELETE | `/api/invoices/:id` | Delete invoice (owner/admin) |
| GET | `/api/invoices/:id/pdf` | Export invoice PDF (auth) |
| POST | `/api/expenses` | Create expense (auth) |
| GET | `/api/expenses` | List expenses + `?month=YYYY-MM` filter (auth) |
| GET | `/api/expenses/:id` | Get single expense (auth) |
| PUT | `/api/expenses/:id` | Update expense (owner) |
| DELETE | `/api/expenses/:id` | Delete expense (owner) |
| GET | `/api/dashboard/summary` | Income/expense/profit for month (auth) |

## Roles

- **Admin:** Can view all invoices/expenses across all users.
- **Staff:** Can only view/create/edit/delete their own invoices and expenses.

## What Was Hard and How I Solved It

**1. pg parameter binding in dynamic UPDATE queries.** Building a dynamic `UPDATE ... SET col1 = $1, col2 = $2` caused "could not determine data type of parameter" errors because `$N` indexing didn't align with the values array. Fixed by resetting `paramIndex = 1` so placeholders match the values array positionally.

**2. Duplicate seed rows.** Running `dbapply.js` twice inserted duplicate seed data (seed uses `ON CONFLICT DO NOTHING` only on `email`, not on invoice/expense id). Removed the duplicate rows manually and confirmed counts.

**3. Admin vs staff data visibility.** The dashboard and list routes needed role-aware queries: admins see all users' data, staff see only their own. Solved by conditionally appending `AND user_id = $N` based on `req.user.role`.

## Live Demo

Backend (Render): TBD — deploy `server/` on Render with `DATABASE_URL`, `JWT_SECRET`, `PORT` env vars.  
Frontend (Vercel): TBD — deploy `client/` on Vercel with `VITE_API_URL` pointing to the Render backend.

## License

MIT
