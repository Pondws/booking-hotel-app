-- Money, capacity and currency CHECKs (Phase 10). Prisma can't express CHECKs, so they live only here and in
-- prisma/checks/constraints.sql. Currency is an ISO 4217-style code: three upper-case letters.
ALTER TABLE "room_types"   ADD CONSTRAINT "room_types_base_price_check" CHECK ("base_price" >= 0);
ALTER TABLE "room_types"   ADD CONSTRAINT "room_types_capacity_check"   CHECK ("capacity" >= 1);
ALTER TABLE "rate_periods" ADD CONSTRAINT "rate_periods_price_check"    CHECK ("price" >= 0);
ALTER TABLE "bookings"     ADD CONSTRAINT "bookings_total_amount_check" CHECK ("total_amount" >= 0);
ALTER TABLE "payments"     ADD CONSTRAINT "payments_amount_check"       CHECK ("amount" >= 0);
ALTER TABLE "hotels"       ADD CONSTRAINT "hotels_currency_check"       CHECK ("currency" ~ '^[A-Z]{3}$');
ALTER TABLE "bookings"     ADD CONSTRAINT "bookings_currency_check"     CHECK ("currency" ~ '^[A-Z]{3}$');
ALTER TABLE "payments"     ADD CONSTRAINT "payments_currency_check"     CHECK ("currency" ~ '^[A-Z]{3}$');
