# Project Guide for Claude

Hotel booking app. Customers book rooms in `apps/web`; staff/admins manage hotels, rooms, rates and bookings in `apps/web-admin`.

## File operations
- แก้ไฟล์ด้วย Edit/Write tool เท่านั้น ห้ามใช้ sed -i, awk, perl -i หรือ echo > ใน Bash
- อ่าน/ค้นไฟล์ด้วย Read, Grep, Glob tool แทน cat, sed -n, grep, find ใน Bash
  (Bash grep/cat จะโดน permission check บล็อก ส่วน Grep tool ไม่โดน)
- ใช้ Bash เฉพาะรันคำสั่งโปรเจกต์ (pnpm, git, tsc, test)
- ห้ามขึ้นต้นคำสั่ง Bash ด้วย `cd <path> &&` ให้รันจาก root ของโปรเจกต์
  หรือใช้ flag ของคำสั่งนั้นแทน เช่น `pnpm --filter shared ...`, `git -C <path> ...`
- ระบุ path ให้ชัดเจนเสมอ (relative จาก root ของโปรเจกต์ หรือ absolute)

## Stack
npm workspaces monorepo (`apps/*`, `packages/*`), single root `package-lock.json`.

| Workspace | Package | Port | Stack |
| --- | --- | --- | --- |
| `apps/web` (customer site) | `@booking/web` | 3000 | Next.js 16 (App Router) + TypeScript + TanStack Query + Tailwind v4 + next-intl (th/en) |
| `apps/web-admin` (back-office) | `@booking/web-admin` | 3001 | same stack as web, without next-intl (Thai only) |
| `apps/api` (backend) | `@booking/api` | 8000 | Node.js + Express 5 + TypeScript + Prisma 7 |
| `packages/ui` | `@booking/ui` | – | shadcn/ui components + theme, used by web and web-admin |
| `packages/shared` | `@booking/shared` | – | zod schemas + types used by web, web-admin and api |

- **Database**: PostgreSQL 18 (Docker), host port **5433** (5432 is taken by a local Postgres)
- **Validation**: zod v4 (shared schemas between FE and BE where possible)
- Internal packages ship TS source (no build step). Import as `@booking/ui/components/<name>`,
  `@booking/ui/lib/utils`, `@booking/ui/globals.css`, `@booking/shared`.

