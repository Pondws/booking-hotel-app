import type en from "../en/rewards";
import type { Translation } from "../types";

const rewards: Translation<typeof en> = {
  tiers: { MEMBER: "สมาชิก", SILVER: "ซิลเวอร์", GOLD: "โกลด์" },
  loading: "กำลังโหลดแต้มสะสม",
  error: "โหลดแต้มสะสมไม่ได้ในขณะนี้",
  retrying: "กำลังลองใหม่…",
  tier: "ระดับสมาชิก",
  earnRate: "ได้ {points} แต้มทุก ฿100 ที่ชำระ",
  balance: "แต้มที่ใช้ได้",
  pointValue: "1 แต้ม = ฿1",
  progress: "ความคืบหน้าสู่ระดับถัดไป",
  toNext: "อีก {points} แต้มสู่ระดับ{tier} (สะสมแล้ว {lifetime} แต้ม)",
  topTier: "คุณอยู่ระดับสูงสุดแล้ว (สะสมแล้ว {lifetime} แต้ม)",
  history: "ประวัติแต้ม",
  empty: "ยังไม่มีแต้ม แต้มจะเข้าบัญชีหลังเช็คเอาท์จากการเข้าพักที่ชำระเงินแล้ว",
  findStays: "ค้นหาที่พัก",
  earned: "+{points} แต้ม",
  redeemed: "−{points} แต้ม",
  top: "สูงสุด",
  startsNow: "เริ่มต้นทันทีที่สมัคร",
  reach: "สะสมครบ {points} แต้ม",
  rate: "ได้ {points} แต้มทุก ฿100",
};

export default rewards;
