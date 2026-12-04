// `npm run images:import`: copies hotel / room type images that live outside storage (the seed's picsum.photos
// URLs) into storage and repoints the rows. Skipped with STORAGE_PROVIDER=local. Safe to re-run.
import { env } from "../src/env";
import { prisma } from "../src/lib/prisma";
import { importExternalImages } from "../src/services/image-import.service";

async function main() {
  if (env.STORAGE_PROVIDER !== "supabase") {
    console.log("images:import skipped: STORAGE_PROVIDER is not supabase");
    return;
  }
  const { updated, failed } = await importExternalImages();
  console.log(`images:import: ${updated} image row(s) now in storage, ${failed} URL(s) failed`);
  if (failed > 0) process.exitCode = 1;
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
