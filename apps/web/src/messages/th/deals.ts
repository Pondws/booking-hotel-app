import type en from "../en/deals";
import type { Translation } from "../types";

const deals: Translation<typeof en> = {
  types: {
    EARLY_BIRD: "จองล่วงหน้า",
    LAST_MINUTE: "นาทีสุดท้าย",
    LONG_STAY: "พักยาว",
    CODE: "โค้ดส่วนลด",
  },
  conditions: {
    minDaysAhead: "จองก่อนเข้าพัก {days} วันขึ้นไป",
    maxDaysAhead: "เข้าพักภายใน {days} วัน",
    minNights: "พัก {nights} คืนขึ้นไป",
    validUntil: "จองได้ถึง {date}",
    any: "ใช้ได้กับทุกการเข้าพัก",
  },
  loading: "กำลังโหลดดีล",
  error: "โหลดดีลไม่ได้ในขณะนี้",
  retrying: "กำลังลองใหม่…",
  empty: "ยังไม่มีดีลในตอนนี้",
  emptyHint: "แวะกลับมาดูใหม่ หรือค้นหาที่พักในราคาปกติไปก่อน",
  findStays: "ค้นหาที่พัก",
  percentOff: "ลด {percent}%",
  useCode: "ใช้โค้ด <b>{code}</b> ตอนจอง",
  from: "เริ่มต้น",
  regularPrice: "ราคาปกติ",
  perNight: "/ คืน",
};

export default deals;
