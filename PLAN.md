# Roadmap — แอปจองโรงแรม

ลูกค้าจองห้องผ่าน `apps/web` ส่วน staff และ admin จัดการโรงแรม ห้อง ราคา และการจองผ่าน
`apps/web-admin` โดย `apps/api` เป็นตัวบังคับกฎทุกข้อ กฎของโปรเจกต์อยู่ใน `CLAUDE.md`
data model อยู่ใน `apps/api/prisma/schema.prisma` และเอกสารออกแบบอยู่ที่
`docs/superpowers/specs/2026-11-12-booking-schema-v1-design.md`

แต่ละ phase จบด้วยซอฟต์แวร์ที่ใช้งานได้จริง และทุกฟีเจอร์ทำตามลำดับใน CLAUDE.md:
schema → shared zod schema → service → controller → route (+ tests) → FE fetcher → TanStack Query
hook → UI พร้อม loading/error/empty states → lint, typecheck, test

## การใช้ Skills

**Skill ประจำทุก phase (ลำดับการทำงาน)**
1. `superpowers:brainstorming`: ตกลง scope และ design ของ phase แล้วเขียน spec ลง `docs/superpowers/specs/`
2. `superpowers:writing-plans`: เขียนแผนลง `docs/superpowers/plans/`
3. `superpowers:subagent-driven-development` หรือ `superpowers:executing-plans`: ลงมือทำตามแผน
4. `superpowers:test-driven-development`: เขียน test ก่อนโค้ดทุก service และ endpoint
5. `superpowers:verification-before-completion`: ก่อนบอกว่าเสร็จ ต้องรัน lint, typecheck, `npm test` และ `npm run db:check` ให้เห็นผลจริง
6. `superpowers:requesting-code-review`: review ทั้ง branch ก่อน merge
7. `superpowers:finishing-a-development-branch`: เลือก merge / PR / keep

ถ้าเจอ bug หรือ test ล้ม ให้ใช้ `superpowers:systematic-debugging` ก่อนลงมือแก้

**Skill ของโปรเจกต์ (`.claude/skills/`)**

| Skill | ใช้เมื่อ |
| --- | --- |
| `prisma-cli` | สร้างหรือ apply migration, `generate`, `migrate status/diff` (รวมกรณีที่ shell เป็นแบบ non-interactive) |
| `prisma-client-api` | เขียน query ใน service: filter, relations, `$transaction`, `omit`/`select` และจัดการ Prisma error |
| `prisma-orm-setup` | แก้ปัญหาการเชื่อมต่อ DB หรือตั้งค่า DB ของ environment ใหม่ |
| `shadcn` | เพิ่มหรือประกอบ UI components ใน `packages/ui` (ใช้คู่กับ `npm run ui:add`) |
| `tanstack-query-best-practices` | สร้าง query key factory, hooks, mutations, invalidation, prefetch และการจัดการ error/loading |
| `ui-ux-pro-max` (+ `design`, `design-system`, `ui-styling`, `brand`, `banner-design`, `slides`) | ออกแบบหรือขัดเกลา UI: design system (สี, ฟอนต์, style), `DESIGN.md`, UX guidelines, a11y, responsive, empty/error states — ข้อมูลค้นจาก `data/*.csv` (สคริปต์ต้องใช้ Python 3) |
| `next-dev-loop` | ตรวจว่าหน้าเว็บทำงานจริงใน `next dev` ไม่ใช่แค่ compile ผ่าน |
| `dataviz` | กราฟและ stat tiles บน dashboard |
| `next-bundle-optimizer` | ลดขนาด client bundle และ initial load |
| `next-cache-components-adoption` → `next-cache-components-optimizer` | เปิดใช้ Cache Components แล้วปรับให้ส่วนสำคัญของหน้าแสดงได้ทันที |
| `next-partial-prefetching-adoption` → `next-partial-prefetching-optimizer` | เปิดใช้ Partial Prefetching เพื่อให้การเปลี่ยนหน้าเร็วขึ้น |
| `security-review` | ตรวจความปลอดภัยของ branch ก่อน merge งาน auth และ payment |

## สถานะ

| Phase | หัวข้อ | สถานะ |
| --- | --- | --- |
| 0 | Monorepo + booking schema v1 | ✅ เสร็จแล้ว |
| 1 | API foundation | ✅ เสร็จแล้ว |
| 2 | Auth และ roles | ✅ เสร็จแล้ว |
| 3 | Catalog สาธารณะ + ห้องว่าง | ✅ เสร็จแล้ว |
| 4 | Booking flow | ✅ เสร็จแล้ว |
| 5 | Payments (Stripe, test mode) | ✅ เสร็จแล้ว (ยังไม่ได้ทดสอบ Stripe จริงในเบราว์เซอร์) |
| 6 | Back-office (web-admin) | ✅ เสร็จแล้ว (6.1–6.7) |
| 7 | Reviews | ✅ เสร็จแล้ว (7.1–7.4) |
| 8 | บัญชีผู้ใช้ + ความปลอดภัยของ staff | ✅ เสร็จแล้ว (security review + ลอง flow ในเบราว์เซอร์ 2026-12-03; ลืมรหัสผ่านทดสอบด้วย integration test) |
| 9 | ตรวจและแก้ UI ทั้งหมด | ✅ เสร็จแล้ว (ตรวจในเบราว์เซอร์ทั้ง 2 แอป 2026-12-03) |
| 10 | Hardening และ deployment | ⬜ |
| 11 | ฟีเจอร์ลูกค้าเพิ่มเติม (ref: Booking.com, Airbnb, Expedia) | 🟡 ทำแล้วทุกข้อยกเว้น 11.4 (แผนที่ — รออนุมัติ dependency); หน้าจอตรวจแล้วใน Phase 9 (2026-12-03) |

---

## Phase 0 — Foundation ✅

- npm workspaces monorepo: `web` (3000), `web-admin` (3001), `api` (8000), `packages/ui`, `packages/shared`
- PostgreSQL 18 รันบน Docker (port 5433) และใช้ Prisma 7 กับ PrismaPg adapter
- Schema v1 มี 14 models:
  - `User` (role CUSTOMER/STAFF/ADMIN), `HotelStaff`
  - `Hotel`, `HotelImage`, `Amenity`, `HotelAmenity`
  - `RoomType`, `RoomTypeImage`, `RoomTypeAmenity`, `Room`, `RatePeriod`
  - `Booking`, `Payment`, `Review`
- ตัวกันระดับ DB:
  - `bookings_no_overlap`: booking ที่เป็น PENDING/CONFIRMED บนห้องเดียวกันมีคืนทับกันไม่ได้
  - `rate_periods_no_overlap`: ช่วงราคาของ room type เดียวกันทับกันไม่ได้
  - CHECK constraints สำหรับวันที่ จำนวนแขก และคะแนนรีวิว
- `hashPassword` / `verifyPassword` (scrypt), global `omit` ของ `User.passwordHash` และ seed ที่รันซ้ำได้
- คำสั่ง `npm test` (node:test ผ่าน tsx) และ `npm run db:check` (สคริปต์ตรวจ constraint)

## Phase 1 — API foundation

เป้าหมาย: ปรับ API ให้ตรงกับกฎ backend ใน CLAUDE.md ก่อนเริ่มสร้างฟีเจอร์

**Skills:**
- `prisma-client-api`: ย้าย query ไปไว้ใน service และ map error `P2002`/`P2025`
- `tanstack-query-best-practices`: ปรับ `apiFetch` และ hooks ให้รับ error shape ใหม่
- `next-dev-loop`: ตรวจว่าทั้ง web และ web-admin ยังโหลดรายการโรงแรมได้หลังเปลี่ยน response shape

- [x] สร้าง class `AppError(status, code, message)` ใน `apps/api/src/lib/`
- [x] Global error handler ตอบกลับเป็น `{ "error": { "code", "message" } }` ให้ทุกกรณีต่อไปนี้:
  - `AppError`
  - zod (`VALIDATION_FAILED` พร้อมรายละเอียดราย field)
  - Prisma `P2002` (`CONFLICT`) และ `P2025` (`NOT_FOUND`)
  - 404 handler ใช้รูปแบบเดียวกัน
- [x] Response ที่สำเร็จห่อเป็น `{ "data": ... }` และ `request()` ใน `lib/api.ts` (axios) ของ FE ทั้งสองแอปต้องแกะ `data` ออก
      แล้ว throw error แบบมี type ตามรูปแบบ error ⚠️ เป็นการเปลี่ยน response shape ต้องถามก่อน
- [x] สร้าง `controllers/` และ `services/` แล้วย้าย `routes/hotels.ts` ให้เป็น route → controller → service
- [x] ย้ายการสร้างโรงแรมไปที่ `POST /api/admin/hotels` (ใส่ guard ใน Phase 2) ส่วน `GET /api/hotels`
      ยังเปิดสาธารณะ แต่คืนเฉพาะโรงแรมที่ `isActive`
- [x] ถ้าสร้างโรงแรมแล้วชน `P2002` จาก slug race ให้ retry 1 ครั้ง
- [x] Test ระดับ HTTP ของ routes (เช่น supertest) ⚠️ ต้องเพิ่ม dependency ต้องถามก่อน

**เสร็จเมื่อ:** ทุก route ตอบตามรูปแบบมาตรฐาน, route และ controller ไม่เรียก Prisma ตรง, และ lint/typecheck/test ผ่าน

## Phase 2 — Auth และ roles

เป้าหมาย: ลูกค้าสมัครและ login ได้, staff/admin login เข้า back-office ได้ และ API เป็นตัวบังคับ role

**Skills:**
- `prisma-cli`: migration ของตาราง session (ถ้าเลือกใช้)
- `prisma-client-api`: ใช้ `omit: { passwordHash: false }` เฉพาะตอน login
- `shadcn`: ฟอร์ม login/register
- `tanstack-query-best-practices`: query `me` และ invalidate หลัง login/logout
- `ui-ux-pro-max`: หน้า auth ของทั้งสองแอป
- `next-dev-loop`: ตรวจ redirect และการป้องกัน route
- `security-review`: ตรวจก่อน merge (บังคับ)

