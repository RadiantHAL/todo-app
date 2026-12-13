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

## Features & Architecture

### 1. Stack & Database (Drizzle ORM + SQLite / libSQL)
- Configured Drizzle ORM with `@libsql/client` (`DATABASE_URL=file:./local.db` in `drizzle.config.ts`).
- Built a 3-table relational schema in `lib/db/schema.ts`:
  - `users`: `id`, `username`, `email`, `password` (nullable for Google OAuth), `image`.
  - `todos` (Boxes/Collections): `id`, `user_id`, `name` (e.g., Office, Home), `created_at`.
  - `todo` (Individual Tasks): `id`, `user_id`, `todo_id` (FK to `todos.id`), `title`, `description`, `completed`, `priority`, `status`, `due_date`, `tags`, `created_at`.
- Defined Drizzle `relations()` (`todosRelations`, `todoRelations`) for nested queries.

### 2. Authentication (Auth.js v5 / `next-auth@beta`)
- Split Edge-safe config (`lib/auth/auth.config.ts`) from full Node config (`lib/auth/auth.ts` / `auth.ts`) so `proxy.ts` doesn't pull `libsql` into the Edge runtime.
- Added Credentials login (accepts either username or email as `identifier`, hashed with `bcryptjs`) and Google OAuth (auto-creates user with unique username on first sign-in).
- Kept `app/api/auth/register/route.ts` for user sign-up using shared Zod validation.
- Added `proxy.ts` to protect `/dashboard`, `/profile`, `/settings` and redirect authenticated users away from `/login` and `/register`.
- Added `app/page.tsx` to redirect `/` to `/dashboard` (if signed in) or `/login`.

### 3. Forms, Validation & State
- **Shared Zod Schemas:**
  - `lib/validations/auth.ts` (`registerSchema`, `loginSchema`).
  - `lib/validations/todo.ts` (`createTodoSchema`, `bulkCreateTodoSchema`, `updateTodoSchema`, `boxItemSchema`, `todoItemSchema`).
- **React Hook Form + Zod:** Wired into `app/(auth)/login/page.tsx`, `app/(auth)/register/page.tsx`, and `components/CreateTodoForm.tsx`.
- **Redux Toolkit:** Configured per-request `store()` factory (`lib/store/store.ts`), typed hooks (`lib/store/hook.ts`), `authSlice.ts`, and `StoreProvider.tsx` (using `useState` initializer for React 19 lint compliance), hydrated from `auth()` in `app/layout.tsx`.

### 4. Block-Textual UI & Theme Customization
- **Auth Pages (`app/(auth)/layout.tsx`, `login`, `register`):** Locked to the ink palette on a notebook graph-grid background, with Google sign-in button below the form.
- **Dashboard Shell (`components/DashboardThemeShell.tsx` + `components/ColorWheelPicker.tsx`):**
  - Top bar with a Profile Dropdown Menu (defaulting to the first letter of the user's name, or Google avatar).
  - Interactive Color Wheel + Brightness Slider inside the dropdown (saved in browser `localStorage`, with a reset ink button) and Sign out.

### 5. Todo Boxes & CRUD Features
- **Lists API:** `POST /api/lists` (`app/api/lists/route.ts`) and `PATCH` / `DELETE /api/lists/[id]` (`app/api/lists/[id]/route.ts`).
- **Todos API:** `GET` / `POST /api/todos` (`app/api/todos/route.ts`, supports single Todo and bulk Todos) and `PATCH` / `DELETE /api/todos/[id]` (`app/api/todos/[id]/route.ts`).
- **TodoBoard (`components/TodoBoard.tsx` + `components/CreateTodoForm.tsx`):**
  - **Boxes:** Create and delete boxes (e.g., Office, Home).
  - **Add Todo / Todos:** Add one task with optional details (`description`, `priority`, `dueDate`, `tags`) or multiple tasks at once (one per line).
  - **Toggle Todo:** Marks tasks completed / pending.
  - **Update Todo:** Inline edit mode for `title`, `description`, and `priority`.
  - **Delete Todo:** Removes individual tasks.
  - **Filter Todos:** Filter bar for All, Pending, and Completed, with an empty state when no boxes/todos exist.

### 6. Testing (Vitest + React Testing Library)
- Configured `vitest.config.ts` and `tests/setup.ts`.
- Added backend tests (`tests/backend/validations.test.ts`, `tests/backend/register.route.test.ts`) and frontend tests (`tests/frontend/login.page.test.tsx`, `tests/frontend/register.page.test.tsx`).

---

## Project Structure

```text
├── app/
│   ├── (auth)/          # Login & Register pages (block-textual layout)
│   ├── dashboard/       # Protected dashboard workspace & theme shell
│   ├── api/
│   │   ├── auth/        # Auth.js [...nextauth] & /register endpoints
│   │   ├── lists/       # Lists CRUD (/api/lists, /api/lists/[id])
│   │   └── todos/       # Todos CRUD & bulk create (/api/todos, /api/todos/[id])
│   ├── layout.tsx       # Root layout with Redux StoreProvider
│   └── page.tsx         # Root redirect (/dashboard or /login)
├── components/
│   ├── ColorWheelPicker.tsx
│   ├── CreateTodoForm.tsx
│   ├── DashboardThemeShell.tsx
│   └── TodoBoard.tsx
├── lib/
│   ├── auth/            # Edge-safe auth.config.ts & full auth.ts
│   ├── db/              # Drizzle client, SQLite schema & relations
│   ├── store/           # Redux Toolkit store, hooks, and slices
│   ├── validations/     # Shared Zod schemas (auth & todo)
│   └── theme.ts         # Theme persistence & color helpers
├── tests/
│   ├── backend/         # Zod & API route unit tests
│   └── frontend/        # React component tests
├── auth.ts              # Root Auth.js export
└── proxy.ts             # Route protection middleware
```