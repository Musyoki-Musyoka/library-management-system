# Library Management System

A full-stack library application: a NestJS + Prisma API in `api/`, and a React front end in
`client/`. Patrons browse the catalog, save a reading list, request books and book study
spaces; librarians manage the catalog, approve requests, record returns (with automatically
calculated fines) and view bookings.

## Tech stack

- **Backend:** NestJS 12 (TypeScript), Prisma 6 (`prisma-client-js` generator)
- **Database:** PostgreSQL
- **Frontend:** React + Vite, Tailwind CSS v4, React Router, axios
- **Testing:** Vitest (unit tests for pure logic)

## Structure

```
library-management-system/
├── README.md
├── api/
│   ├── .env.example          # safe template (committed)
│   ├── prisma/
│   │   ├── schema.prisma     # single source of truth
│   │   ├── seed.ts           # 4 genres, 16 books, 3 users
│   │   ├── seed-spaces.ts    # 4 study spaces (idempotent)
│   │   └── migrations/
│   ├── scripts/
│   │   └── test-week5.sh     # API smoke test (17 assertions)
│   └── src/
│       ├── app.module.ts
│       ├── main.ts
│       ├── prisma/           # PrismaService + global module
│       ├── auth/             # JWT strategy, guards, DTOs
│       ├── users/
│       ├── books/
│       ├── genres/
│       ├── borrow-requests/  # borrow lifecycle + fine calculator
│       ├── bookings/         # spaces + conflict-checked bookings
│       └── admin/            # librarian-only routes
└── client/
    ├── .env                  # VITE_API_URL
    └── src/
        ├── main.jsx
        ├── App.jsx           # providers + routes
        ├── context/          # AuthContext, ReadingListContext
        ├── components/       # Navbar, BookCard, BookGrid, SearchBar, ProtectedRoute
        └── pages/            # HomePage, BookDetail, ReadingList, Login, Register, SpaceBooking
```

## Getting started

### Backend

```bash
cd api
npm install
cp .env.example .env      # paste your real DATABASE_URL and JWT_SECRET
npm run db:migrate
npm run db:seed
npx tsx prisma/seed-spaces.ts
npm run start:dev         # http://localhost:3000
```

### Frontend

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

`client/.env` must contain `VITE_API_URL=http://localhost:3000`.

## Data model

- **Role** enum: `PATRON`, `LIBRARIAN`
- **User**: email (unique), name, role
- **Genre**: name (unique), slug (unique)
- **Book**: title, author, isbn (unique), publishedYear, totalCopies, availableCopies,
  `coverImage`, and `genreId` → foreign key to `Genre`
- **Review** (stretch): rating, comment, and foreign keys to **both** Book and User
- **BorrowStatus** enum: `REQUESTED`, `APPROVED`, `BORROWED`, `RETURNED`, `OVERDUE`, `CANCELLED`
- **BorrowRequest**: userId, bookId plus snapshotted `bookTitle`/`bookAuthor`, status,
  requestDate, dueDate, returnDate, fineAmount
- **BookingStatus** enum: `PENDING`, `CONFIRMED`, `CANCELLED`
- **Space**: name (unique), capacity, description
- **Booking**: userId, spaceId, date, startTime, endTime, status

## Schema Decisions

### Why `Book` references `Genre` with a foreign key instead of embedding it

1. **One genre, many books — written once.** With a `genreId` foreign key, the name
   "Science" exists in exactly one row. Rename that row and every science book is instantly
   correct. If each book embedded its own copy of the genre, "Science" would be duplicated
   across every book document — and renaming it would mean updating all of them, with one
   missed document silently corrupting the catalog.

2. **The database enforces correctness.** A real foreign key means PostgreSQL itself
   rejects a book pointing at a genre that doesn't exist. `@unique` guarantees one canonical
   genre name, and the `Role` enum guarantees `User.role` can only ever be `PATRON` or
   `LIBRARIAN`. An embedded document gets none of these guarantees — application code would
   have to police them.

3. **A genre's data isn't the book's data.** Genres have their own life: descriptions,
   display order, their own admin screens. Making Genre a first-class table keeps genre
   operations (list, rename, delete-if-empty) as single queries instead of scans across
   every book.

4. **Queries stay cheap, and it's the shape Week 2 needs.** `WHERE "genreId" = 2` is an
   indexed lookup (`@@index([genreId])`), and listing all genres is one small table read.
   Filtering books by genre and `include: { genre: true }` both fall out of the foreign key
   naturally — no de-duplication logic in the API.

`onDelete: Restrict` is deliberate: deleting a genre that still has books fails loudly
rather than silently orphaning real catalog data.

### Why `BorrowRequest` stores `bookTitle` and `bookAuthor`

A borrow request is a historical record, not a live pointer. If a librarian later corrects a
typo in a book's title, or the book is withdrawn from the catalog, an old request must still
show what was borrowed at the time. So the title and author are copied onto the request when
it is created — the same embed-a-snapshot reasoning as above, applied in the opposite
direction. We keep `bookId` as well so we can join for convenience, but the snapshot is the
authority for history.