- [x] **ต้องตัดสินใจ (ถามก่อน):** จะใช้ session cookie (มีตาราง `Session` ใน DB) หรือ JWT (access + refresh)
      ไม่ว่าแบบไหนต้องเป็น httpOnly, `SameSite=Lax` และ `Secure` บน production ทั้งสองแบบต้องทำ schema migration เพิ่ม
- [x] Shared schemas: `registerSchema`, `loginSchema`, `meSchema` (ห้ามมี `passwordHash`) — ใช้ชื่อ `publicUserSchema` แทน `meSchema`
- [x] Endpoints:
  - `POST /api/auth/register` (ได้ role CUSTOMER เสมอ)
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `GET /api/auth/me`
- [x] ตอน login ให้อ่าน hash ด้วย `omit: { passwordHash: false }` แล้วตรวจด้วย `verifyPassword`
      ถ้าไม่พบอีเมล หรือรหัสผ่านผิด ให้ตอบ error แบบเดียวกัน
- [x] Middleware:
  - `requireAuth`
  - `requireRole('ADMIN','STAFF')` ครอบทุก route ใต้ `/api/admin/*`
  - `requireHotelAccess(hotelId)`: ADMIN เข้าได้ทุกโรงแรม ส่วน STAFF เข้าได้เฉพาะโรงแรมที่อยู่ใน `HotelStaff`
- [x] จำกัดจำนวนครั้ง (rate limit) การลอง login — ทำแบบต่อ IP แล้ว (ต่อบัญชียังไม่ทำ)
- [x] web: หน้า register, login, logout, เมนูบัญชี และป้องกัน route `/account/*`
- [x] web-admin: หน้า login, ปฏิเสธ CUSTOMER และทุกหน้าต้องเป็น STAFF/ADMIN

**เสร็จเมื่อ:**
- ลูกค้าเรียก `/api/admin/*` ไม่ได้เลย
- staff ของโรงแรม A แตะข้อมูลโรงแรม B ไม่ได้
- password hash ไม่โผล่ใน response ใดเลย

## Phase 3 — Catalog สาธารณะ + ห้องว่าง (web) ✅

เป้าหมาย: ลูกค้าค้นหาโรงแรมและเห็นราคาจริงตามวันที่เลือก

**Skills:**
- `ui-ux-pro-max`: ก่อนเริ่มทำ UI ให้สร้าง `DESIGN.md` (design tokens และทิศทาง UI ที่ใช้ร่วมกันทั้ง web และ web-admin) จากนั้นใช้ออกแบบหน้าค้นหาและหน้ารายละเอียด และรัน audit + polish ก่อนปิด phase
- `prisma-client-api`: query หาห้องว่างที่เช็คคืนทับกัน และ pagination
- `shadcn`: date range picker, cards, gallery
- `tanstack-query-best-practices`: key factory สำหรับการค้นหา, `placeholderData` ตอนเปลี่ยนหน้า, prefetch หน้ารายละเอียด
- `next-dev-loop`: ตรวจหน้าค้นหาและหน้ารายละเอียดในเบราว์เซอร์จริง

- [x] `GET /api/hotels?city=&checkIn=&checkOut=&guests=&page=`
  - คืนโรงแรมที่ active พร้อมรูปปก, `ratingAvg`, `reviewCount` และราคาเริ่มต้น
  - ถ้าระบุวันที่ ให้คืนเฉพาะโรงแรมที่มี room type ว่าง
  - แบ่งหน้า (pagination)
- [x] `GET /api/hotels/:slug`: รายละเอียดโรงแรม พร้อมรูป, amenities และ room types ที่ active (พร้อมรูปและ amenities ของแต่ละแบบ)
- [x] Pricing service `quoteStay(roomTypeId, checkIn, checkOut)`
  - รวมราคาทีละคืน: ใช้ `RatePeriod.price` ถ้ามีช่วงราคาครอบคืนนั้น ไม่มีก็ใช้ `basePrice`
  - คืนค่าเป็น `{ nights, nightly[], total, currency }`
  - มี unit test รวมกรณีที่ช่วงเข้าพักคร่อมขอบของช่วงราคา
- [x] Availability service: room type ถือว่าว่าง เมื่อมี `Room` ที่ active อย่างน้อย 1 ห้องที่ไม่มี booking PENDING/CONFIRMED คืนทับกัน
      booking ที่ PENDING แต่เลย `expiresAt` แล้วไม่นับ
- [x] `GET /api/hotels/:slug/availability?checkIn=&checkOut=&guests=`: คืนสถานะว่าง/ไม่ว่าง พร้อมราคาของแต่ละ room type
      และตัด room type ที่ `capacity < guests` ออก
- [x] web: แถบค้นหา (เมือง, วันที่, จำนวนแขก), หน้าผลค้นหา, หน้ารายละเอียดโรงแรมที่มีการ์ด room type พร้อมราคาจริง, ไอคอน amenities และแกลเลอรีรูป
- [x] กฎวันที่: `checkIn` ต้องเป็นวันนี้หรือหลังจากนี้ และพักได้ไม่เกิน 30 คืน (ยืนยันแล้ว: `MAX_NIGHTS = 30`, "วันนี้" นับตามเวลา Asia/Bangkok)

## Phase 4 — Booking flow ✅

เป้าหมาย: ลูกค้าที่ login แล้วจอง room type ได้ และจองซ้อนไม่ได้เด็ดขาด

**Skills:**
- `prisma-client-api`: `$transaction`, จับ error `23P01` แล้ว retry
- `superpowers:test-driven-development`: เขียน concurrency test ก่อนเขียน service
- `superpowers:systematic-debugging`: ถ้า concurrency test ล้มแบบไม่แน่นอน
- `shadcn`: ฟอร์มจอง (react-hook-form + zod)
- `tanstack-query-best-practices`: mutation, invalidate "การจองของฉัน" และ "ห้องว่าง" หลังจอง/ยกเลิก
- `ui-ux-pro-max`: ขั้นตอนการจองทั้ง flow
- `next-dev-loop`: ตรวจ flow จองตั้งแต่ต้นจนจบ

- [x] `POST /api/bookings` รับ `createBookingSchema` (`roomTypeId`, วันที่, `guests` และข้อมูลแขกที่ไม่บังคับ)
      ไม่ใช้ `$transaction` ครอบ — แต่ละ insert เป็นคำสั่งเดียว และให้ DB exclusion constraint `bookings_no_overlap` ตัดสิน (Postgres จะ abort transaction ทันทีที่เกิด error แรก ทำให้ retry ห้องถัดไปไม่ได้):
  1. เปลี่ยน booking PENDING ของ room type นี้ที่ `expiresAt < now()` ให้เป็น `EXPIRED`
  2. ตรวจว่า `guests ≤ capacity` และคำนวณราคาด้วย `quoteStay`
  3. หาห้องจริงที่ active และไม่มี booking active คืนทับกัน
  4. insert ลงห้องแรกที่ว่าง ถ้าเจอ `23P01` ให้ลองห้องถัดไป ถ้าไม่เหลือห้องเลย throw `409 ROOM_UNAVAILABLE`

  booking ที่สร้างได้:
  - status เป็น `PENDING` และ `expiresAt = now + 15 นาที` (ยืนยันแล้ว: `HOLD_MINUTES = 15`)
  - มี `code` ไม่ซ้ำ รูปแบบ `BK` + 6 ตัวอักษร ถ้าชนให้สุ่มใหม่
  - `guestName` / `guestEmail` ใช้ค่าของ user ถ้าไม่ได้ส่งมา
- [x] `GET /api/bookings/me` และ `GET /api/bookings/:code` (เฉพาะเจ้าของ)
- [x] `POST /api/bookings/:code/cancel`
  - เฉพาะเจ้าของ booking
  - ยกเลิกได้ตอนที่เป็น PENDING/CONFIRMED และยังไม่ถึงวันเข้าพัก (ยืนยันแล้ว: ยกเลิกได้ก่อนวัน check-in; การคืนเงินรอ Phase 5)
  - บันทึก `cancelledAt`
- [x] Concurrency test: ส่ง 2 คำขอจองพร้อมกันสำหรับห้องว่างห้องสุดท้าย ต้องสำเร็จเพียง 1 คำขอ
- [x] เพิ่มกรณีใน `prisma/checks/constraints.sql`: booking ที่ EXPIRED และ COMPLETED ต้องไม่บล็อกห้อง
- [x] web:
  - หน้าจอง (สรุปรายการ + ฟอร์มข้อมูลแขกด้วย react-hook-form + zod)
  - ตัวนับถอยหลัง "เหลือเวลาจองอีก"
  - หน้ายืนยัน, รายการ "การจองของฉัน" พร้อมหน้ารายละเอียด และปุ่มยกเลิก

## Phase 5 — Payments (Stripe Payment Element, test mode) ✅

เป้าหมาย: booking เป็น CONFIRMED ได้ก็ต่อเมื่อชำระเงินแล้วเท่านั้น
Spec: `docs/superpowers/specs/2026-11-15-payments-design.md` · Plan: `docs/superpowers/plans/2026-11-15-payments.md`

**Skills:**
- `prisma-client-api`: transaction ที่อัปเดต payment + booking พร้อมกัน และ idempotency ด้วย `providerRef`
- `tanstack-query-best-practices`: สถานะ mutation ระหว่างจ่ายเงิน และ refetch สถานะ booking
- `ui-ux-pro-max`: หน้าชำระเงินและหน้าผลลัพธ์ (รวมกรณีจ่ายไม่สำเร็จ)
- `security-review`: ตรวจก่อน merge (บังคับ โดยเฉพาะตอนต่อ gateway จริง)

- [x] Interface `PaymentProvider` (`createIntent`, `getIntent`, `cancelIntent`, `refund`, `parseWebhook`) —
      `StripeProvider` (dev/prod) และ `MockProvider` (`npm test`, dev ที่ยังไม่มี key; ห้ามใช้ใน production)
