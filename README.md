# Todo App

A full-stack Next.js application with authentication (Credentials + Google OAuth + Redis/Gmail SMTP Email OTP password reset), Drizzle ORM with SQLite/Turso, Redux Toolkit state management, and a customizable block-textual notebook UI.

**Live Demo:** [https://todo-app-6lhy.onrender.com](https://todo-app-6lhy.onrender.com)

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Database:** SQLite / Turso (`@libsql/client`) + Drizzle ORM
- **Auth:** Auth.js v5 (`next-auth@beta`) — Credentials, Google OAuth, and auto-logout on expired sessions
- **Password Recovery:** 6-digit Email OTP backed by **Redis** (`ioredis` + Docker) & **Gmail SMTP** (`nodemailer`)
- **Forms & Validation:** React Hook Form + Zod
- **State Management:** Redux Toolkit
- **Styling & Icons:** Tailwind CSS + `react-icons`
- **Testing:** Vitest + React Testing Library
- **Runtime / Package Manager:** Bun

---

## Getting Started

### 1. Install dependencies

```bash
bun install
```

### 2. Start Redis (for OTP password reset)

```bash
docker compose up -d
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="file:./local.db"
# DATABASE_AUTH_TOKEN="your-turso-token" # Required only for hosted Turso
AUTH_SECRET="your-auth-secret" # Generate with: bunx auth secret
AUTH_GOOGLE_ID="your-google-client-id"
AUTH_GOOGLE_SECRET="your-google-client-secret"
REDIS_URL="redis://127.0.0.1:6379"
GMAIL_USER="your-gmail@gmail.com"
GMAIL_APP_PASSWORD="your-16-char-app-password"
```

> For Google OAuth, add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI in Google Cloud Console.

### 4. Push the database schema

```bash
bunx drizzle-kit push
```

### 5. Run the development server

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
| `bun run lint` | Run ESLint |
| `bun run test` | Run Vitest in watch mode |
| `bun run test:run` | Run all tests once |
| `bunx drizzle-kit push` | Push Drizzle schema changes to SQLite / Turso |
| `bunx drizzle-kit studio` | Open Drizzle Studio to inspect the database |

---

## Features & Architecture

### 1. Stack & Database (Drizzle ORM + SQLite / Turso)
- Configured Drizzle ORM with `@libsql/client` (`drizzle.config.ts` supports both local `file:./local.db` and hosted Turso via `DATABASE_AUTH_TOKEN`).
- Relational schema in `lib/db/schema.ts`:
  - `users`: `id`, `username`, `email`, `password` (nullable for Google OAuth), `image`.
  - `todos` (Lists/Collections): `id`, `user_id`, `name` (e.g., Office, Home), `created_at`.
  - `todo` (Individual Tasks): `id`, `user_id`, `todo_id` (FK to `todos.id`), `title`, `description`, `completed`, `priority`, `status`, `due_date`, `tags`, `created_at`.
  - `password_reset_tokens`: `id`, `user_id`, `token_hash`, `expires_at`, `created_at`.
- Defined Drizzle `relations()` (`todosRelations`, `todoRelations`) for nested queries.

### 2. Authentication & Password Recovery (Auth.js v5 + Redis + Gmail SMTP)
- Split Edge-safe config (`lib/auth/auth.config.ts`, with `trustHost: true`) from full Node config (`lib/auth/auth.ts` / `auth.ts`) so `proxy.ts` doesn't pull `libsql` into the Edge runtime.
- Credentials login (username or email, hashed with `bcryptjs`), Google OAuth (auto-creates user with unique username), and registration with **Verify Password** confirmation.
- **2-Step Forgot Password Flow:**
  1. `/forgot-password` sends a 6-digit OTP via **Gmail SMTP** (using a themed block-textual email template in `lib/mail.ts`) and stores the SHA-256 hashed OTP in **Redis** (`10m` TTL, `60s` cooldown, max `5` attempts) before verifying via `POST /api/auth/verify-otp`.
  2. `/reset-password` lets users set and confirm a new password (`POST /api/auth/reset-password`).
- **Auto-logout on Expired Sessions:** `lib/apiFetch.ts` and `lib/auth/getCurrentUser.ts` automatically sign out on `401` or stale session tokens.
- `proxy.ts` protects `/dashboard`, `/profile`, and `/settings`, and redirects authenticated users away from `/login` and `/register`.

### 3. Forms, Validation & State
- **Shared Zod Schemas:**
  - `lib/validations/auth.ts` (`loginSchema`, `registerSchema`, `registerFormSchema`, `forgotPasswordSchema`, `verifyOtpSchema`, `resetPasswordSchema`).
  - `lib/validations/todo.ts` (`createTodoSchema`, `bulkCreateTodoSchema`, `updateTodoSchema`, `boxItemSchema`, `todoItemSchema`).
- **React Hook Form + Zod:** Wired into `/login`, `/register`, `/forgot-password`, `/reset-password`, and `components/CreateTodoForm.tsx`.
- **Redux Toolkit:** Per-request `store()` factory (`lib/store/store.ts`), typed hooks (`lib/store/hook.ts`), `authSlice.ts`, and `StoreProvider.tsx`, hydrated from `auth()` in `app/layout.tsx`.

### 4. Block-Textual UI, Theme Customization, Profile & Settings
- **Browser-Persisted Theme Across All Routes (`lib/theme.ts` + `components/ThemePrehydrateScript.tsx`):**
  - Both Auth pages (`AuthThemeShell.tsx`) and Workspace pages (`DashboardThemeShell.tsx`) share the browser-saved color wheel + Light/Dark notebook mode with zero flash on reload.
- **`/profile` (`components/ProfileForm.tsx`):** Avatar preview + custom Avatar URL, connected account badge (`Google OAuth` vs `Email & Password`), workspace stats (`Lists`, `Total Tasks`, `Completed`, `Completion %`, `In Progress`, `Overdue`), top `#tags`, and username updates.
- **`/settings` (`components/SettingsPanel.tsx`):** Interactive Color Wheel + Brightness + Light/Dark toggle, Todo Defaults (`priority`, `filter`, `sort`), **Export JSON / CSV**, **Import JSON**, **Clear All Completed**, **Expand All Lists**, password change, Sign out, and Delete Account.

### 5. Todo Lists & CRUD Features
- **Lists API:** `POST /api/lists` (`app/api/lists/route.ts`) and `PATCH` / `DELETE /api/lists/[id]` (`app/api/lists/[id]/route.ts`).
- **Todos API:** `GET` / `POST /api/todos` (`app/api/todos/route.ts`, single & bulk create) and `PATCH` / `DELETE /api/todos/[id]` (`app/api/todos/[id]/route.ts`).
- **TodoBoard (`components/TodoBoard.tsx` + `components/CreateTodoForm.tsx`):**
  - Inline `+ List` creation, rename, delete confirmation, collapsible lists, completion progress bar, and `clear done`.
  - Single or bulk todo creation, toggle complete, full inline edit (including moving between lists), drag-and-drop between lists, 5-second **Undo** toast on delete, search (`/`), `#tag` filter, `All / Pending / Today / Overdue / Completed` filters, sorting, and keyboard shortcuts (`n`, `/`, `?`, `esc`).

### 6. Deployment & Testing
- **Render Blueprint (`render.yaml`):** Configures the Next.js Web Service (`bun install --frozen-lockfile && bun run build`) + managed Redis (`todo-redis`).
- **Testing (Vitest + React Testing Library):** Configured `vitest.config.mts` and `tests/setup.ts`, with backend tests (`tests/backend/`) and frontend tests (`tests/frontend/`).

---

## Project Structure

```text
├── app/
│   ├── (auth)/          # Login, Register, Forgot Password & Reset Password
│   ├── dashboard/       # Protected dashboard workspace, loading & error UI
│   ├── profile/         # User profile & workspace stats
│   ├── settings/        # Theme wheel, todo defaults, export/import & security
│   ├── api/
│   │   ├── auth/        # Auth.js [...nextauth], register, forgot-password, verify-otp, reset-password
│   │   ├── lists/       # Lists CRUD (/api/lists, /api/lists/[id])
│   │   ├── todos/       # Todos CRUD & bulk create (/api/todos, /api/todos/[id])
│   │   └── user/        # Profile & password update endpoints
│   ├── layout.tsx       # Root layout with Redux StoreProvider
│   └── page.tsx         # Root redirect (/dashboard or /login)
├── components/          # UI shells, TodoBoard, CreateTodoForm, ProfileForm, SettingsPanel
├── lib/
│   ├── auth/            # Auth.js config & getCurrentUser / getAuthenticatedUserId
│   ├── db/              # Drizzle client, SQLite/Turso schema & relations
│   ├── store/           # Redux Toolkit store, hooks, and slices
│   ├── validations/     # Shared Zod schemas (auth & todo)
│   ├── apiFetch.ts      # Auto-logout 401 fetch wrapper
│   ├── mail.ts          # Nodemailer Gmail SMTP themed OTP email helper
│   ├── preferences.ts   # Browser todo defaults persistence
│   ├── redis.ts         # ioredis client
│   └── theme.ts         # Browser theme persistence & helpers
├── tests/
│   ├── backend/         # Zod & API route unit tests
│   └── frontend/        # React component tests
├── docker-compose.yml   # Local Redis container
├── render.yaml          # Render Blueprint (Web Service + Redis)
├── vitest.config.mts    # Vitest ESM config
└── proxy.ts             # Route protection middleware
```
