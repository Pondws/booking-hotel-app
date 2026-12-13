import { AdminOnly } from "@/components/admin-only";
import { StaffCreateForm } from "@/features/staff/components/staff-create-form";

export default function NewStaffPage() {
  return (
    <main className="w-full space-y-4 px-4 py-4 lg:space-y-6 lg:py-8">
      <AdminOnly>
        <StaffCreateForm />
      </AdminOnly>
    </main>
  );
}