- [x] `POST /api/bookings/:code/payments` สร้างหรือใช้ PaymentIntent เดิม (บัตรเท่านั้น) ตาม `totalAmount` → `{ clientSecret }`;
      booking ที่จ่ายไม่ได้ (EXPIRED/CANCELLED/CONFIRMED) → `409`
- [x] Webhook `POST /api/webhooks/stripe` (raw body + ตรวจลายเซ็น) และ `POST /api/bookings/:code/payments/sync`
      → `settlePayment` ที่เดียวที่ย้าย payment ออกจาก PENDING: SUCCEEDED + booking CONFIRMED ใน transaction เดียว
- [x] Idempotency: claim payment row ก่อน, partial unique index `payments_one_active_per_booking`,
      idempotency key ฝั่ง Stripe — webhook ซ้ำ / sync + webhook พร้อมกันไม่จ่ายซ้ำ
- [x] จ่ายสำเร็จหลัง hold หมดเวลา → คืนเงินอัตโนมัติ, booking ไม่ถูกยืนยัน
- [x] ยกเลิก booking ที่จ่ายแล้ว → คืนเงินเต็มจำนวน (`REFUNDED` + `refundedAt`); hold ที่ยังไม่จ่าย → ยกเลิก intent
- [x] Hold ที่ไม่จ่ายเงิน: ยังใช้ lazy expiry ตอนมี request (Phase 4) ไม่มี background job
- [x] web: การ์ดชำระเงิน (Payment Element) ในหน้ารายละเอียด, สถานะ "Paid on" / "Refunded on",
      ข้อความคืนเงินใน dialog ยกเลิก; ไม่มี publishable key → "Payments aren't configured"
- [ ] ยังไม่ได้ทดสอบ Stripe จริงในเบราว์เซอร์ (4242 สำเร็จ, 4000 0000 0000 0002 ถูกปฏิเสธ, 4000 0027 6000 3184 3-D Secure)
      — รอใส่ test keys (`pk_test` / `sk_test` / `whsec`)
- → "admin เห็นสถานะการชำระเงินในหน้า booking" ย้ายไป Phase 6

## Phase 6 — Back-office (web-admin) ✅

เป้าหมาย: staff ดูแลโรงแรมของตัวเองได้ทุกวัน ส่วน admin จัดการได้ทุกอย่าง
ทุก endpoint อยู่ใต้ `/api/admin/*` และผ่าน guard ทั้ง role และ `requireHotelAccess`

**Skills:**
- `shadcn`: data table, dialog, form, calendar สำหรับ rate periods
- `tanstack-query-best-practices`: key factory ต่อ resource และ invalidate หลัง CRUD
- `ui-ux-pro-max`: back-office เป็นหน้าแบบ Operate ที่เน้นความแม่นยำและอ่านง่าย
- `dataviz`: กราฟ occupancy/รายได้ และ stat tiles บน dashboard
- `prisma-client-api`: query สำหรับ dashboard (aggregate, groupBy)
- `next-dev-loop`: ตรวจแต่ละหน้าจัดการ

Phase 6 แบ่งเป็นงานย่อย แต่ละงานมี spec, plan, branch และ PR ของตัวเอง ทำตามลำดับนี้
(6.4 ต้องใช้ room type/ห้องจาก 6.2, 6.6 ใช้ข้อมูลจากทุกงาน, 6.5 ไม่ขึ้นกับงานอื่น, 6.7 บันทึกการเขียนของทุกงาน)

| # | งาน | Branch | สถานะ |
| --- | --- | --- | --- |
| 6.1 | Admin shell + Hotels | `feat/admin-hotels` | ✅ |
| 6.2 | Room types + Rooms | `feat/admin-room-types` | ✅ |
| 6.3 | Rate periods | `feat/admin-rate-periods` | ✅ |
| 6.4 | Bookings | `feat/admin-bookings` | ✅ |
| 6.5 | Staff + Amenity catalog (เฉพาะ ADMIN) | `feat/admin-staff` | ✅ |
| 6.6 | Dashboard | `feat/admin-dashboard` | ✅ (รอ merge) |
| 6.7 | Audit log (ประวัติการแก้ไข) | `feat/admin-audit-log` | ✅ (รอ merge) |

### 6.1 — Admin shell + Hotels
- [x] Layout และเมนูข้างของ web-admin
- [x] `GET /api/admin/hotels`: staff เห็นเฉพาะโรงแรมที่ตัวเองดูแล ส่วน admin เห็นทุกโรงแรม (รวมที่ปิดใช้งาน)
- [x] Hotels:
  - ดูรายการ, หน้ารายละเอียด, สร้าง, แก้ไข
  - ปิดใช้งานด้วย `isActive = false` (ไม่ลบจริง)
  - รูป (รายการ URL + ลำดับ)
  - amenities (เฉพาะ scope HOTEL โดยตรวจใน service)
- [x] เรื่องที่ต้องตัดสินใจ #7: เวลา check-in/check-out ของโรงแรม

### 6.2 — Room types + Rooms
- [x] Room types (ADMIN + STAFF ที่ดูแลโรงแรม; ลบได้เฉพาะตอนยังไม่มีห้อง/rate period):
  - CRUD และปิดใช้งาน
  - รูป
  - amenities (เฉพาะ scope ROOM โดยตรวจใน service)
- [x] Rooms: เพิ่มห้อง, แก้เลขห้อง, ปิดใช้งาน (เลขห้องไม่ซ้ำภายในโรงแรม)
- [x] ตรวจในเบราว์เซอร์แล้ว (2026-11-15): สร้าง/แก้ไข/ปิดใช้งาน room type, เพิ่ม/เปลี่ยนเลข/ปิดใช้งานห้อง, เลขห้องซ้ำแสดง error

### 6.3 — Rate periods
Spec: `docs/superpowers/specs/2026-11-15-admin-rate-periods-design.md`
- [x] มุมมองรายการ (การ์ด Rates ในหน้า room type), สร้าง/แก้ไข/ลบ และถ้าช่วงทับกันตอบ `409`
      (service ตรวจก่อนเพื่อบอกช่วงที่ทับ, `rate_periods_no_overlap` เป็น backstop ตอนเขียนพร้อมกัน)
- [x] ตรวจในเบราว์เซอร์แล้ว (2026-11-15): สร้าง/แก้ไข/ลบ, ช่วงทับกันได้ 409 ทั้งตอนสร้างและแก้ไข, ช่วงที่ต่อกันพอดีบันทึกได้

### 6.4 — Bookings
Spec: `docs/superpowers/specs/2026-11-15-admin-bookings-design.md`
- [x] กรองตามโรงแรม, สถานะ (รวม "เข้าพักอยู่"), ช่วงวันที่ และค้นหารหัส/ชื่อ/อีเมล
- [x] หน้ารายละเอียด พร้อมสถานะการชำระเงิน (`payment.status`, `paidAt`, `refundedAt`) และเตือนเมื่อคืนเงินไม่สำเร็จ
- [x] check-in และ check-out → `COMPLETED` (เพิ่ม `checkedInAt`/`checkedOutAt`; ไม่เพิ่มสถานะ `CHECKED_IN` —
      "เข้าพักอยู่" = `CONFIRMED` + `checkedInAt` เพื่อไม่ต้องแก้ `bookings_no_overlap`)
- [x] ยกเลิกพร้อมเหตุผล (`cancelReason`) และคืนเงินเต็มจำนวนผ่าน `payment.service` `releaseBookingPayment`
- [x] ย้ายไปห้องอื่นใน room type เดียวกัน (ห้องไม่ว่าง → `409 ROOM_UNAVAILABLE`)
- [x] ตรวจในเบราว์เซอร์แล้ว (2026-11-15): ค้นหา/กรองสถานะ/กรองวันที่, ย้ายห้อง, เช็คอิน → เช็คเอาท์,
      ยกเลิก (เหตุผลว่างแสดง error, การจองที่ชำระแล้วคืนเงินเต็มจำนวน), หน้าไม่พบการจอง

### 6.5 — Staff + Amenity catalog (เฉพาะ ADMIN)
Spec: `docs/superpowers/specs/2026-11-15-admin-staff-design.md`
- [x] Staff: สร้าง user STAFF (อีเมลซ้ำ → `409`), แก้ชื่อ/เบอร์โทร, ผูกกับโรงแรมหรือเอาออก (มีผลใน request ถัดไป)
- [x] Catalog amenities: CRUD (scope แก้ไม่ได้หลังสร้าง, รหัสซ้ำ → `409`, ลบได้แม้ใช้อยู่ — dialog แสดงจำนวนที่ใช้)
- [x] ตรวจในเบราว์เซอร์แล้ว (2026-11-15): สร้างพนักงาน (อีเมลซ้ำแสดง error), เพิ่ม/เอาโรงแรมออก,
      เพิ่ม/แก้/ลบสิ่งอำนวยความสะดวก (รหัสซ้ำแสดง error, dialog ลบบอกจำนวนที่ใช้), STAFF ไม่เห็นเมนูและเปิดหน้าไม่ได้

### 6.6 — Dashboard
Spec: `docs/superpowers/specs/2026-11-15-admin-dashboard-design.md`
- [x] แขกเข้า/ออกวันนี้, อัตราการเข้าพัก และรายได้ตามช่วงวันที่ (stat tiles + กราฟ shadcn chart; รายได้นับตามคืนที่เข้าพัก)
- [x] ตรวจในเบราว์เซอร์แล้ว (2026-11-15): ADMIN ทุกโรงแรม/เลือกโรงแรม, STAFF เห็นเฉพาะโรงแรมของตัวเอง,
      URL ที่ผิด (ช่วงกลับด้าน/เกิน 92 คืน/วันที่ผิด) กลับไปค่าเริ่มต้น, เช็คอินแล้วตัวเลขบน dashboard อัปเดต, จอมือถือไม่ล้น

### 6.7 — Audit log (ประวัติการแก้ไข)
งานนี้เพิ่มเข้ามานอกแผนเดิม
- [x] ตาราง `AuditLog`: บันทึกการเขียนทุกครั้งใน back-office (CREATE/UPDATE/DELETE) ของ hotel, room type, room,
      rate period, amenity, staff และ booking พร้อม `changes` = `[{ field, before, after }]`
      (`entityId` ไม่มี FK เพื่อให้ประวัติอยู่ต่อหลังลบ entity, `entityLabel` = ชื่อ ณ ตอนนั้น)
