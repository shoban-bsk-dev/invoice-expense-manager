# Invoice & Expense Manager — Tech Stack

## About

**Invoice & Expense Manager** is a full-stack small business application that lets users track invoices and expenses. Users can signup/login with JWT authentication, create and manage invoices and expenses, filter expenses by month, view a dashboard with income/expense/profit totals, and export invoices as PDF. Role-based access control restricts staff to their own data while admins can view everything across all users.

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | Node.js + Express | REST API server |
| **Database** | PostgreSQL (Supabase) | Relational data storage |
| **ORM/Driver** | `pg` (node-postgres) | PostgreSQL client |
| **Authentication** | JWT (jsonwebtoken) + bcryptjs | Stateless auth + password hashing |
| **PDF Generation** | pdfkit | Invoice PDF export |
| **Security** | helmet, cors | HTTP security headers + CORS |
| **Environment** | dotenv | Config management |
| **Frontend** | React + Vite | UI framework + build tool |
| **Styling** | Tailwind CSS | Utility-first CSS |
| **Routing** | react-router-dom | Client-side routing |
| **HTTP Client** | axios | API requests with auth interceptor |
| **State** | React Context | Auth + toast state |

## Live Demo

- **Backend (Render):** https://invoice-expense-manager.onrender.com
- **Frontend (Vercel):** https://invoice-expense-manager-olive.vercel.app/
- **GitHub:** https://github.com/shoban-bsk-dev/invoice-expense-manager.git

## Test Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | password123 |
| Staff | staff@example.com | password123 |
