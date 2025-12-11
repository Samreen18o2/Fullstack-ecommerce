# MERN Ecommerce Monorepo

Combined backend (Express + MongoDB), admin panel (Next.js), and customer frontend (Next.js) in one repo.

## Structure
- `backend/` – Express API with Mongoose models, auth, payments, sockets.
- `admin/` – Admin dashboard (Next.js) consuming the backend API.
- `customer/frontend/` – Customer-facing Next.js app.

## Prerequisites
- Node.js 18+
- npm
- Running MongoDB (local or Atlas)

## Quick Start
```bash
# Backend
cd backend
npm install
npm run dev

# Admin (in another terminal)
cd admin
npm install
npm run dev

# Customer frontend (in another terminal)
cd customer/frontend
npm install
npm run dev
```

## Environment Variables
Create `.env` files (not committed) as needed.

### Backend (`backend/.env`)
- `MONGODB_URI` (required)
- `JWT_SECRET` (required)
- `PORT=5000` (optional)
- `STRIPE_SECRET_KEY` (for payments)
- `FRONTEND_URL` (CORS/socket allowlist)
- `ADMIN_URL` (CORS/socket allowlist)

### Admin (`admin/.env.local`)
- `NEXT_PUBLIC_API_URL=http://localhost:5000/api`

### Customer Frontend (`customer/frontend/.env.local`)
- `NEXT_PUBLIC_API_URL=http://localhost:5000/api`

## Scripts (per package)
- Backend: `npm run dev` (watch), `npm run build`, `npm start`, `npm run create-admin`, `npm run create-demo-user`
- Admin: `npm run dev`, `npm run build`, `npm start`, `npm run lint`
- Customer: `npm run dev`, `npm run build`, `npm start`, `npm run lint`

## Notes
- Secrets and connection strings must stay in env files; none are committed.
- `public/uploads/.gitkeep` is kept to preserve the uploads folder; actual uploads are ignored.
- `render.yaml` in `backend/` documents deployment env vars for Render.