- [x] `GET /api/admin/audit-logs`: STAFF เห็นเฉพาะแถวของโรงแรมตัวเอง (ผ่าน `hotelId`)
- [x] web-admin: แท็บ "ประวัติ" (activity timeline) ในทุกหน้าแก้ไข, หน้า amenity แยก และ layout เต็มความกว้าง

## Phase 7 — Reviews

**Skills:**
- `prisma-client-api`: transaction สร้างรีวิวและคำนวณคะแนนใหม่
- `prisma-cli`: migration เพิ่ม `isHidden`
- `shadcn`: ฟอร์มให้ดาว
- `tanstack-query-best-practices`: infinite/paginated reviews
- `ui-ux-pro-max`: ส่วนรีวิวในหน้าโรงแรม

แบ่งเป็น 4 งานย่อย งานละ 1 PR (รายละเอียดใน spec `docs/superpowers/specs/2026-11-16-reviews-design.md`)

### 7.1 — เขียนรีวิว (API)
- [x] Migration: `Review.isHidden` + `hiddenAt`, index `(hotelId, isHidden, createdAt)` (CHECK rating 1–5 มีอยู่แล้ว)
- [x] `POST /api/bookings/:code/review`
  - เฉพาะเจ้าของ, booking ต้องเป็น `COMPLETED` และรีวิวได้ booking ละครั้ง
  - `userId` และ `hotelId` ดึงจาก booking (ห้ามรับจาก request body)
  - คำนวณ `Hotel.ratingAvg` / `reviewCount` ใหม่ใน `$transaction` เดียวกัน (นับเฉพาะรีวิวที่ไม่ได้ซ่อน)
- [x] booking detail มี `reviewable` + `review`

### 7.2 — ฟอร์มรีวิว (web)
- [x] การ์ดให้ดาว + ความเห็นในหน้า `/account/bookings/[code]`; รีวิวแล้วแสดงแบบอ่านอย่างเดียว

### 7.3 — รีวิวในหน้าโรงแรม
- [x] `GET /api/hotels/:slug/reviews` แบบแบ่งหน้า (ไม่รวมรีวิวที่ซ่อน, แสดงแค่ชื่อต้น)
- [x] web: ส่วนรีวิวในหน้าโรงแรม (คะแนนเฉลี่ย + รายการ + "ดูเพิ่มเติม")

### 7.4 — ซ่อนรีวิว (Admin)
- [x] Migration: `AuditEntityType.REVIEW`
- [x] `GET /api/admin/reviews` + `PATCH /api/admin/reviews/:id { isHidden }` แล้วคำนวณคะแนนใหม่; STAFF เฉพาะโรงแรมตัวเอง; บันทึก audit log
- [x] web-admin: เมนู "รีวิว" ตาราง + ตัวกรองโรงแรม/สถานะ + ปุ่มซ่อน/แสดง

## Phase 8 — บัญชีผู้ใช้ + ความปลอดภัยของ staff ✅

เป้าหมาย: ผู้ใช้ทุกคนดูแลบัญชีของตัวเองได้ และ admin เอา staff ที่ลาออกออกจากระบบได้ทันที
งานนี้เพิ่มเข้ามานอกแผนเดิม และต้องเสร็จก่อน deploy (Phase 10) ⚠️ แตะเรื่อง auth ต้องถามก่อนตาม CLAUDE.md (ตกลงใน spec ตอน brainstorming)

**Skills:**
- `prisma-cli`: migration เพิ่ม `User.isActive`
- `prisma-client-api`: ลบ session ทั้งหมดของ user ใน transaction เดียวกับการเปลี่ยนรหัสผ่าน/ปิดบัญชี
- `shadcn`: ฟอร์มโปรไฟล์และเปลี่ยนรหัสผ่าน
- `tanstack-query-best-practices`: อัปเดต `me` หลังแก้โปรไฟล์
- `security-review`: ตรวจก่อน merge (บังคับ)

- [x] แก้โปรไฟล์ของตัวเอง (ชื่อ, เบอร์โทร): web `/account/security`, web-admin `/account` (`PATCH /api/auth/me`, `/api/auth/admin/me`)
- [x] เปลี่ยนรหัสผ่านของตัวเอง: ต้องใส่รหัสเดิม, rate limit แบบเดียวกับ login และลบ session อื่นทั้งหมด (เก็บ session ปัจจุบันไว้)
- [x] ปิด/เปิดบัญชี staff (เฉพาะ ADMIN):
  - เพิ่ม `User.isActive`; บัญชีที่ปิดอยู่ login ไม่ได้ (ตอบ error เหมือนรหัสผิด) และ `loadSession` ไม่รับ session เดิม
  - ปิดแล้วลบ session ทั้งหมดของคนนั้นทันที
  - ADMIN ปิดบัญชีตัวเองไม่ได้ และบันทึกลง audit log