## Structure
New features follow this layout; add new folders following the rules below.
```
apps/
  web/                   # customer site
    src/
      app/[locale]/      # every route lives under /th or /en (default th; src/proxy.ts = next-intl middleware redirects
                         # bare paths by NEXT_LOCALE cookie / Accept-Language): / (search), hotels/ (results), hotels/[slug]/
                         # (detail), login/, register/, forgot-password/, reset-password/ (?token=), account/;
                         # layout.tsx (<html lang>, NextIntlClientProvider, SiteHeader + SiteFooter);
                         # deals/ = features/deals (GET /api/deals); rewards/ = features/rewards (GET /api/rewards/me);
                         # help/ = features/help (static FAQ in faq.ts — faqFor(locale), one th + one en version, searched client-side; keep section ids —
                         # the footer links to /help#cancellation and /help#payment); features/support = SupportCard
                         # on the booking page;
                         # providers.tsx (QueryClient; no retry on 4xx; Query/MutationCache 401 → me = null)
      components/        # app-wide components shared by several features (pagination.tsx, site-header.tsx,
                         # site-footer.tsx, nav-links.ts (MAIN_NAV / FOOTER_NAV))
                         # language-switcher.tsx (th ↔ en, keeps path + query)
      i18n/              # next-intl: routing.ts (locales th/en), navigation.ts (Link, useRouter, usePathname, redirect —
                         # ALWAYS import these from @/i18n/navigation, never next/link or next/navigation), request.ts
      messages/          # UI copy per namespace: en/<ns>.ts is the key shape, th/<ns>.ts is typed Translation<typeof en>
                         # (a missing key fails typecheck); register new namespaces in messages/index.ts. ICU syntax.
                         # Client/server components: useTranslations; async server code + generateMetadata: getTranslations.
                         # Forms: useFormErrors() (lib/form-errors.ts: resolver / applyFieldErrors / message / localize —
                         # API + shared-schema messages are English, translated by toThai() on th only); zod locale follows
                         # the page (lib/zod-locale.ts). Formatting: useFormat() from features/hotels/format.ts (money,
                         # number, date (th = Buddhist-era year), dateRange, nights, guests, reviews, ratingWord).
                         # DB content (hotel/room/amenity/deal names) is shown as stored — not translated.
      features/<name>/   # one folder per feature (e.g. auth/, hotels/, bookings/, payments/, health/):
        api.ts           #   fetchers — call request()/requestNoContent() from lib/api.ts, never axios/fetch directly
        hooks.ts         #   TanStack Query hooks + key factory (e.g. hotelKeys.list(), authKeys.me())
        components/      #   feature UI (e.g. hotel-list.tsx, login-form.tsx, require-auth.tsx)
      lib/               # api.ts — axios client: request(schema, config) unwraps { data } and throws ApiError;
                         # form-errors.ts — applyServerFieldErrors (server fieldErrors → react-hook-form setError);
                         # web-admin also has requestFile (Blob, for downloads) + download.ts saveFile
    components.json      # shadcn config — aliases point to @booking/ui
  web-admin/             # back-office — same layout as web, except: app/login/ is public and every other page
                         # lives in app/(protected)/ (layout = RequireAuth + AdminShell); no register page;
                         # components/admin-shell.tsx (shadcn Sidebar, collapsible="icon": md+ collapses to an icon
                         # rail via the header trigger / rail / Ctrl+B, state in the sidebar_state cookie; below md a drawer from
                         # the slim top bar) + nav-items.ts (NAV_ITEMS — append
                         # per phase); features/hotels/ (adminHotelKeys, list-params.ts), features/amenities/,
                         # features/room-types/ (adminRoomTypeKeys), features/bookings/ (adminBookingKeys, list-params.ts; actions shown from the API's can* flags),
                         # features/dashboard/ (adminDashboardKeys, dashboard-params.ts; `/` home = dashboard, DailyChart = shadcn chart),
                         # features/reviews/ (adminReviewKeys, list-params.ts; hide/show via ReviewVisibilityDialog),
                         # features/support/ (adminSupportKeys, list-params.ts; /support inbox, ReplyDialog resolves),
                         # features/rate-periods/ (adminRatePeriodKeys, RatesCard on
                         # the room type page); features/promotions/ (adminPromotionKeys, PromotionsCard on the hotel page); column sort: DataTable `sortable` columns —
                         # server lists put `sort` + `dir` in the URL (shared ADMIN_*_SORTS, lib/list-sort.ts, API maps each to orderBy),
                         # whole-list tables use lib/use-client-sort.ts before useClientPagination; every list's filters (besides search) go in
                         # components/filter-popover.tsx (ตัวกรอง button + active count): below lg a modal; on lg a popover for 3+
                         # filters, `inline` for fewer (controls `w-full lg:w-40`); components/form-header.tsx + form-field.tsx and
                         # ImagesSection / AmenitiesSection (useFormContext) are shared by the hotel + room type forms;
                         # UI copy is Thai (hardcoded, no i18n lib): lib/messages-th.ts toThai() translates shared-schema
                         # + API messages, thaiResolver(zodResolver(...)) for forms; lib/zod-locale.ts = zod's th locale
  api/
    src/
      index.ts           # starts server (env.PORT)
      app.ts             # express app: trust proxy, corsPolicy, json, routers, then notFound + errorHandler
      env.ts             # zod-validated env
      types/express.d.ts # declaration merging: Request.auth?: { user: PublicUser; sessionId }
      routes/            # express routers (public, e.g. hotels.ts, health.ts; auth.ts = /api/auth/* incl. /admin/*;
                         # webhooks.ts = /api/webhooks/stripe, mounted in app.ts BEFORE express.json() — raw body)
        admin/           # index.ts = adminRouter, guarded once by loadSession('ADMIN') + requireRole('ADMIN','STAFF');
                         # sub-routers per resource (hotels.ts, amenities.ts, uploads.ts = raw-body image upload;
                         # room-types.ts mounted at hotels/:hotelId/room-types behind requireHotelAccess, mergeParams;
                         # rate-periods.ts mounted inside it at :roomTypeId/rate-periods; dashboard.ts = GET /dashboard;
                         # reviews.ts = GET / + PATCH /:reviewId { isHidden }; promotions.ts mounted at
                         # hotels/:hotelId/promotions behind requireHotelAccess)
      controllers/       # parse req, call service, respond with ok()/noContent() — never import prisma
      services/          # business logic — the only layer that calls prisma (e.g. hotel.service.ts, auth.service.ts,
                         # pricing.service.ts quoteStay(s) — the ONLY place prices + deals are computed (best single
                         # deal via lib/promotions.ts, never stacked), deal.service.ts (GET /api/deals),
                         # admin-promotion.service.ts, rewards.service.ts (pointsBalance is derived from bookings —
                         # never store a balance; pointsEarned is written with COMPLETED at check-out),
                         # availability.service.ts availableRoomCounts,
                         # payment.service.ts — settlePayment is the ONLY code that moves a Payment out of PENDING,
                         # admin-hotel.service.ts — admin hotel list/detail/writes, all writes return AdminHotel;
                         # deleteHotel (ADMIN, inactive, no deleteBlockers): never booked → removed, else archived
                         # (Hotel.archivedAt — every admin read/write + requireHotelAccess treat it as 404; guests'
                         # bookings keep it; archived hotels stay isActive = false),
                         # admin-room-type.service.ts — room types + rooms, all writes return AdminRoomType,
                         # admin-rate-period.service.ts — overlap pre-check → 409, rate_periods_no_overlap backstop,
                         # admin-booking.service.ts — list/detail, CSV export (GET /api/admin/bookings/export = the list's
                         # filters, ≤ ADMIN_BOOKING_EXPORT_MAX rows, the ONLY endpoint without the { data } envelope —
                         # lib/csv.ts toCsv: BOM + formula-injection guard), check-in/out, no-show (NO_SHOW: after the check-in day,
                         # not checked in; no refund, frees the room), cancel + refund, move room (each one
                         # conditional updateMany; checked in = CONFIRMED + checkedInAt, there is no CHECKED_IN status),
                         # admin-dashboard.service.ts — today lists, occupancy + revenue per stayed night (CONFIRMED/COMPLETED),
                         # amenity.service.ts assertAmenityScope — the DB doesn't check amenity scope,
                         # wishlist.service.ts — every query scoped by userId (another user's list = 404),
                         # maintenance.service.ts — runMaintenance (expire lapsed PENDING holds, delete expired sessions +
                         # reset tokens, retryStrandedRefunds = refund SUCCEEDED payments left on CANCELLED/EXPIRED bookings),
                         # started from index.ts every MAINTENANCE_INTERVAL_MS; reads still expire lazily too,
                         # image-cleanup.service.ts — deleteOrphanImages (files > 24 h old that no HotelImage /
                         # RoomTypeImage URL points at; every IMAGE_CLEANUP_INTERVAL_MS — the ONLY code that deletes files),
                         # booking-email.service.ts — confirmed (from settlePayment, once) / cancelled (paid bookings only,
                         # after the refund attempt) emails to guestEmail, Thai text; never throws (logs code + reason),
                         # password-reset.service.ts — forgot/reset (hashed one-time token; always 204, even if the email fails; customers
                         # only; reset signs out every session),
                         # auth.service.ts googleSignIn — Google sign-in, customers only: by googleId, else links the same
                         # verified email (never re-links another Google account), else creates a user with passwordHash null
                         # (password login fails; forgot-password sets the first one); staff/admin emails → 403,
                         # support.service.ts — customer requests per own booking + admin inbox (resolve = one
                         # conditional updateMany; STAFF scoped to their hotels),
                         # review.service.ts — createMyReview; recomputeHotelRating is the ONLY code that writes
                         # Hotel.ratingAvg/reviewCount (visible reviews only, same transaction as the review write),
                         # admin-review.service.ts — list + hide/show (conditional updateMany + recompute; audit row's
                         # parentId = hotelId so it shows in the hotel's history))
      lib/               # prisma.ts (single client, PrismaPg adapter, global omit of passwordHash), app-error.ts,
                         # http.ts (ok, noContent), prisma-errors.ts (isUniqueViolationOn), password.ts (scrypt),
                         # session-token.ts, cookies.ts (sid / admin_sid), cors-policy.ts, slug.ts,
                         # google-oauth.ts (auth-code + PKCE, REST via fetch, no SDK; GET /api/auth/google → Google →
                         # /api/auth/google/callback sets sid → redirect to web `next` or /login?oauth_error=),
                         # mailer.ts (getMailer() by MAIL_PROVIDER: ConsoleMailer | ResendMailer = REST via fetch, no SDK),
                         # dates.ts (@db.Date ↔ YYYY-MM-DD — only way to convert), stay-pricing.ts (priceNights, Decimal),
                         # money.ts (toMinorUnits, toPrice), night-split.ts (splitAcrossNights), image-order.ts (imageOrder), interval-job.ts (startIntervalJob — in-process timer, no overlap), payments/ (PaymentProvider; StripeProvider, MockProvider; getPaymentProvider()),
                         # storage/ (ImageStorage; LocalStorage, SupabaseStorage = REST via fetch, no SDK; getImageStorage();
                         # keys = `<IMAGE_FOLDERS folder>/<uuid>.<ext>`; save / list / remove / keyOf(url))
      middleware/        # validate.ts, error-handler.ts, not-found.ts, load-session.ts, require-auth.ts,
                         # require-role.ts, require-hotel-access.ts, rate-limit.ts (auth/account/reset limiters +
                         # apiLimiter on all /api/*), security-headers.ts, request-logger.ts (X-Request-Id + access log,
                         # path only — never log query strings or bodies)
      generated/prisma/  # Prisma client output (git-ignored, from `prisma generate`)
    prisma/
      schema.prisma  migrations/  seed.ts
      checks/            # constraints.sql — raw-SQL constraint checks (run by `npm run db:check`)
    prisma.config.ts     # Prisma 7 config: schema, migrations, seed, DATABASE_URL
    tsup.config.ts       # production bundle — self-contained (every dependency inlined, pg-native external)
    Dockerfile           # built from the repo root: `docker build -f apps/api/Dockerfile .`; runtime = dist only
                         # (no node_modules, user node); `--target migrate` runs `prisma migrate deploy`
packages/
  ui/                    # shadcn components + theme (shared by web and web-admin)
    src/components/  src/lib/utils.ts  src/styles/globals.css
    scripts/add.mjs      # wrapper used by `npm run ui:add`
  shared/                # zod schemas + types used by web, web-admin and api
    src/index.ts
docker-compose.yml
DESIGN.md                # FE design rules: tokens, component usage, loading/error/empty states — follow for all UI
```

