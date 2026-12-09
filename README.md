# Todo App

A full-stack Next.js application with authentication (Credentials + Google OAuth), Drizzle ORM with SQLite, Redux Toolkit state management, and a block-textual UI.

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Database:** SQLite (`@libsql/client`) + Drizzle ORM
- **Auth:** Auth.js v5 (`next-auth@beta`) — Credentials & Google OAuth
- **Forms & Validation:** React Hook Form + Zod
- **State Management:** Redux Toolkit
- **Styling:** Tailwind CSS
- **Testing:** Vitest + React Testing Library
- **Runtime / Package Manager:** Bun

---

## Getting Started

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="file:local.db"
AUTH_SECRET="your-auth-secret" # Generate with: bunx auth secret
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"
```

> For Google OAuth, add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI in Google Cloud Console.

### 3. Push the database schema

```bash
bunx drizzle-kit push
```

### 4. Run the development server

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts

| Command | Description |
| :--- | :--- |
| `bun dev` | Start development server |
| `bun run build` | Build for production |
| `bun run start` | Start production server |
| `bun run test` | Run Vitest in watch mode |
| `bun run test:run` | Run all tests once |
| `bunx drizzle-kit push` | Push Drizzle schema changes to SQLite |
| `bunx drizzle-kit studio` | Open Drizzle Studio to inspect the database |

---

## Project Structure

```text
├── app/
│   ├── (auth)/          # Login & Register pages (block-textual layout)
│   ├── (dashboard)/     # Protected workspace routes
│   ├── api/auth/        # Auth.js [...nextauth] & /register endpoints
│   └── layout.tsx       # Root layout with Redux StoreProvider
├── lib/
│   ├── db/              # Drizzle client & SQLite schema
│   ├── store/           # Redux Toolkit store, hooks, and slices
│   └── validations/     # Shared Zod schemas (client & server)
├── tests/
│   ├── backend/         # Zod & API route unit tests
│   └── frontend/        # React component tests
├── auth.config.ts       # Edge-safe Auth.js config
├── auth.ts              # Full Auth.js config (Credentials + Google + DB)
└── proxy.ts             # Route protection middleware
```