- [x] ADMIN รีเซ็ตรหัสผ่าน staff (ตั้งรหัสชั่วคราว) แล้วลบ session ทั้งหมดของคนนั้น
- [x] Rate limit ตอน login แบบต่อบัญชี: นับเฉพาะครั้งที่ผิดต่อ email (memory store — ทบทวนตอนมีหลาย instance ใน Phase 10)
- [x] ลืมรหัสผ่าน (ลูกค้า): token ใช้ครั้งเดียว มีอายุ ส่งลิงก์ทางอีเมล — ทำใน 11.8 ด้วย `ConsoleMailer`; การส่งอีเมลจริงยังอยู่ Phase 10
      ⚠️ ต้องมีผู้ให้บริการส่งอีเมล (เรื่องที่ต้องตัดสินใจ #8) ถ้ายังไม่ได้ตัดสินใจ ให้ย้ายไปทำคู่กับอีเมลแจ้งเตือนใน Phase 10

**เสร็จเมื่อ:**
- staff ที่ถูกปิดบัญชีเรียก `/api/admin/*` ไม่ได้ตั้งแต่ request ถัดไป
- เปลี่ยนหรือรีเซ็ตรหัสผ่านแล้ว session เก่าบนเครื่องอื่นใช้ไม่ได้
- password hash ยังไม่โผล่ใน response ใดเลย

**ตรวจ flow ในเบราว์เซอร์ (2026-12-03, agent-browser หลาย session, บัญชีทดสอบใหม่ — ไม่แตะบัญชี seed):**
- ปิดบัญชี staff: session ของ staff ได้ 401 ตั้งแต่ request ถัดไปและถูกพาไปหน้า login; login ด้วยรหัสที่ถูกได้ "อีเมลหรือรหัสผ่าน
  ไม่ถูกต้อง" เหมือนรหัสผิด; เปิดใช้งานแล้ว login ได้อีก
- ADMIN ตั้งรหัสชั่วคราว: session เดิมของ staff ได้ 401, รหัสเก่าใช้ไม่ได้, รหัสใหม่ใช้ได้
- เปลี่ยนรหัสผ่านตัวเอง (staff ใน web-admin และลูกค้าใน web): รหัสปัจจุบันผิด → error ที่ช่องนั้น; สำเร็จแล้ว session ที่ใช้อยู่
  ยังใช้ได้ ส่วน session บนอีกเครื่องได้ 401
- แก้โปรไฟล์: ชื่อใน sidebar (web-admin) และ header (web) เปลี่ยนทันทีโดยไม่ต้อง reload
- rate limit ต่อ IP (`authLimiter` 10 ครั้ง/15 นาที นับรวม register/login/เปลี่ยนรหัส) ตอบ 429 และ UI แสดง "พยายามหลายครั้งเกินไป"
  — เจอระหว่างทดสอบเอง ทำงานตามที่ออกแบบ
- ยังไม่ได้ลองในเบราว์เซอร์: ลืมรหัสผ่าน (ลิงก์ออกที่ console ของ API ผ่าน `ConsoleMailer`; มี integration test อยู่แล้ว)

**Security review (2026-12-03, branch `fix/auth-security-review`)** — ตรวจ auth/session/cookie/CORS, บัญชี staff,
ลืมรหัสผ่าน (11.8) และ scope ของ STAFF ในทุก admin service:
- ผ่าน: token สุ่ม 32 byte เก็บแค่ sha256; scrypt N=2^17 + dummy hash กัน timing ตอน email ไม่มี; บัญชีปิดตอบเหมือนรหัสผิด;
  session ผูก audience; cookie httpOnly + SameSite=Lax + Secure ใน production; ปิดบัญชี/รีเซ็ต/เปลี่ยนรหัส ลบ session ใน
  transaction เดียวกัน; reset token ใช้ครั้งเดียวแบบ conditional update; ลิงก์ reset ใช้ `WEB_ORIGINS[0]` (ไม่อ่าน Host);
  STAFF ถูก scope ทุก list/detail (bookings, support, reviews, audit, dashboard) และย้ายห้องได้แค่ภายในประเภทห้องเดิม
- แก้แล้ว: CORS ของ `/api/wishlists` และ `/api/rewards` ให้เฉพาะ web (ก่อนหน้านี้ web-admin อ่านได้ด้วย `sid` ของลูกค้า);
  เปลี่ยนรหัสผ่านแล้วลบลิงก์ reset ที่ค้างอยู่
- ยอมรับความเสี่ยง: register ตอบ 409 เมื่อ email ซ้ำ (เปิดเผยว่ามีบัญชี — มี rate limit); admin login ด้วยบัญชีลูกค้าที่รหัสถูก
  ได้ 403 (ผู้โจมตีต้องรู้รหัสอยู่แล้ว); forgot-password ส่งอีเมลใน request เดียวกัน — พอต่อผู้ให้บริการจริง (Phase 10)
  ให้ส่งแบบ background เพื่อไม่ให้เวลาตอบต่างกันระหว่างมี/ไม่มีบัญชี
- เงื่อนไข deploy: cookie เป็น SameSite=Lax → API ต้องอยู่ site เดียวกับ web/web-admin (เช่น `api.example.com` +
  `www.example.com`) ไม่งั้น browser ไม่ส่ง cookie; ตั้ง `TRUST_PROXY` ให้ตรงจำนวน proxy

## Phase 9 — ตรวจและแก้ UI ทั้งหมด ✅

เป้าหมาย: ทุกหน้าของ `apps/web` และ `apps/web-admin` ตรงตาม `DESIGN.md` ใช้งานได้ทั้งบนมือถือและเดสก์ท็อป
และมี loading/error/empty states ครบ
Claude ตรวจและแก้เองทั้งหมด: เปิดทุกหน้าในเบราว์เซอร์จริง → จดปัญหา → แก้ → ตรวจซ้ำ
เป็น phase สุดท้ายก่อน deploy เพื่อตรวจทุกหน้ารอบเดียว รวม UI ของรีวิว (Phase 7) และหน้าบัญชี (Phase 8)

### 9.0 — Redesign `apps/web` + เปลี่ยนเป็นภาษาไทย (branch `feat/web-redesign`)

อ้างอิงเว็บจองโรงแรมชั้นนำ 3 เว็บ: **Booking.com** (แถบสีแบรนด์ + กล่องค้นหาซ้อนขอบ, ป้ายคะแนน + คำ, ตัวกรองด้านซ้าย,
ความเร่งด่วน "เหลือ x ห้อง"), **Airbnb** (ภาพเป็นพระเอก, การ์ดมุมโค้ง, mosaic รูปหน้าโรงแรม, กล่องสรุปติดข้าง),
**Expedia** (หน้าบัญชีแบบ hub, footer หลายคอลัมน์, banner สมาชิก/ดีล)

- [x] Theme ของ web: primary สีเขียวน้ำทะเลเข้ม (teal), `--radius` 0.75rem, ฟอนต์ Anuphan, container `max-w-6xl`
- [x] Header ติดบน (เมนูหลัก + รายการโปรด + บัญชี; มือถือมีแถบเมนูเลื่อนข้าง) และ footer 4 คอลัมน์
- [x] หน้าแรก: hero + กล่องค้นหา, จุดหมายยอดนิยม (สรุปจากโรงแรมที่มี), โรงแรมแนะนำ, banner ดีล, "ทำไมต้องจองกับเรา"
- [x] `/hotels`: แถบค้นหา + แผงตัวกรอง (placeholder) + หัวข้อตามเมือง; การ์ดโรงแรมแบบใหม่ (คะแนน + คำ + จำนวนรีวิว)
- [x] หน้าโรงแรม: mosaic รูป (md+), เนื้อหา 2 คอลัมน์ + กล่องสรุปติดข้าง, ห้องพัก, รีวิว
- [x] login/register แบบ 2 คอลัมน์ (สิทธิประโยชน์สมาชิก), หน้าบัญชีเป็น hub
- [x] ข้อความทั้งหมดเป็นภาษาไทย: `lib/messages-th.ts` (toThai + thaiResolver), zod th locale, วันที่ พ.ศ., ปฏิทิน th, Stripe `locale: "th"`
- [x] หน้า placeholder ของฟีเจอร์ที่ยังไม่มี → ดู Phase 11
- [x] ตรวจในเบราว์เซอร์ที่ 375/768/1280px — ดูหน้าจอจริงครบแล้ว 2026-12-03 (ดูรายการด้านล่าง) (ทุก route ตอบ 200 และ h1 เป็นภาษาไทยแล้ว — ตรวจด้วย curl 2026-11-16 แต่ยังไม่ได้ดูหน้าจอจริง)
ส่วนหน้าใหม่ใน Phase 7–8 ให้ทำตาม `DESIGN.md` ตั้งแต่ตอนสร้าง

**Skills:**
- `ui-ux-pro-max`: audit แล้ว polish ทีละหน้า (ลำดับชั้นข้อมูล, ระยะห่าง, typography, สี, ข้อความ)
- `next-dev-loop`: เปิดทุกหน้าใน `next dev` และดู console/error จริง ไม่ใช่แค่ compile ผ่าน
- `shadcn`: เปลี่ยน UI ที่ประกอบเองให้ใช้ component จาก `packages/ui`
- `dataviz`: ตรวจกราฟและ stat tiles ของ dashboard (สี, legend, dark mode)

- [x] ทำรายการหน้าทั้งหมดของทั้งสองแอป แล้วตรวจทีละหน้าที่ความกว้าง 375px, 768px และ 1280px:
  - web: ค้นหา, ผลค้นหา, รายละเอียดโรงแรม (+ รีวิว), `/book`, login, register, `/account` (+ โปรไฟล์, เปลี่ยนรหัสผ่าน), การจองของฉัน, รายละเอียดการจอง + ชำระเงิน
  - web-admin: login, dashboard, hotels, room types + rooms + rates, bookings, staff (+ ปิดบัญชี/รีเซ็ตรหัสผ่าน), amenities, โปรไฟล์, แท็บประวัติ, รีวิว
- [x] ตามกฎของ `DESIGN.md`: ใช้ theme tokens เท่านั้น (ไม่ hardcode สีหรือขนาด, ไม่มี inline style) และใช้ component จาก `packages/ui`
      (2026-12-03, branch `fix/ui-audit-design-rules`: grep ทั้ง 2 แอป — ไม่มี `style=`, hex/rgb หรือสี palette ตรง ๆ;
      ค่า arbitrary ที่เหลือเป็น `ring-[3px]` ตาม shadcn, `aspect-[…]` และ grid template. แก้: ปุ่มยืนยันใน AlertDialog 8 จุด
      ก๊อป `bg-destructive text-white` เอง → `variant="destructive"` (ได้ dark mode + focus ring ของ variant ด้วย))
- [x] ทุก data view มี loading (skeleton), error (พร้อมปุ่มลองใหม่) และ empty state
      (2026-12-03, branch `fix/ui-audit-data-states`: ไล่ทุก component ที่เรียก query hook ใน 2 แอป — ที่ไม่มี state เอง
      คือ `useMe` หลัง `RequireAuth` และส่วนเสริมที่ซ่อนตัวเองได้ (แต้มใน `/book`, trip ideas). แก้: ตัวกรองโรงแรมใน
      web-admin (dashboard, การจอง, รีวิว, ข้อความ) โหลดไม่สำเร็จแล้วเงียบ เหลือแค่ "ทุกโรงแรม" → แสดง error + ปุ่มลองใหม่)
- [x] ฟอร์ม: error ราย field จาก server แสดงถูกที่, ปุ่มกันกดซ้ำตอนส่ง และข้อความภาษาไทยครบใน web-admin
      (2026-12-03, branch `fix/ui-audit-forms-a11y`: ทุกฟอร์มใช้ `thaiResolver` + `applyServerFieldErrors` และปิดปุ่มตอน pending
      (ฟอร์มหน้าเต็มผ่าน `FormHeader`); เทียบข้อความ error ทุกอันจาก API + `@booking/shared` กับ `toThai` — ที่ยังไม่แปลเป็นของ
      ฝั่งลูกค้า/env/webhook ที่ admin ไม่เห็น และ 429 แปลจาก status. ไม่ต้องแก้โค้ด)
- [x] Accessibility: label ของ input, focus ring, ใช้ keyboard ได้ทั้ง dialog/menu/date picker และ contrast ผ่าน WCAG AA
      (2026-12-03, branch `fix/ui-audit-forms-a11y`: axe-core (`agent-browser a11y`, WCAG 2.1 A/AA) ทุกหน้าของทั้ง 2 แอป —
      web ผ่านหมด; date picker ใช้ keyboard ได้ครบ (Tab เข้าตาราง, ลูกศร, Enter, Escape คืน focus). แก้: tab ที่ไม่ได้เลือก
      contrast 4.44:1 → `text-foreground/70`, select แถวต่อหน้าไม่มีชื่อ → `aria-labelledby`, กราฟ dashboard `aria-hidden` แต่
      มี element ที่ focus ได้ข้างใน → `accessibilityLayer={false}`)
- [x] Dark mode (ถ้า `DESIGN.md` รองรับ) และไม่มี horizontal scroll บนมือถือ
      (2026-12-03, branch `fix/ui-audit-dark-consistency`: มี token `.dark` แต่ยังไม่มีอะไรเปิดใช้ (ไม่มีปุ่มสลับ/`prefers-color-scheme`)
      — บังคับ `.dark` ในเบราว์เซอร์แล้วรัน axe contrast ทุกหน้าหลักของทั้ง 2 แอป ผ่านหมด, แอปไม่มี `dark:` override เอง;
      horizontal scroll ตรวจแล้วในรายการหน้าด้านบน. ปุ่มสลับธีมจริงต้องใช้ dependency (`next-themes`) — ต้องถามก่อน)
- [x] ความสม่ำเสมอระหว่างหน้า: header ของฟอร์ม, ตำแหน่งปุ่ม, รูปแบบวันที่/ราคา และ badge สถานะ
      (2026-12-03: ฟอร์มหน้าเต็มใน web-admin ใช้ `FormHeader` ทั้งหมด, ปุ่มใน dialog อยู่ footer; วันที่ทุกที่เป็น `th-TH` (พ.ศ.),
      ราคาผ่าน `formatMoney`; label สถานะอยู่ที่เดียวต่อแอป (`booking-status-badge` / `booking-badges`). แก้: เวลาในการ์ด
      ติดต่อทีมงาน (web) ใช้ time zone ของเบราว์เซอร์ → `BOOKING_TZ` เหมือนวันที่อื่นทั้งหมด)
- [x] จดผลการตรวจและสิ่งที่แก้ไว้ในส่วนนี้ (ตรวจในเบราว์เซอร์แล้ว + วันที่) แบบเดียวกับ Phase 6
  - [x] **web หน้าสาธารณะ** (2026-12-03, branch `fix/ui-audit-web-public`, agent-browser + `/_next/mcp`): `/`, `/hotels`
        (+ `?city=`), หน้าโรงแรมทุกแห่ง, `/deals`, `/destinations`, `/help`, `/login`, `/register`, `/forgot-password`,
        `/reset-password` และหน้าที่ต้อง login (`/wishlist`, `/rewards`, `/account` → ฟอร์ม login) ที่ 375/768/1280px —
        ไม่มี horizontal scroll, ไม่มี error ใน console / `get_errors`. แก้: warning LCP เตือนผิดในหน้าโรงแรม (thumbnail
        lazy ใช้ `src` เดียวกับรูปหลัก → thumbnail eager), banner หน้าแรกยังเขียน "กำลังมาเร็ว ๆ นี้" ทั้งที่ดีล/แต้มเปิดแล้ว,
        ลบป้าย `soon` ที่ค้างในหน้าบัญชี, รูปหลักในหน้าโรงแรม (น้อยกว่า 5 รูป) เป็น 2:1 บน md+ แทน 16:9 ที่สูง 630px
  - [x] **web หน้าที่ต้อง login** (2026-12-03, branch `fix/ui-audit-web-auth`, agent-browser + `/_next/mcp`): `/account`,
        `/account/security`, `/account/bookings`, `/account/bookings/[code]` (+ การ์ดชำระเงิน, ติดต่อทีมงาน), `/wishlist`,
        `/wishlist/[id]`, `/rewards`, `/book` ที่ 375/768/1280px — ไม่มี horizontal scroll, ไม่มี error ใน console / `get_errors`.
        แก้: header ที่ 768px ล้น (ซ่อนข้อความ "การจองของฉัน"/"ออกจากระบบ" ต่ำกว่า lg, ชื่อผู้ใช้ต่ำกว่า xl),
        `/book` บนมือถือแสดงสรุปราคาก่อนปุ่มกันห้อง + รูปปก eager, warning LCP ในหน้า wishlist (การ์ดแถวแรก eager),
        ปุ่มปิด dialog เป็นภาษาไทย ("ปิด")
  - [x] **web-admin** (2026-12-03, branch `fix/ui-audit-web-admin`, agent-browser + `/_next/mcp`): login, dashboard,
        `/account`, hotels (+ new, detail), room types (+ new, detail: rooms, rates), bookings (+ detail), reviews,
        support, staff (+ new, detail), amenities (+ new, detail) ที่ 375/768/1280px — ไม่มี horizontal scroll (ตารางเลื่อนใน
        card), ไม่มี error ใหม่ใน console (มีแค่ warning instant navigation จาก `RequireAuth` ที่ตัดสินใจไม่แก้แล้ว).
        แก้: การจองใน seed `BKSEED01` มี 0/1 ซึ่งไม่ตรง `BOOKING_CODE_PATTERN` → API ตอบ 400 และเปิดหน้ารายละเอียดไม่ได้
        (เปลี่ยนเป็น `BKSEEDAA`), เมนูมือถือปิดด้วย Escape ไม่ได้ (ตอนนี้ปิดได้และคืน focus ให้ปุ่มเมนู)

**เสร็จเมื่อ:** ทุกหน้าในรายการผ่านทุกข้อ, console ไม่มี error/warning ใหม่ และ lint/typecheck ผ่าน

## Phase 10 — Hardening และ deployment

**Skills:**
- `prisma-cli`: `migrate deploy` ใน CI และ migration สำหรับ CHECK constraints
- `prisma-orm-setup`: เชื่อมต่อ managed Postgres
- `security-review`: ตรวจทั้งระบบ
- performance ของ `apps/web`:
  - `next-bundle-optimizer`
  - `next-cache-components-adoption` → `next-cache-components-optimizer`
  - `next-partial-prefetching-adoption` → `next-partial-prefetching-optimizer`

- [x] ส่งอีเมลจริงสำหรับลืมรหัสผ่าน: Resend (ผู้ใช้เลือก 2026-12-04, branch `feat/email-resend`) — `MAIL_PROVIDER=resend`
      ดูรายการด้านล่าง "อีเมลแจ้งเตือน"
- [ ] Rate limit ต่อบัญชี (Phase 8) ใช้ memory store: ย้ายไป store ที่แชร์กันได้ถ้ามีหลาย instance
- [x] CI: lint, typecheck, test, build และ `prisma migrate deploy` + `db:check` บน Postgres ชั่วคราว (branch `feat/ci`: `.github/workflows/ci.yml`, service postgres:18-alpine ที่พอร์ต 5433, Node 24; glob ของ `npm test` ใส่ quote แล้วเพื่อให้ Linux หา test ครบ)
- [x] DB CHECKs:
  - `base_price`, `price`, `total_amount`, `amount` ต้อง ≥ 0
  - `capacity` ต้อง ≥ 1
  - `currency` ต้องเป็นตัวอักษรพิมพ์ใหญ่ 3 ตัว (`hotels`, `bookings`, `payments`)
  - (branch `feat/db-checks`: migration `money_checks` + เคสใน `prisma/checks/constraints.sql`)
- [x] Seed ต้องไม่ยอมรันเมื่อ `NODE_ENV=production` (branch `feat/seed-prod-guard`: exit 1 ก่อนต่อ DB)
- [x] Background job: เปลี่ยน hold ที่ PENDING และเลย `expiresAt` แล้วเป็น `EXPIRED` และลบ session / password-reset token ที่หมดอายุ
      (branch `feat/expire-holds`: `services/maintenance.service.ts` + `lib/interval-job.ts` แบบ in-process `setInterval` ไม่เพิ่ม dependency;
      `MAINTENANCE_INTERVAL_MS` ค่าเริ่มต้น 60000, 0 = ปิด; idempotent จึงรันหลาย instance พร้อมกันได้)
- [x] Security headers, request logging, rate limiting และจำกัดขนาด input (branch `feat/http-hardening`, ไม่เพิ่ม dependency):
  - `securityHeaders`: nosniff, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, CSP `default-src 'none'`, COOP;
    HSTS เฉพาะ production; ปิด `X-Powered-By`
  - `requestLogger`: `X-Request-Id` ทุก response + log 1 บรรทัด (method, path ไม่มี query, status, ms, id); error 500 log id ด้วย
  - `apiLimiter`: ต่อ IP ทุก `/api/*` (300 / นาที, ไม่รวม Stripe webhook) — production ต้องตั้ง `TRUST_PROXY` ให้ถูก
    ไม่งั้นผู้ใช้ทุกคนจะนับเป็น IP ของ proxy
  - JSON body จำกัด 100kb (413); id params ใน `@booking/shared` ≤ 64 ตัวอักษร, email ≤ 254
- [x] อัปโหลดรูปไป object storage: Supabase Storage (ผู้ใช้เลือก 2026-12-03, branch `feat/supabase-storage`) —
      `STORAGE_PROVIDER=supabase` + `SUPABASE_URL` / `SUPABASE_SECRET_KEY` / `SUPABASE_STORAGE_BUCKET` (bucket แบบ public);
      เรียก REST API ด้วย fetch จึงไม่ต้องเพิ่ม dependency; `local` ยังเป็นค่าเริ่มต้นสำหรับ dev และ test; web `next.config`
      อนุญาต `*.supabase.co/storage/v1/object/public/**`. ลองกับโปรเจกต์ Supabase จริงแล้ว (2026-12-03): อัปโหลดผ่าน API ได้ 201,
      URL สาธารณะเปิดได้ และ `/_next/image` ของ web แสดงได้ — แก้ `images` ใน `next.config` แล้วต้องรีสตาร์ท `next dev` เอง
- [x] จัดการรูปใน storage (เรื่องที่ต้องตัดสินใจ #9):
  - [x] เก็บกวาดรูปที่อัปโหลดแต่ไม่ถูกใช้ (branch `feat/orphan-image-cleanup`) — web-admin อัปโหลดทันทีที่เลือกไฟล์ (ก่อนกดบันทึก)
        จึงมีไฟล์ค้างเมื่อ: ยกเลิกฟอร์ม, ลบรูปออกจากรายการ, ลบประเภทห้อง, เปลี่ยนรูปใหม่. `image-cleanup.service.ts`
        `deleteOrphanImages` (job แยกทุก `IMAGE_CLEANUP_INTERVAL_MS`, ค่าเริ่มต้น 1 ชม.) list ไฟล์ทั้งหมดแล้วลบไฟล์ที่เก่ากว่า 24 ชม.
        และไม่มี URL อยู่ใน `HotelImage` / `RoomTypeImage` (24 ชม. กันลบรูปของฟอร์มที่กรอกค้างอยู่); เทียบ URL ด้วย path เท่านั้น
        (`keyOf`) ไม่สน host; ใช้ได้ทั้ง `local` และ `supabase` (`list` / `remove` ผ่าน REST); ไม่เปลี่ยน schema / ไม่เพิ่ม
        dependency. ลองกับ bucket dev จริงแล้ว (2026-12-04): list แยก in-use ถูกต้อง, remove ลบได้. ถ้าภายหลังมีตารางอื่นเก็บ URL รูป
        ต้องเพิ่มใน `deleteOrphanImages` ด้วย ไม่งั้นรูปจะถูกลบ
  - [x] แยก environment (ผู้ใช้เลือก 2026-12-04, best practice): หนึ่ง Supabase project ต่อ env (key + ฐานข้อมูลแยกกัน) —
        dev = project ที่มีอยู่ (`STORAGE_PROVIDER=supabase` บนเครื่อง dev; test ยังใช้ `local`); staging และ production ยังไม่มี
        สร้างคนละ project ตอน deploy (ข้อ #12). bucket ชื่อเดียวกันทุก env: `images` (Public); แยก bucket ตามสิทธิ์การเข้าถึง
        ไม่ใช่ตามประเภทไฟล์ (ไฟล์ส่วนตัวในอนาคต เช่นรูปพนักงาน → bucket private แยก). ตั้ง allowed MIME types
        (`image/jpeg, image/png, image/webp`) + ขนาด 5MB ที่ bucket ใน dashboard ด้วย
  - [x] แยกโฟลเดอร์ตาม feature แทนตามเดือน: `hotels/<uuid>.png`, `room-types/<uuid>.png` — `?folder=` บน
        `POST /api/admin/uploads/images` (บังคับ, `IMAGE_FOLDERS` ใน `@booking/shared`); `local` ก็ใช้โฟลเดอร์เดียวกันใน `uploads/`;
        รูปเก่าที่ root ใช้ได้ต่อ
  - [x] ใช้เฉพาะรูปที่อัปโหลดขึ้น Supabase (ผู้ใช้ตัดสิน 2026-12-04, branch `feat/supabase-only-images`): seed ไม่สร้างรูป
        (เลิกใช้ picsum.photos — โรงแรม / ห้องที่ seed ใหม่ไม่มีรูปจนกว่าจะอัปโหลดใน web-admin); ฟอร์ม web-admin เหลือแค่อัปโหลด
        (เอาช่อง URL ออก); API ตอบ 400 "Images must be uploaded, not linked" ถ้ารูปของโรงแรม / ประเภทห้องไม่ได้อยู่ใน storage
        (`assertStoredImages`; URL ที่แถวมีอยู่แล้วยังผ่าน เพื่อไม่ให้รูปเก่าบล็อกการแก้ฟอร์ม); web `next.config` อนุญาตแค่
        `*.supabase.co`. `local` เหลือไว้สำหรับ test / CI เท่านั้น. รูป seed เดิมใน DB dev ย้ายเข้า Supabase แล้ว (script ครั้งเดียว
        ไม่ได้ merge)
- [x] อีเมลแจ้งเตือน (ผู้ใช้เลือก Resend 2026-12-04, branch `feat/email-resend`): `ResendMailer` เรียก REST API ด้วย fetch
      (ไม่เพิ่ม dependency); `MAIL_PROVIDER` = `console` (ค่าเริ่มต้น / test) | `resend` + `RESEND_API_KEY` + `MAIL_FROM`.
      ส่ง 3 แบบ ถึง `guestEmail` เป็นภาษาไทย: ลืมรหัสผ่าน (เดิม — ส่งไม่สำเร็จก็ยังตอบ 204 ไม่ให้รู้ว่ามีบัญชี), ยืนยันการจอง
      (จาก `settlePayment` ครั้งเดียวต่อการจอง แม้ webhook กับ sync แข่งกัน), ยกเลิกการจอง (ลูกค้าหรือแอดมิน เฉพาะที่จ่ายเงินแล้ว
      บอกว่าคืนเงินแล้วหรือกำลังคืน; ไม่ใส่เหตุผลของแอดมินเพราะเป็นข้อมูลภายใน). ส่งไม่สำเร็จ = log รหัสการจอง + เหตุผล
      ไม่ทำให้การจ่ายเงิน / ยกเลิกล้ม; ไม่มีการส่งซ้ำอัตโนมัติ
  - [ ] ยืนยันโดเมนใน Resend + ตั้ง `MAIL_FROM` (ต้องทำเองใน dashboard ก่อนส่งถึงลูกค้าจริง)
- [ ] Deployment:
  - [x] Docker image ของ api (branch `feat/api-dockerfile`): `apps/api/Dockerfile` (build จาก root), tsup รวมทุก dependency
    ไว้ใน `dist/` → runtime ไม่มี `node_modules` (~190MB, user `node`, HEALTHCHECK `/api/health`); target `migrate` =
    `prisma migrate deploy`; ตั้ง `STORAGE_PROVIDER=supabase` (ไม่งั้น `uploads/` ต้อง mount volume); CI build image ทุก PR
  - hosting สำหรับ web และ web-admin
  - managed Postgres ที่รองรับ `btree_gist`
- [ ] Payments live mode:
  - [x] reconciliation ของ payment ที่ SUCCEEDED บน booking ที่ CANCELLED/EXPIRED (refund ล้มเหลวตอนยกเลิก) — branch
        `feat/refund-reconciliation`: `retryStrandedRefunds` ใน `payment.service` รันใน maintenance job หลัง expire holds;
        เฉพาะ booking ที่ไม่ถูกแตะมาเกิน 10 นาที (ไม่ชนกับ refund ของ request ยกเลิกเอง), ใช้ idempotency key เดิม
        `refund-<paymentId>` จึง refund ไม่ซ้ำ, ล้มเหลวอีกก็ log แล้วลองรอบหน้า
  - [ ] รองรับ refund ที่ยัง `pending` / ล้มเหลวทีหลัง (webhook `refund.updated` / `refund.failed`) ⚠️ ต้องเพิ่มสถานะใน
        `PaymentStatus` (เปลี่ยน response shape) ต้องถามก่อน — ตอนนี้ refund ที่ Stripe รับแล้วถือว่า REFUNDED ทันที
  - [ ] ตั้งค่าบัญชี/keys จริง
- [x] i18n ไทย/อังกฤษสำหรับ `apps/web` (branch `feat/web-i18n`, 2026-12-05): next-intl, URL `/th` `/en` (ค่าเริ่มต้น th),
      ปุ่มสลับภาษาใน header, ข้อความแยกไฟล์ตาม namespace ใน `messages/en|th`, วันที่/ราคา/ปฏิทิน/Stripe ตามภาษา;
      web-admin + อีเมลยังเป็นภาษาไทย, ข้อมูลจาก DB (ชื่อโรงแรม/ห้อง/ดีล) แสดงตามที่บันทึกไว้

## Phase 11 — ฟีเจอร์ลูกค้าเพิ่มเติม (ref: Booking.com, Airbnb, Expedia)

เป้าหมาย: เติมฟีเจอร์ที่เว็บจองโรงแรมชั้นนำมี แต่เรายังไม่มี (PR #35–#39) หน้า placeholder (`ComingSoon`
ใน `apps/web/src/components/coming-soon.tsx`) ถูกแทนด้วยหน้าจริงทั้งหมดและลบไฟล์ไปแล้ว
ทุกข้อทำตามลำดับใน CLAUDE.md
(schema → shared → service → controller → route + tests → FE) และผ่าน `superpowers:brainstorming` ก่อน

| # | ฟีเจอร์ | ref | หน้า placeholder | หมายเหตุ |
| --- | --- | --- | --- | --- |
| 11.1 ✅ | ตัวกรอง + เรียงลำดับผลค้นหา (ช่วงราคา, คะแนนรีวิว, สิ่งอำนวยความสะดวก, เรียงตามราคา/คะแนน) | Booking.com | `FilterPanel` ใน `/hotels` | ✅ branch `feat/search-filters`: `minPrice`/`maxPrice`/`minRating`/`amenities`/`sort` ใน URL; กรอง/เรียงตามราคาคำนวณทุกโรงแรมที่ตรงแล้วแบ่งหน้าใน memory; `GET /api/amenities` (public); ยังไม่ได้ตรวจในเบราว์เซอร์ |
| 11.2 ✅ | รายการโปรด (wishlist) หลายลิสต์ + ปุ่มหัวใจบนการ์ดและหน้าโรงแรม | Airbnb | `/wishlist` | ✅ branch `feat/wishlist`: ตาราง `Wishlist`/`WishlistItem`, `/api/wishlists` (สูงสุด 20 ลิสต์ × 200 โรงแรม), หัวใจอยู่นอก `<Link>` เปิด dialog เลือกลิสต์; ยังไม่ได้ตรวจในเบราว์เซอร์ |
| 11.3 ✅ | หน้าจุดหมายปลายทาง: รวมเมือง + จำนวนโรงแรม + ราคาเริ่มต้น, ไอเดียทริปตามธีม | Expedia / Booking.com | `/destinations` | ✅ branch `feat/destinations`: `GET /api/destinations` (หน้าแรกใช้ด้วย แทนการสรุปจากหน้าแรกของผลค้นหา); ธีม = ทางลัดไปตัวกรอง 11.1; ยังไม่ได้ตรวจในเบราว์เซอร์ |
| 11.4 | ค้นหาบนแผนที่ (map view) | Airbnb / Booking.com | (อยู่ใน 11.3 และ `FilterPanel`) | ต้องเพิ่ม lat/lng ใน `Hotel` + ไลบรารีแผนที่ ⚠️ dependency ใหม่ ต้องถามก่อน |
| 11.5 ✅ | ดีลพิเศษ: early bird, last minute, ส่วนลดพักหลายคืน, โค้ดส่วนลด | Booking.com / Agoda | `/deals` | ✅ branch `feat/phase-11-rest`: ตาราง `Promotion` (ต่อโรงแรม, % 1–90, เงื่อนไข minNights / minDaysAhead / maxDaysAhead / code / ช่วงวันจอง); `quoteStays` เลือกดีลที่ลดมากสุด 1 ดีล (ไม่ซ้อน) → `subtotal`/`discount`/`total`; booking เก็บ `discountAmount`/`discountLabel`; `GET /api/deals`, `?promoCode=` บน availability + `promoCode` ตอนจอง; admin จัดการที่การ์ด "โปรโมชัน" ในหน้าโรงแรม |
| 11.6 ✅ | สมาชิกรางวัล: แต้มจากการเข้าพักที่ COMPLETED, ระดับสมาชิก, ใช้แต้มเป็นส่วนลด | Booking.com Genius / Expedia One Key | `/rewards` | ✅ branch `feat/phase-11-rest`: `Booking.pointsEarned` เขียนใน updateMany เดียวกับ COMPLETED ตอน check-out; `Booking.pointsRedeemed` (1 แต้ม = ฿1, ≥ 100, ≤ 50% ของราคาหลังดีล); ยอดคงเหลือคำนวณจาก booking ที่ยังกันห้อง/COMPLETED จึงคืนแต้มเองเมื่อยกเลิก/หมดเวลา (ไม่มีตาราง ledger); ระดับ MEMBER/SILVER 500/GOLD 2000 แต้มสะสม; `GET /api/rewards/me` |
| 11.7 ✅ | ศูนย์ช่วยเหลือ: FAQ ค้นหาได้, ติดต่อทีมงานจากหน้าการจอง | ทั้งสามเว็บ | `/help` (มีหัวข้อนโยบายยกเลิก + การชำระเงินที่ถูกต้องแล้ว) | ✅ branch `feat/phase-11-rest`: FAQ แบบ static ค้นหาฝั่ง client (ตัวเลขจาก `@booking/shared`, anchor `#cancellation`/`#payment` เดิม); ตาราง `SupportRequest` — ลูกค้าส่งจากหน้าการจอง (`/api/bookings/:code/support-requests`, เปิดค้างได้ 3 ต่อการจอง), staff ตอบครั้งเดียว = ปิดเรื่อง (`/api/admin/support-requests`, เห็นเฉพาะโรงแรมตัวเอง); web-admin `/support`; ลบ `ComingSoon` แล้ว |
| 11.8 ✅ | ความปลอดภัยของบัญชี: แก้โปรไฟล์, เปลี่ยนรหัสผ่าน, ลืมรหัสผ่าน | ทั้งสามเว็บ | `/account/security` | ✅ โปรไฟล์ + เปลี่ยนรหัสผ่านมาจาก Phase 8; ลืมรหัสผ่าน (branch `feat/phase-11-rest`): ตาราง `PasswordResetToken` (เก็บแค่ hash, ใช้ครั้งเดียว, 30 นาที, ขอใหม่ = ลบอันเก่า), `POST /api/auth/forgot-password` (ตอบ 204 เสมอ, เฉพาะ CUSTOMER ที่ active, rate limit ต่อ IP + ต่ออีเมล) และ `/reset-password` (ลบ session ทั้งหมด); `lib/mailer.ts` มีแค่ `ConsoleMailer` (production ไม่ log ลิงก์) — ผู้ให้บริการอีเมลจริงยังอยู่ Phase 10; หน้า `/forgot-password`, `/reset-password` + ลิงก์ในหน้า login |
| 11.9 ✅ | Lightbox ดูรูปเต็มจอ (คีย์บอร์ด ← →) แทน "ดูรูปทั้งหมด" แบบกางลง | Airbnb | `HotelGallery` | ✅ branch `feat/gallery-lightbox`: `PhotoLightbox` (dialog จาก `packages/ui`), ← → / swipe / thumbnail, Esc ปิดแล้วคืน focus; ยังไม่ได้ตรวจในเบราว์เซอร์ |

**เสร็จเมื่อ:** ไม่มีหน้า `ComingSoon` เหลือ และทุกฟีเจอร์มี test ฝั่ง API + loading/error/empty states ฝั่ง FE

---

## เรื่องที่ต้องตัดสินใจ

| # | เรื่อง | ต้องรู้ก่อน |
| --- | --- | --- |
| 1 | เปลี่ยน response shape เป็น `{ data }` / `{ error }` (กระทบ FE ทั้งสองแอป) | Phase 1 — ✅ ตัดสินแล้ว: ใช้ { data }/{ error } ทุก endpoint + axios |
| 2 | เพิ่ม dependency สำหรับ HTTP tests (เช่น supertest) | Phase 1 — ✅ ตัดสินแล้ว: supertest |
| 3 | Session cookie หรือ JWT | Phase 2 — ✅ ตัดสินแล้ว: session cookie + ตาราง Session (แยก sid / admin_sid) |
| 4 | เวลา hold รอจ่ายเงิน (ค่าเริ่มต้น 15 นาที) และจำนวนคืนสูงสุด (ค่าเริ่มต้น 30 คืน) | Phase 4 — จำนวนคืนสูงสุด ✅ ยืนยันแล้วใน Phase 3: 30 คืน (`MAX_NIGHTS` ใน `@booking/shared`); เวลา hold ✅ ยืนยันแล้วใน Phase 4: 15 นาที (`HOLD_MINUTES` ใน `@booking/shared`) |
| 5 | นโยบายยกเลิก (ยกเลิกฟรีก่อนเข้าพัก X วัน? คืนเงินบางส่วน?) | Phase 4–5 — ✅ ตัดสินแล้ว: ยกเลิกได้ก่อนวัน check-in (PENDING/CONFIRMED); คืนเงินเต็มจำนวน (Phase 5) |
| 6 | Payment gateway จริง | Phase 5 — ✅ Stripe (Payment Element), บัตรเท่านั้น, THB, test mode; live mode → Phase 10 |
| 7 | เวลา check-in/check-out ของโรงแรม (ต้องเพิ่ม field ใน `Hotel`) | Phase 6 — ✅ `checkInTime`/`checkOutTime` บน Hotel (HH:mm, 14:00/12:00), แสดงอย่างเดียว ไม่บังคับใน booking |
| 8 | ผู้ให้บริการเก็บรูปและส่งอีเมล | Phase 8 (ลืมรหัสผ่าน) หรือ Phase 10 — เก็บรูป ✅ Supabase Storage (2026-12-03); ส่งอีเมล ✅ Resend (2026-12-04) |
| 9 | จัดการรูปใน storage: เก็บกวาดรูปที่ไม่ถูกใช้ / แยก environment / โครงสร้างไฟล์ | Phase 10 (ก่อน deploy) — แยก env ✅ (หนึ่ง Supabase project ต่อ env: dev มีแล้ว, staging/production สร้างตอน deploy; bucket `images` ทุก env) + โฟลเดอร์ตาม feature ✅ + เก็บกวาดรูปที่ไม่ถูกใช้ ✅ (2026-12-04) |
| 10 | ติดตาม refund ที่ยัง `pending` / ล้มเหลวทีหลัง (webhook `refund.updated`) — ต้องเพิ่มค่าใน `PaymentStatus` เช่น `REFUND_PENDING` (เปลี่ยน response shape + badge ใน UI) | Phase 10 (payments live mode) — ยังไม่ตัดสิน |
| 11 | รูปโปรไฟล์พนักงาน (ดูไอเดียด้านล่าง) — ทำหรือไม่ | ไม่ผูกกับ phase — ยังไม่ตัดสิน |
| 12 | Hosting (web, web-admin, api) + managed Postgres (ต้องรองรับ `btree_gist` — Supabase Postgres ใช้ได้) + store ของ rate limit ถ้ารัน API หลาย instance | Phase 10 (deployment) — ยังไม่ตัดสิน; ตัดสินแล้วว่า dev / staging / production ใช้คนละ Supabase project (2026-12-04) |

## ช่องโหว่ที่ค้างมาจาก schema v1

- `Review.userId` / `hotelId` ซ้ำกับข้อมูลใน booking ดังนั้น service ต้องดึงค่าจาก booking เอง → Phase 7
- DB ไม่ได้ตรวจ scope ของ amenity (HOTEL/ROOM) ดังนั้น service ต้องตรวจเอง → ตรวจแล้วทั้ง hotel (6.1) และ room types (6.2) ผ่าน `assertAmenityScope`
- Expired sessions ถูกลบเมื่อมีคนใช้เท่านั้น — ต้องมี job ลบ → ✅ Phase 10 (`maintenance.service`, ลบ session + reset token ที่หมดอายุทุกนาที)
- `User` ไม่มี `isActive` — staff ที่ลาออกแล้วยัง login ได้ → ✅ Phase 8 (`User.isActive`)

## ไอเดียที่ยังไม่จัดเข้า phase

- ~~รายงาน no-show~~ ✅ ทำแล้ว (2026-12-05, branch `feat/booking-no-show`): สถานะใหม่ `NO_SHOW` (migration เพิ่มค่าใน enum
  อย่างเดียว) — ปุ่ม "ไม่มาเข้าพัก" ในหน้าการจองของ web-admin (`POST /api/admin/bookings/:code/no-show`, `canMarkNoShow`)
  ได้เมื่อ CONFIRMED, ยังไม่เช็คอิน และเลยวันเช็คอินแล้ว (วันเช็คอินเองยังรอลูกค้ามาสายได้); ไม่คืนเงิน ไม่ส่งอีเมล; ปล่อยห้อง
  (`bookings_no_overlap` นับแค่ PENDING / CONFIRMED); มีใน audit log; กรองในรายการ / CSV ได้; แต้มที่ใช้แลกถือว่าใช้ไปแล้ว
  ไม่ได้แต้มเพิ่ม; ไม่นับเป็นรายได้ / occupancy ใน dashboard (นับแค่ CONFIRMED / COMPLETED); ลูกค้าเห็นป้าย "ไม่ได้เข้าพัก"
- ~~ส่งออก booking เป็น CSV สำหรับงานบัญชี~~ ✅ ทำแล้ว (2026-12-04, branch `feat/admin-bookings-csv`): ปุ่ม "ส่งออก CSV" ในหน้า
  การจองของ web-admin → `GET /api/admin/bookings/export` ใช้ตัวกรองเดียวกับหน้ารายการ (STAFF เห็นเฉพาะโรงแรมตัวเอง),
  สูงสุด 5000 แถว (เกิน → 400 ให้จำกัดตัวกรอง); UTF-8 + BOM เปิดใน Excel ได้ภาษาไทย; กัน CSV/formula injection;
  `Cache-Control: no-store`
- FE e2e test (เช่น Playwright) สำหรับ flow จอง → จ่าย → ยกเลิก ⚠️ ต้องเพิ่ม dependency ต้องถามก่อน
- รูปโปรไฟล์พนักงาน (ตอนนี้ `User` ไม่มีช่องรูป) ⚠️ ต้องเปลี่ยน schema ต้องถามก่อน — ห้ามใช้ bucket `images` (public) ร่วมกับรูปโรงแรม
  เพราะเป็นข้อมูลส่วนบุคคล (PDPA) และควรเห็นเฉพาะใน back-office:
  - bucket แยกแบบ private เช่น `staff-photos`; API ออก signed URL ที่หมดอายุ (เช่น 1 ชม.) เฉพาะคนที่ login web-admin
    หรือส่งรูปผ่าน API โดยตรวจ session ก่อน
  - เก็บ `photoKey` (ชื่อไฟล์) ใน `User` ไม่ใช่ URL เต็ม เพราะ signed URL เปลี่ยนทุกครั้ง
  - ลบไฟล์จริงใน storage ตอนเปลี่ยนรูป และพิจารณาลบตอนปิดบัญชีพนักงาน
  - `SupabaseStorage` เพิ่ม `remove` + `signedUrl` (fetch แบบเดิม ไม่เพิ่ม dependency)
