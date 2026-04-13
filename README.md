# Sport Gym Equipment & Tools Borrowing System

A full-stack Next.js (App Router) system for gyms, schools, and sports centers to manage equipment borrowing with role-based access, approvals, smart tracking, and overdue alerts.

## Tech Stack

- Frontend: Next.js App Router + React
- Styling: Tailwind CSS (v4)
- Backend: Next.js API Routes
- Database: Supabase PostgreSQL (via Prisma)
- Authentication: JWT (HTTP-only cookie)

## Roles

- Admin / Staff
- Borrower (Student / Gym Member)

## Implemented Features

### Authentication

- Register and login
- JWT cookie session
- Role-aware route and API behavior

### Equipment Management (Admin)

- Add equipment
- Delete equipment
- Track quantity, available quantity, and status
- Equipment image URL support

### Borrowing System

- Borrowers can submit requests with borrow/return dates
- Availability check before request creation
- Approval workflow:
  - `PENDING -> APPROVED -> RETURNED`
  - `PENDING -> REJECTED`

### Smart Tracking

- Dashboard stats:
  - Total equipment
  - Borrowed items
  - Available items
  - Overdue items
- Most borrowed equipment
- Usage history per user
- Auto-overdue flagging for late approved items

### Overdue Alert (Optional Notification Integration)

- Endpoint to generate overdue email payloads for integration with SMTP/SMS providers

### History

- Borrowers can see their own history
- Admin can see all transaction history

## Pages

- `/login`
- `/register`
- `/dashboard`
- `/equipment`
- `/borrow`
- `/history`
- `/admin`

## API Endpoints

- Auth
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `GET /api/auth/me`
- Equipment
  - `GET /api/equipment`
  - `POST /api/equipment` (admin)
  - `PATCH /api/equipment/:id` (admin)
  - `DELETE /api/equipment/:id` (admin)
- Borrowing
  - `GET /api/borrow`
  - `POST /api/borrow`
  - `PATCH /api/borrow/:id/approve` (admin)
  - `PATCH /api/borrow/:id/reject` (admin)
  - `PATCH /api/borrow/:id/return` (admin)
- Analytics / History
  - `GET /api/dashboard`
  - `GET /api/history`
- Notifications (optional provider integration)
  - `POST /api/notifications/overdue` (admin)

## Supabase Setup

1. Create a Supabase project.
2. Copy your Postgres connection string.
3. Create `.env` based on `.env.example`:

```bash
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres"
JWT_SECRET="replace-with-a-long-random-secret"
NEXT_PUBLIC_APP_NAME="Gym Borrowing"
```

4. Install dependencies and push schema:

```bash
npm install
npm run prisma:generate
npm run prisma:push
```

5. Start dev server:

```bash
npm run dev
```

## Supabase SQL Editor

If you want to create the backend tables directly in Supabase, open the SQL Editor in your Supabase project and run [supabase/schema.sql](supabase/schema.sql).

That script creates the current app tables and enums:

- `User`
- `Equipment`
- `BorrowRequest`
- `Role`
- `EquipmentStatus`
- `RequestStatus`

## Notes

- Current image upload is URL-based. To support file uploads, add Supabase Storage and store object URLs in `imageUrl`.
- Notification endpoint currently returns payloads; connect it to your preferred email/SMS service.
- For production, use a strong `JWT_SECRET` and secure Supabase connection settings.
