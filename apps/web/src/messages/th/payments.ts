import type en from "../en/payments";
import type { Translation } from "../types";

const payments: Translation<typeof en> = {
  title: "การชำระเงิน",
  notConfigured: "ยังไม่ได้ตั้งค่าระบบชำระเงิน",
  pay: "ชำระเงิน {amount}",
  startError: "เริ่มการชำระเงินไม่ได้ในขณะนี้",
  retrying: "กำลังลองใหม่…",
  loadingForm: "กำลังโหลดฟอร์มชำระเงิน",
  confirming: "กำลังยืนยันการชำระเงิน…",
  declined: "ชำระเงินไม่สำเร็จ ลองใช้บัตรใบอื่น",
  slow: "ยังดำเนินการอยู่ ลองรีเฟรชหน้านี้อีกครั้งในอีกสักครู่",
  paying: "กำลังชำระเงิน…",
  testMode: "โหมดทดสอบ — ใช้บัตร 4242 4242 4242 4242 วันหมดอายุในอนาคตและ CVC ใดก็ได้",
};

export default payments;