## Env
- `apps/api/.env`: `DATABASE_URL`, `PORT` (8000), `WEB_ORIGINS` / `ADMIN_ORIGINS` (comma-separated browser
  origins per app; defaults localhost:3000 / localhost:3001), `AUTH_RATE_LIMIT_MAX` (10) and
  `AUTH_RATE_LIMIT_WINDOW_MS` (900000), `API_RATE_LIMIT_MAX` (300) + `API_RATE_LIMIT_WINDOW_MS` (60000) per IP on
  all /api/*, `REQUEST_LOG` (true; false in .env.test), `TRUST_PROXY` (reverse-proxy hop count, 0 locally — never `true`),
  `PAYMENT_PROVIDER` (`stripe` default | `mock` — rejected in production; use `mock` locally without keys),
  `UPLOAD_DIR` (`uploads`, git-ignored; uploaded images, served at `/uploads/*`),
  `STORAGE_PROVIDER` (`supabase` = public bucket — dev + deployments; `local` default = UPLOAD_DIR, tests/CI only,
  `.env.test` forces it). Images are uploads only: the API rejects hotel / room type image URLs outside storage
  (`assertStoredImages` in upload.service; URLs a row already has stay allowed), the seed creates no images, and
  web `next.config` allows only `*.supabase.co` +
  `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (server only) required for `supabase`, `SUPABASE_STORAGE_BUCKET` (`images`; same name in every
  environment — one Supabase project per environment: dev, later staging + production),
  `MAINTENANCE_INTERVAL_MS` (60000; in-process job that expires lapsed holds + deletes expired sessions/reset tokens; 0 = off),
  `MAIL_PROVIDER` (`console` default — printed; `.env.test` forces it | `resend`) + `RESEND_API_KEY` (`re_…`, server only) +
  `MAIL_FROM` (a sender on a domain verified in Resend) required for `resend`,
  `IMAGE_CLEANUP_INTERVAL_MS` (3600000; deletes unused uploaded images older than 24 h; 0 = off),
  `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` (server only; set together; unset = Google button → "not configured") +
  `GOOGLE_REDIRECT_URI` (default http://localhost:8000/api/auth/google/callback; must be an authorized redirect URI),
  `STRIPE_SECRET_KEY` (`sk_…`) + `STRIPE_WEBHOOK_SECRET` (`whsec_…`, from `stripe listen`) required for `stripe`
- `apps/api/.env.test` (committed, no secrets): overrides loaded after `.env` by `npm test` (e.g. a high rate limit,
  `PAYMENT_PROVIDER=mock` — tests never call Stripe)
- `apps/web/.env.local`, `apps/web-admin/.env.local`: `NEXT_PUBLIC_API_URL` (http://localhost:8000); web also
  `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_test_…`; missing → pay card shows "Payments aren't configured")
- Each has a committed `.env.example`.

## Commands
Run from the repo root.
```bash
npm run db:up                     # start Postgres (docker compose up -d); db:down to stop
npm run dev                       # run web + web-admin + api
npm run dev:web                   # web only       (http://localhost:3000)
npm run dev:admin                 # web-admin only (http://localhost:3001)
npm run dev:api                   # api only       (http://localhost:8000)
npm run db:migrate -- --name <x>  # create + apply migration (prisma migrate dev)
npm run db:generate               # regenerate Prisma client
npm run db:seed                   # seed (prisma/seed.ts)
npm run db:studio                 # browse DB
npm run ui:add -- <component...>  # add shadcn component into packages/ui (don't use `npx shadcn add` directly)
npm run lint && npm run typecheck # must pass before finishing a task
npm test                          # api unit + integration tests (node:test + supertest, apps/api/src/**/*.test.ts)
                                  # needs db:up + db:seed and apps/api/.env (loaded via --env-file)
