import type { FieldValues, Resolver } from "react-hook-form";

/**
 * `@booking/shared` schemas and the API speak English. On the Thai site (lib/form-errors.ts useFormErrors)
 * known messages are translated here; anything unknown falls back to the original.
 */
const EXACT: Record<string, string> = {
  // @booking/shared validation
  "Name is required": "กรุณากรอกชื่อ",
  "Password is required": "กรุณากรอกรหัสผ่าน",
  "Password must be at least 8 characters": "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร",
  "At least 1 guest": "อย่างน้อย 1 คน",
  "Enter 1 to 20 guests": "กรอกจำนวนผู้เข้าพัก 1–20 คน",
  "Check-in can't be in the past": "วันเช็คอินต้องไม่เป็นวันที่ผ่านมาแล้ว",
  "Check-out must be after check-in": "วันเช็คเอาท์ต้องอยู่หลังวันเช็คอิน",
  "Choose both check-in and check-out": "กรุณาเลือกทั้งวันเช็คอินและวันเช็คเอาท์",
  "Pick a rating": "กรุณาให้คะแนน",
  "Passwords don't match": "รหัสผ่านไม่ตรงกัน",
  "Use 3–30 letters or digits": "กรอกโค้ด 3–30 ตัว ใช้ตัวอักษรภาษาอังกฤษหรือตัวเลข",
  // API
  "This code can't be used for this stay": "ใช้โค้ดนี้กับการเข้าพักนี้ไม่ได้",
  "You don't have enough points": "แต้มของคุณไม่พอ",
  "Write at least 10 characters": "เขียนอย่างน้อย 10 ตัวอักษร",
  "This reset link is invalid or has expired": "ลิงก์ตั้งรหัสผ่านใหม่ไม่ถูกต้องหรือหมดอายุแล้ว ขอลิงก์ใหม่อีกครั้ง",
  "You already have 3 open requests for this booking": "มีข้อความที่รอตอบกลับสำหรับการจองนี้ครบ 3 รายการแล้ว",
  "Your points were just used on another booking": "แต้มของคุณเพิ่งถูกใช้กับการจองอื่น",
  "Authentication required": "กรุณาเข้าสู่ระบบ",
  "Invalid email or password": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  "Email already registered": "อีเมลนี้มีบัญชีอยู่แล้ว",
  "Current password is incorrect": "รหัสผ่านปัจจุบันไม่ถูกต้อง",
  "This account has no password yet":
    "บัญชีนี้สมัครด้วย Google และยังไม่มีรหัสผ่าน ตั้งรหัสผ่านได้ที่หน้า “ลืมรหัสผ่าน”",
  "Hotel not found": "ไม่พบโรงแรม",
  "Room type not found": "ไม่พบประเภทห้อง",
  "Booking not found": "ไม่พบการจอง",
  "Review not found": "ไม่พบรีวิว",
  "Wishlist not found": "ไม่พบรายการโปรด",
  "A list with this name already exists": "มีรายการชื่อนี้อยู่แล้ว",
  "Route not found": "ไม่พบปลายทางที่ร้องขอ",
  "Resource not found": "ไม่พบข้อมูล",
  "Resource already exists": "มีข้อมูลนี้อยู่แล้ว",
  "Validation failed": "ข้อมูลไม่ถูกต้อง",
  "Malformed JSON body": "คำขอไม่ถูกต้อง",
  "Invalid request body": "คำขอไม่ถูกต้อง",
  "Internal server error": "เซิร์ฟเวอร์ขัดข้อง กรุณาลองใหม่อีกครั้ง",
  "Too many attempts, try again later": "พยายามหลายครั้งเกินไป กรุณาลองใหม่ภายหลัง",
  "This booking can't be cancelled": "ยกเลิกการจองนี้ไม่ได้แล้ว",
  "This booking can't be paid": "ชำระเงินสำหรับการจองนี้ไม่ได้แล้ว",
  "This room was just booked for these dates": "ห้องนี้เพิ่งถูกจองไปในช่วงวันที่นี้",
  "This booking already has a review": "การจองนี้รีวิวไปแล้ว",
  "Only completed stays can be reviewed": "รีวิวได้เฉพาะการเข้าพักที่เสร็จสิ้นแล้ว",
  // lib/api.ts
  "Cannot reach the server": "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้",
  "Unexpected response from server": "เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง",
};

const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^At most (\d+) characters$/, (m) => `ไม่เกิน ${m[1]} ตัวอักษร`],
  [/^Use at most (\d+) characters$/, (m) => `ไม่เกิน ${m[1]} ตัวอักษร`],
  [/^Stays are limited to (\d+) nights$/, (m) => `เข้าพักได้ไม่เกิน ${m[1]} คืน`],
  [/^You can have at most (\d+) lists$/, (m) => `สร้างรายการโปรดได้สูงสุด ${m[1]} รายการ`],
  [/^A list can hold at most (\d+) hotels$/, (m) => `หนึ่งรายการเก็บที่พักได้สูงสุด ${m[1]} แห่ง`],
  [/^You have (\d+) bookings waiting for payment$/, (m) => `คุณมีการจองที่รอชำระเงินอยู่ ${m[1]} รายการแล้ว`],
  [/^Request failed with status (\d+)$/, (m) => `คำขอล้มเหลว (สถานะ ${m[1]})`],
];

/** Thai version of a known English message; the message itself otherwise. */
export function toThai(message: string): string {
  const exact = EXACT[message];
  if (exact !== undefined) return exact;
  for (const [pattern, render] of PATTERNS) {
    const match = message.match(pattern);
    if (match) return render(match);
  }
  return message;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function translateErrors(node: unknown, translate: (message: string) => string): void {
  if (!isRecord(node)) return;
  for (const [key, value] of Object.entries(node)) {
    if (key === "ref") continue; // DOM element
    if (key === "message" && typeof value === "string") node[key] = translate(value);
    else translateErrors(value, translate);
  }
}

/** Wraps a resolver (e.g. `zodResolver(schema)`) so its field messages go through `translate`. */
export function localizedResolver<T extends FieldValues, C, O>(
  resolver: Resolver<T, C, O>,
  translate: (message: string) => string,
): Resolver<T, C, O> {
  return async (values, context, options) => {
    const result = await resolver(values, context, options);
    translateErrors(result.errors, translate);
    return result;
  };
}
