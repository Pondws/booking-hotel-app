import type en from "../en/support";
import type { Translation } from "../types";

const support: Translation<typeof en> = {
  topics: {
    CHANGE_BOOKING: "เปลี่ยนแปลงการจอง",
    CANCELLATION: "การยกเลิกและคืนเงิน",
    PAYMENT: "การชำระเงิน",
    SPECIAL_REQUEST: "คำขอพิเศษ",
    OTHER: "เรื่องอื่น ๆ",
  },
  title: "ติดต่อทีมงาน",
  intro: "ทีมงานของโรงแรมจะเห็นการจองนี้และตอบกลับที่นี่ ดู<faq>คำถามที่พบบ่อย</faq>ก่อนได้",
  write: "ส่งข้อความ",
  error: "โหลดข้อความไม่ได้ในขณะนี้",
  empty: "ยังไม่มีข้อความถึงทีมงานสำหรับการจองนี้",
  open: "รอตอบกลับ",
  answered: "ตอบแล้ว",
  reply: "ทีมงานตอบกลับ",
  topic: "เรื่อง",
  message: "ข้อความ",
  placeholder: "เล่ารายละเอียดที่ต้องการให้ทีมงานช่วย",
  sending: "กำลังส่ง…",
  send: "ส่งข้อความ",
};

export default support;