npm run db:check                  # verify DB constraints (prisma/checks/constraints.sql; needs db:up, runs in a rolled-back transaction)
npm run build                     # build all workspaces
```
CI (`.github/workflows/ci.yml`, every PR + push to main): lint → typecheck → `prisma migrate deploy` → constraints.sql
→ seed → test → build → docker build (api), against a postgres:18-alpine service on port 5433 with `apps/api/.env` copied from `.env.example`.
`npm run dev -w apps/web` style also works. Prisma CLI can be run directly inside `apps/api` (`npx prisma ...`).
Tests use Node's built-in `node:test` + `node:assert/strict` (+ `supertest` for HTTP) — no test framework.
Put test files next to the code as `*.test.ts`. Tests run against the dev DB: use a unique name prefix for
rows you create, clean them up in `after()`, and never modify seeded rows. Run `npm run db:check` after any
migration that touches constraints. There is no FE test runner — verify UI in the browser.

## General Rules
- TypeScript `strict`. No `any` — use `unknown` + narrowing or proper types.
- Small, focused changes. Don't refactor code unrelated to the task.
- Plan first for anything touching more than ~3 files.
- After changes: run lint, typecheck, and relevant tests. Fix failures before reporting done.
- Never commit `.env`. Add new env vars to `.env.example`.

## Backend Rules
- Layering: `route → controller → service → prisma`. Controllers never call Prisma directly.
- Validate every request body/query/params with zod via the `validate` middleware.
- Throw `AppError(status, code, message)`; the global error handler formats responses.
- Response shape:
  - success: `{ "data": ... }`
  - error: `{ "error": { "code": "NOT_FOUND", "message": "..." } }`
- Admin endpoints live under `/api/admin/*` and are always guarded by `loadSession('ADMIN')` +
  `requireRole('ADMIN','STAFF')` (mounted once on `adminRouter`). Narrow further per route (e.g.
  `requireRole('ADMIN')`) and use `requireHotelAccess()` for hotel-scoped staff routes.
  Never rely on the frontend to hide admin features — the API enforces access.
- Auth: session cookies only (`sid` = web, `admin_sid` = admin; sessions are audience-bound). Never return
  `passwordHash` — it is globally omitted; only `auth.service` login opts in with `omit: { passwordHash: false }`.
- CORS is per path (`lib/cors-policy.ts`): `/api/admin/*` + `/api/auth/admin/*` → `ADMIN_ORIGINS`,
  other `/api/auth/*` + customer-private resources (`/api/bookings`, `/api/wishlists`, `/api/rewards`) → `WEB_ORIGINS`,
  everything else → both. New admin routes must stay under those prefixes; add new customer-private prefixes to
  `WEB_ONLY_PREFIXES`.
- REST naming: plural nouns (`/api/users/:id`), proper status codes (201 create, 204 delete).
- Use a single Prisma client instance from `src/lib/prisma.ts`.
- Use `select`/`include` deliberately — never return password hashes or secrets.
- Multi-step writes go in `prisma.$transaction`.

## Database Rules
- Change schema only via `schema.prisma` + `prisma migrate dev`. Never edit applied migrations.
- Models: PascalCase singular (`User`); fields camelCase; use `@@map` for snake_case tables.
- Every model has `id`, `createdAt`, `updatedAt`.
- Add `@@index` for foreign keys and frequently filtered columns.
- Destructive migrations (drop column/table): stop and ask first.

## Frontend Rules (web and web-admin)
- `apps/web` and `apps/web-admin` must never import from each other.
  Anything shared goes in `packages/ui` (components) or `packages/shared` (schemas/types).
- Customer-only features go in `apps/web`; back-office features go in `apps/web-admin`.
- Server Components by default; add `"use client"` only when needed (state, effects, events).
- All client data fetching goes through TanStack Query hooks in `features/<name>/hooks.ts`.
  - Query keys as arrays via a key factory: `userKeys.detail(id)`.
  - Mutations invalidate related queries on success.
- No `fetch` inside components directly — use the api client in `lib/api.ts`.
- UI: use shadcn components from `packages/ui` first. Add new ones into `packages/ui`
  (not into an app), then compose. Use theme tokens — no hardcoded colors or sizes.
- Forms: react-hook-form + zod resolver, reuse schemas from `packages/shared`.
- Handle loading, error, and empty states for every data view.
- Search/stay state (city, dates, guests, page) lives in the URL — parse/serialize via
  `features/hotels/search-params.ts`. Date rules come from `@booking/shared` (`BOOKING_TZ`, `MAX_NIGHTS`,
  `todayIn`, `stayRangeSchema`); never re-implement them in a component.
- Bookings (`apps/web/src/features/bookings/`): `/book` reads the stay + room type from the URL
  (`book-params.ts`), shows a live quote and creates a 15-minute `PENDING` hold (`HOLD_MINUTES`); the detail page
  `/account/bookings/[code]` counts down with `use-countdown.ts` and refetches once at 00:00. A booking is
  cancellable before its check-in day (`booking.cancellable` comes from the API). The API returns 409 `ROOM_UNAVAILABLE`
  when the last room is gone and `CONFLICT` for the active-hold cap / non-cancellable bookings.
- Payments (`apps/web/src/features/payments/`): when `booking.payable`, `PayCard` gets a `clientSecret` from
  `POST /api/bookings/:code/payments` and mounts Stripe's Payment Element (cards only). After `confirmPayment` it calls
  `/payments/sync` and polls the booking until CONFIRMED (webhook is the source of truth). Cancelling a paid booking
  refunds in full (`booking.payment.status` → `REFUNDED`). Never trust the browser about payment outcome or amount.
- Styling: Tailwind utility classes + `cn()`; no inline styles.

## Adding a Feature (order)
1. Schema in `schema.prisma` → migrate
2. Shared zod schema in `packages/shared`
3. Service → controller → route (+ tests)
4. FE api fetcher → TanStack Query hook (in web or web-admin)
5. UI with components from `packages/ui` → loading/error/empty states
6. Lint, typecheck, test

## Ask Before
- Adding new dependencies
- Destructive DB changes
- Changing auth, the API response shape, or folder structure
