import type { Locale } from "next-intl";
import {
  HOLD_MINUTES,
  MAX_ACTIVE_HOLDS,
  MAX_NIGHTS,
  POINTS_MAX_SHARE,
  POINTS_MIN_REDEEM,
  REWARD_TIER_RULES,
} from "@booking/shared";

export type FaqItem = { q: string; a: string };
/** `id` is a link target (`/help#cancellation`) — the footer links to some of them, so keep them stable. */
export type FaqSection = { id: string; title: string; items: FaqItem[] };

/**
 * Help-center content, one version per locale (same section ids and order in both). Numbers come from
 * `@booking/shared` so the answers follow the real rules.
 */
const FAQ_TH: FaqSection[] = [
  {
    id: "booking",
    title: "การจอง",
    items: [
      {
        q: "จองห้องพักอย่างไร",
        a: "ค้นหาเมืองและวันที่ เลือกโรงแรมและประเภทห้อง แล้วกดจอง กรอกข้อมูลผู้เข้าพักและชำระเงินด้วยบัตร การจองจะยืนยันทันทีเมื่อชำระสำเร็จ",
      },
      {
        q: "พักได้สูงสุดกี่คืน",
        a: `จองได้ครั้งละไม่เกิน ${MAX_NIGHTS} คืน ถ้าต้องการพักนานกว่านั้นให้แยกเป็นหลายการจอง`,
      },
      {
        q: "ทำไมจองเพิ่มไม่ได้",
        a: `มีการจองที่รอชำระเงินได้พร้อมกันสูงสุด ${MAX_ACTIVE_HOLDS} รายการ ชำระหรือยกเลิกรายการเดิมก่อนแล้วจองใหม่`,
      },
      {
        q: "ดูการจองของฉันได้ที่ไหน",
        a: "ไปที่บัญชีของฉัน → การจองของฉัน จะเห็นสถานะ ราคา และรายละเอียดการเข้าพักทุกการจอง",
      },
    ],
  },
  {
    id: "payment",
    title: "การชำระเงิน",
    items: [
      {
        q: "ต้องชำระเงินภายในเวลาเท่าไร",
        a: `เมื่อกดจอง ระบบจะกันห้องไว้ให้ ${HOLD_MINUTES} นาทีเพื่อชำระเงินด้วยบัตรเครดิต/เดบิตผ่าน Stripe ถ้าไม่ชำระภายในเวลา ห้องจะถูกปล่อยคืน`,
      },
      {
        q: "รองรับการชำระเงินแบบไหน",
        a: "บัตรเครดิตและบัตรเดบิตเท่านั้น ราคาเป็นเงินบาท (THB) รวมภาษีและค่าบริการแล้ว",
      },
      {
        q: "ชำระแล้วแต่สถานะยังไม่เปลี่ยน",
        a: "ระบบรอการยืนยันจากผู้ให้บริการชำระเงิน ปกติใช้เวลาไม่กี่วินาที ถ้าเกิน 10 นาทีให้ติดต่อทีมงานจากหน้าการจอง",
      },
    ],
  },
  {
    id: "cancellation",
    title: "นโยบายการยกเลิก",
    items: [
      {
        q: "ยกเลิกการจองได้ถึงเมื่อไร",
        a: "ยกเลิกได้จนถึงก่อนวันเช็คอิน ถ้าชำระเงินแล้วจะได้รับเงินคืนเต็มจำนวนเข้าบัตรที่ใช้ชำระ",
      },
      {
        q: "เงินคืนเข้าบัญชีเมื่อไร",
        a: "ระบบสั่งคืนเงินทันทีที่ยกเลิก ระยะเวลาที่เงินเข้าบัตรขึ้นกับธนาคารผู้ออกบัตร โดยทั่วไป 5–10 วันทำการ",
      },
      {
        q: "ยกเลิกในวันเช็คอินได้ไหม",
        a: "ยกเลิกเองในวันเช็คอินหรือหลังจากนั้นไม่ได้ ให้ติดต่อทีมงานจากหน้าการจองเพื่อให้โรงแรมพิจารณา",
      },
    ],
  },
  {
    id: "deals",
    title: "ดีลและโค้ดส่วนลด",
    items: [
      {
        q: "ใช้ดีลหลายอันพร้อมกันได้ไหม",
        a: "ใช้ได้ครั้งละ 1 ดีล ระบบเลือกดีลที่ลดมากที่สุดให้อัตโนมัติ รวมถึงโค้ดส่วนลดที่คุณกรอก",
      },
      {
        q: "กรอกโค้ดส่วนลดตรงไหน",
        a: "ในหน้ายืนยันการจอง ช่อง \"โค้ดส่วนลด\" ใต้สรุปราคา ราคาจะคำนวณใหม่ทันที",
      },
    ],
  },
  {
    id: "rewards",
    title: "สมาชิกรางวัล",
    items: [
      {
        q: "ได้แต้มเมื่อไร",
        a: `แต้มเข้าบัญชีหลังเช็คเอาท์ ได้ ${REWARD_TIER_RULES.MEMBER.pointsPer100}–${REWARD_TIER_RULES.GOLD.pointsPer100} แต้มทุก ฿100 ที่ชำระ ตามระดับสมาชิก`,
      },
      {
        q: "ใช้แต้มอย่างไร",
        a: `ในหน้ายืนยันการจอง 1 แต้ม = ฿1 ใช้ครั้งละอย่างน้อย ${POINTS_MIN_REDEEM} แต้ม และไม่เกิน ${POINTS_MAX_SHARE * 100}% ของราคา ถ้ายกเลิกหรือไม่ชำระเงิน แต้มจะคืนเข้าบัญชี`,
      },
    ],
  },
  {
    id: "account",
    title: "บัญชีผู้ใช้",
    items: [
      {
        q: "ลืมรหัสผ่าน",
        a: "กด \"ลืมรหัสผ่าน\" ในหน้าเข้าสู่ระบบ แล้วทำตามลิงก์ที่ส่งไปยังอีเมลของคุณ",
      },
      {
        q: "เปลี่ยนชื่อ เบอร์โทร หรือรหัสผ่าน",
        a: "ไปที่บัญชีของฉัน → โปรไฟล์และความปลอดภัย การเปลี่ยนรหัสผ่านจะออกจากระบบในเครื่องอื่นทั้งหมด",
      },
    ],
  },
];

