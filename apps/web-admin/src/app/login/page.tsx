import { Suspense } from "react";
import { BarChart3, CalendarCheck, Hotel, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/features/auth/components/login-form";

const POINTS = [
  { icon: CalendarCheck, text: "เช็คอิน เช็คเอาท์ ย้ายห้อง และยกเลิกการจองได้จากที่เดียว" },
  { icon: BarChart3, text: "ดูอัตราการเข้าพักและรายได้รายคืนของโรงแรมที่คุณดูแล" },
  { icon: ShieldCheck, text: "สิทธิ์การใช้งานตามบทบาท พนักงานเห็นเฉพาะโรงแรมของตัวเอง" },
];

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-2">
      {/* lg+: brand panel */}
      <aside className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Hotel className="size-5" aria-hidden />
          </span>
          <span className="font-heading text-lg font-semibold text-sidebar-accent-foreground">ระบบจัดการโรงแรม</span>
        </div>
        <div className="max-w-md space-y-8">
          <p className="font-heading text-3xl leading-snug font-semibold text-sidebar-accent-foreground">
            ทุกงานหน้าเคาน์เตอร์และหลังบ้าน ในหน้าจอเดียว
          </p>
          <ul className="space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-sm leading-relaxed">
                <Icon className="mt-0.5 size-5 shrink-0 text-sidebar-primary" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-sidebar-foreground/80">สำหรับพนักงานและผู้ดูแลระบบเท่านั้น</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground lg:hidden">
              <Hotel className="size-5" aria-hidden />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">เข้าสู่ระบบหลังบ้าน</h1>
            <p className="text-sm text-muted-foreground">ใช้บัญชีพนักงานหรือผู้ดูแลระบบของคุณ</p>
          </div>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
