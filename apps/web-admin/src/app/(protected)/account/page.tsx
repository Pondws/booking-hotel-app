"use client";

import { ChangePasswordDialog } from "@/features/auth/components/change-password-dialog";
import { ProfileForm } from "@/features/auth/components/profile-card";
import { useMe } from "@/features/auth/hooks";

export default function AccountPage() {
  // RequireAuth (protected layout) already waited for `me`; null only during sign-out
  const { data: me } = useMe();
  return (
    <main className="w-full space-y-6 px-4 py-8">
      {me && (
        <ProfileForm
          key={me.id}
          user={me}
          actions={<ChangePasswordDialog />}
          heading={
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight">บัญชีของฉัน</h1>
              <p className="text-sm text-muted-foreground">แก้ไขข้อมูลส่วนตัวและเปลี่ยนรหัสผ่าน</p>
            </div>
          }
        />
      )}
    </main>
  );
}
