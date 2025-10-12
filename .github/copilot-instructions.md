# Copilot Instructions for Event-Horizon

## Project Overview
- **Monorepo** with `backend` (Node.js/Express, MongoDB) and `frontend` (React + TypeScript + Vite)
- Backend: REST API for event, court, session, signup, and user management
- Frontend: Role-based dashboard and pages for Admin, Staff, Student, TA, Vendor, Professor, Events Office

## Architecture & Patterns
- **Backend**
  - Entry: `backend/src/index.js`
  - API routes: `backend/src/routes/`
  - Controllers: `backend/src/controllers/` (business logic)
  - Models: `backend/src/models/` (Mongoose schemas)
  - Middleware: `backend/src/middleware/` (auth, admin checks)
  - Utilities: `backend/src/utils/` (e.g., mailer)
  - Config: `backend/src/config/db.js` (MongoDB connection)
  - Follows RESTful conventions; controllers are named after resources
  - Auth: JWT-based, see `auth.js` middleware and `authController.js`
- **Frontend**
  - Entry: `frontend/src/main.tsx`
  - Routing: `frontend/src/routes/index.tsx`
  - Pages: `frontend/src/pages/` (by role)
  - Components: `frontend/src/components/` (reusable UI)
  - API calls: `frontend/src/api/`
  - Uses React Router, role-based guards (`AuthGuard`, `RequireAdmin`, etc.)
  - Styling: CSS modules per component/page

## Developer Workflows
- **Backend**
  - Install: `cd backend && npm install`
  - Run: `npm start` (uses `app.js`)
  - Environment: expects `.env` for DB and JWT config
  - Test: No standard test suite detected; add tests in `backend/src/__tests__/` if needed
- **Frontend**
  - Install: `cd frontend && npm install`
  - Run: `npm run dev` (Vite dev server)
  - Build: `npm run build`
  - Lint: `npm run lint` (ESLint, see `eslint.config.js`)

## Conventions & Integration
- **Backend**
  - Controllers handle all request logic; keep routes thin
  - Use Mongoose models for all DB access
  - JWT required for protected routes; admin routes use `isAdmin.js`
- **Frontend**
  - Role-based routing: see `ProtectedRoute`, `RoleBasedRedirect`
  - API layer abstracts fetch logic; do not call backend directly in components
  - Use TypeScript for all new code

## External Dependencies
- Backend: Express, Mongoose, JWT, Nodemailer
- Frontend: React, Vite, React Router, TypeScript, ESLint

## Examples
- Add a new backend resource: create model, controller, route, and update `app.js`
- Add a new frontend page: add to `pages/`, update `routes/index.tsx`, add role guard if needed

Refer to `README.md` in root and `frontend/` for more details.