const FAQ_EN: FaqSection[] = [
  {
    id: "booking",
    title: "Booking",
    items: [
      {
        q: "How do I book a room?",
        a: "Search a city and dates, pick a hotel and room type, then book. Enter the guest details and pay by card — the booking is confirmed as soon as the payment goes through.",
      },
      {
        q: "What's the longest stay I can book?",
        a: `Up to ${MAX_NIGHTS} nights per booking. For a longer stay, split it into several bookings.`,
      },
      {
        q: "Why can't I make another booking?",
        a: `You can have at most ${MAX_ACTIVE_HOLDS} bookings awaiting payment at once. Pay for or cancel one first, then book again.`,
      },
      {
        q: "Where can I see my bookings?",
        a: "Go to My account → My bookings to see the status, price and stay details of every booking.",
      },
    ],
  },
  {
    id: "payment",
    title: "Payments",
    items: [
      {
        q: "How long do I have to pay?",
        a: `When you book, the room is held for ${HOLD_MINUTES} minutes while you pay by credit or debit card through Stripe. If you don't pay in time, the room is released.`,
      },
      {
        q: "Which payment methods are accepted?",
        a: "Credit and debit cards only. Prices are in Thai baht (THB), including taxes and fees.",
      },
      {
        q: "I've paid but the status hasn't changed",
        a: "We're waiting for confirmation from the payment provider, which usually takes a few seconds. If it's been more than 10 minutes, contact the team from the booking page.",
      },
    ],
  },
  {
    id: "cancellation",
    title: "Cancellation policy",
    items: [
      {
        q: "Until when can I cancel?",
        a: "You can cancel any time before the check-in day. If you've paid, you get a full refund to the card you paid with.",
      },
      {
        q: "When will I get my refund?",
        a: "The refund is issued the moment you cancel. How long it takes to reach your card depends on your bank — usually 5–10 business days.",
      },
      {
        q: "Can I cancel on the check-in day?",
        a: "You can't cancel yourself on or after the check-in day. Contact the team from the booking page and the hotel will review it.",
      },
    ],
  },
  {
    id: "deals",
    title: "Deals and promo codes",
    items: [
      {
        q: "Can I combine several deals?",
        a: "One deal per booking. We automatically apply the biggest discount, including any promo code you enter.",
      },
      {
        q: "Where do I enter a promo code?",
        a: "On the booking confirmation page, in the \"Promo code\" box under the price summary. The price updates right away.",
      },
    ],
  },
  {
    id: "rewards",
    title: "Rewards",
    items: [
      {
        q: "When do I earn points?",
        a: `Points arrive after check-out: ${REWARD_TIER_RULES.MEMBER.pointsPer100}–${REWARD_TIER_RULES.GOLD.pointsPer100} points for every ฿100 paid, depending on your tier.`,
      },
      {
        q: "How do I use my points?",
        a: `On the booking confirmation page. 1 point = ฿1; use at least ${POINTS_MIN_REDEEM} points at a time and up to ${POINTS_MAX_SHARE * 100}% of the price. If you cancel or don't pay, the points go back to your account.`,
      },
    ],
  },
  {
    id: "account",
    title: "Your account",
    items: [
      {
        q: "I forgot my password",
        a: "Select \"Forgot password\" on the login page and follow the link we email you.",
      },
      {
        q: "Change my name, phone number or password",
        a: "Go to My account → Profile and security. Changing your password signs you out on every other device.",
      },
    ],
  },
];

export function faqFor(locale: Locale): FaqSection[] {
  return locale === "en" ? FAQ_EN : FAQ_TH;
}

/** Case-insensitive match on question + answer; whitespace-separated words must all match. */
export function searchFaq(sections: FaqSection[], query: string): FaqSection[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return sections;
  return sections
    .map((s) => ({
      ...s,
      items: s.items.filter((item) => {
        const text = `${s.title} ${item.q} ${item.a}`.toLowerCase();
        return words.every((w) => text.includes(w));
      }),
    }))
    .filter((s) => s.items.length > 0);
}
