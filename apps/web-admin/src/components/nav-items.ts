import {
  Building2,
  CalendarCheck,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@booking/shared";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only these roles see the link (the API enforces access either way). Everyone when omitted. */
  roles?: Role[];
};

export type NavGroup = {
  /** Section heading in the sidebar; the first group has none. */
  label?: string;
  items: NavItem[];
};

/** Sidebar navigation: daily front-desk work first, setup last. Later phases append to a group. */
export const NAV_GROUPS: NavGroup[] = [
  { items: [{ href: "/", label: "ภาพรวม", icon: LayoutDashboard }] },
  {
    label: "งานประจำวัน",
    items: [
      { href: "/bookings", label: "การจอง", icon: CalendarCheck },
      { href: "/support", label: "ข้อความจากลูกค้า", icon: Inbox },
      { href: "/reviews", label: "รีวิว", icon: MessageSquare },
    ],
  },
  {
    label: "ตั้งค่า",
    items: [
      { href: "/hotels", label: "โรงแรม", icon: Building2 },
      { href: "/staff", label: "พนักงาน", icon: Users, roles: ["ADMIN"] },
      { href: "/amenities", label: "สิ่งอำนวยความสะดวก", icon: Sparkles, roles: ["ADMIN"] },
    ],
  },
];
