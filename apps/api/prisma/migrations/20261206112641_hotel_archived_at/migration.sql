-- AlterTable
ALTER TABLE "hotels" ADD COLUMN     "archived_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "hotels_archived_at_idx" ON "hotels"("archived_at");