### Why booking times are `VarChar(5)` rather than `DateTime`

Bookings only ever occupy a window within a single day, and the front end sends `"09:30"`.
Storing fixed-width 24-hour `HH:MM` strings means Postgres can compare windows directly with
`<` and `>` — `"09:30" < "11:00"` is true both alphabetically and chronologically — so the
conflict query needs no time parsing at all. `date` is stored separately and normalised to
midnight so equality matching on a day is exact.

## Week 2 — Auth, books and genres

Base URL: `http://localhost:3000`

### Auth (public)

| Method | Endpoint | Body | Notes |
|---|---|---|---|
| POST | `/auth/register` | `{ email, name, password }` | Password bcrypt-hashed before storage. New users are `PATRON`. |
| POST | `/auth/login` | `{ email, password }` | Returns `{ access_token, user }`. JWT valid for 1 day. |

### Books

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/books` | Public | Query params: `genreId`, `search`, `page`, `limit`. Returns `{ data, meta }`. |
| GET | `/books/:id` | Public | 404 if not found. |
| POST | `/books` | **LIBRARIAN** | Validated by `CreateBookDto`. |
| PATCH | `/books/:id` | **LIBRARIAN** | Partial update via `UpdateBookDto`. |
| DELETE | `/books/:id` | **LIBRARIAN** | |

### Genres

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/genres` | Public | |
| GET | `/genres/:id` | Public | |
| POST | `/genres` | **LIBRARIAN** | |
| PATCH | `/genres/:id` | **LIBRARIAN** | |
| DELETE | `/genres/:id` | **LIBRARIAN** | 409 if the genre still has books. |

### Users

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/users/profile` | **JWT** | Returns the logged-in user read from the request via `@Req()`. |

### Filtering and pagination

`GET /books?genreId=2&search=the&page=2&limit=5` — `genreId` exact match, `search`
case-insensitive on title **or** author, `page` 1-based (default 1), `limit` default 10.
Response: `{ "data": [...], "meta": { "total", "page", "limit", "totalPages", "hasNextPage", "hasPreviousPage" } }`.

## Week 3 — React catalog

`client/` is a Vite + React app talking to the API via `VITE_API_URL`.

| Route | Page | What it does |
|---|---|---|
| `/` | `HomePage` | Search bar, genre dropdown, responsive book grid |
| `/books/:id` | `BookDetail` | Full record for one book, fetched by `useParams()` id |

- `BookGrid` fetches `GET /books` with `genreId` and `search` query params and renders
  distinct loading, error and empty states.
- `SearchBar` debounces input by 400 ms (a `setTimeout` in `useEffect` with cleanup) before
  calling `onSearch`, so typing doesn't fire a request per keystroke.
- Filter state lives in `HomePage` and is passed down, so the search box and genre dropdown
  drive one shared fetch.

## Week 4 — Reading list and auth on the client

| Route | Page | Notes |
|---|---|---|
| `/reading-list` | `ReadingListPage` | Add/remove/clear, persisted across reloads |
| `/login` | `LoginPage` | Posts to `/auth/login`, stores the JWT |
| `/register` | `RegisterPage` | Posts to `/auth/register`, logs in immediately |
| `/booking` | `SpaceBookingPage` | **Protected** — redirects to `/login` when signed out |

- `ReadingListContext` pairs `useReducer` with `useContext`. Allowed changes are
  `ADD_BOOK`, `REMOVE_BOOK` and `CLEAR_LIST`, so every possible mutation is visible in one
  switch statement. The list is initialised from `localStorage` and written back on change.
- `AuthContext` holds the JWT, using a lazy initialiser so a refresh keeps you signed in.
- `ProtectedRoute` renders its children when a token exists and redirects to `/login`
  otherwise, remembering where you were headed so login can send you back.
- The reading list count in `Navbar` reads context directly — no props passed through
  intermediate components.

Frontend route protection is a UX convenience only. Every protected endpoint is independently
enforced by `JwtAuthGuard` on the server.

## Week 5 — Borrow tracking, bookings and admin routes

### Borrow requests

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/borrow-requests` | **JWT** | Body `{ bookId }`. `userId` comes from the token; title/author are snapshotted from the book. 409 if the patron already has an open request for that book, or if no copies are available. |
| GET | `/borrow-requests/me` | **JWT** | The caller's own requests. |
| GET | `/borrow-requests` | **LIBRARIAN** | All requests, with user and book joined. |
| PATCH | `/borrow-requests/:id` | **LIBRARIAN** | Body `{ status }`. |

Status transitions enforced in the service:

- → `BORROWED` sets `dueDate = now + 14 days` and decrements `availableCopies`.
- → `RETURNED` stamps `returnDate`, restores `availableCopies`, and computes `fineAmount`
  from the stored `dueDate`. Only valid from `BORROWED` or `OVERDUE`.

### Bookings

| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/spaces` | Public | The bookable study spaces. |
| POST | `/bookings` | **JWT** | Body `{ spaceId, date, startTime, endTime }`. 409 if the window overlaps an existing confirmed booking. |
| GET | `/bookings/me` | **JWT** | The caller's bookings. |
| GET | `/bookings` | **LIBRARIAN** | All bookings. |
| PATCH | `/bookings/:id/cancel` | **JWT** | Sets status to `CANCELLED`, which frees the slot. |

### Admin

| Method | Endpoint | Auth |
|---|---|---|
| GET | `/admin/borrow-requests` | **LIBRARIAN** |
| PATCH | `/admin/borrow-requests/:id` | **LIBRARIAN** |
| GET | `/admin/bookings` | **LIBRARIAN** |

`AdminController` carries `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles('LIBRARIAN')` at
the class level, so every route in it is protected by default and a new one cannot be
accidentally left open.

### Conflict checking

A new booking is rejected with **409** when an existing confirmed booking for the same space
and date satisfies both:

```
existing.startTime < new.endTime
existing.endTime   > new.startTime
```

Both conditions are required. If either is false there is a gap between the windows. Strict
inequalities mean back-to-back bookings are allowed — `10:00–12:00` and `12:00–13:00` do not
overlap — while a window fully or partially inside an existing one is caught. The check runs
server-side immediately before the insert, never on the client.

### Fines

`calculateFine(dueDate, returnDate, ratePerDay = 10)` in
`src/borrow-requests/fine-calculator.ts` is a pure function: no database, no clock of its own.
Days late are `Math.ceil(elapsed / one day)`, clamped at a minimum of zero, so a book returned
early costs nothing and any part of a day counts as a full day. `finite-calculator.spec.ts`
covers on-time, early, multi-day-late and partial-day cases.

Fines are never accepted from the client — there is no `fineAmount` field on any DTO. The
value is derived from the stored `dueDate` against the server clock at the moment of return.

## Authentication & Authorization

- Passwords hashed with **bcrypt** (10 rounds); the hash is never returned by any endpoint.
- `POST /auth/login` signs a JWT containing `{ sub, email, role }` using `JWT_SECRET`.
- `JwtAuthGuard` (extends `AuthGuard('jwt')`) verifies the token; `JwtStrategy` extracts and
  validates it and re-checks the user still exists. It returns `{ userId, email, role }`,
  which becomes `req.user`.
- `RolesGuard` reads `@Roles('LIBRARIAN')` metadata via `Reflector` and compares it to
  `req.user.role`. Guards run in declared order — auth first, roles second.
- Book and Genre **writes** require `LIBRARIAN`; reads are public. A `PATRON` token gets
  **403**, no token gets **401**.

## Testing

```bash
cd api
npm test                    # Vitest — unit tests, including the fine calculator
bash scripts/test-week5.sh  # API smoke test; server must be running
```

`scripts/test-week5.sh` exercises the week 5 behaviour end to end: login for both roles, the
duplicate-request guard, the 403 on patron access to admin routes, a blocked overlapping
booking, an allowed back-to-back booking, an invalid time window, stock decrementing on lend
and restoring on return, and a forced-overdue fine. It prints a pass/fail count.

## Demo credentials

| Role | Email | Password |
|---|---|---|
| LIBRARIAN | grace.mwangi@example.com | librarian123 |
| PATRON | amina.odhiambo@example.com | patron123 |
| PATRON (test) | anthony.test@example.com | password123 |

## Known issues

- `BookCard` reads `book.coverUrl`, but the API field is `coverImage` — so every card shows
  the "No cover" placeholder. One-word fix in `client/src/components/BookCard.jsx`.
- Timestamps are stored without timezone (Prisma's default `timestamp`). On a machine whose
  Postgres session timezone is not UTC this shifts `dueDate` by the local offset, which can
  move a fine over a day boundary. Setting `timezone = 'UTC'` on the database, or switching
  these columns to `@db.Timestamptz()`, removes the ambiguity.

## Stretch goal — Prisma vs. a document database

**Relation-first, not embed-first.** In a document database the instinct is to nest data
inside its parent — put the genre object inside each book document — because there are no
joins, so you denormalize on purpose to keep reads fast. In Prisma the instinct is inverted:
normalise first, give each entity its own table and ID, connect them with a foreign key, and
let the database join them back together. The practical difference is where the invariants
live: a document store leaves it to application code to keep duplicated names in sync, while
a relational schema with a foreign key and `@unique` makes the database itself refuse to
break them. The trade-off is that reading a book *with* its genre needs an explicit
`include: { genre: true }` rather than reading one blob — but every write path gets simpler,
and correctness is enforced at the storage layer instead of in your head.

The week 5 borrow request is the counter-example that proves the rule: `bookTitle` and
`bookAuthor` *are* deliberately duplicated onto the request, because a historical record
should not change when the catalog does. Normalising where the data is live, snapshotting
where it is history — the decision is about what the data means, not about dogma.

## Stretch goals

- `GET /users/profile` — implemented, reads the authenticated user off the request with `@Req()`.
- Admin front end for managing borrow requests and bookings — not built; the API is ready.
