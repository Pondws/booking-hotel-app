import type en from "../en/wishlists";
import type { Translation } from "../types";

const wishlists: Translation<typeof en> = {
  heart: {
    saved: "{hotel} อยู่ในรายการโปรดแล้ว จัดการรายการ",
    save: "บันทึก {hotel} ลงรายการโปรด",
    savedShort: "บันทึกแล้ว",
    saveShort: "บันทึก",
  },
  dialog: {
    title: "บันทึกลงรายการโปรด",
    seeAll: "ดูรายการโปรดทั้งหมด",
    empty: "ยังไม่มีรายการ สร้างรายการแรกด้านล่างได้เลย",
  },
  loading: "กำลังโหลดรายการโปรด",
  error: "โหลดรายการโปรดไม่ได้ในขณะนี้",
  errorShort: "โหลดรายการโปรดไม่ได้",
  retrying: "กำลังลองใหม่…",
  yourLists: "รายการโปรดของคุณ",
  stays: "{count} ที่พัก",
  empty: {
    title: "ยังไม่มีรายการโปรด",
    hint: "กดหัวใจบนโรงแรมที่ถูกใจเพื่อบันทึก หรือสร้างรายการด้านล่างไว้ก่อนก็ได้",
    findStays: "ค้นหาที่พัก",
  },
  create: {
    label: "สร้างรายการใหม่",
    placeholder: "เช่น ทะเลปลายปี",
    placeholderDialog: "เช่น ทริปเชียงใหม่",
    creating: "กำลังสร้าง…",
    submit: "สร้าง",
  },
  detail: {
    back: "รายการโปรดทั้งหมด",
    notFound: "ไม่พบรายการโปรด",
    notFoundHint: "รายการนี้อาจถูกลบไปแล้ว",
    emptyTitle: "ยังไม่มีที่พักในรายการนี้",
    emptyHint: "กดหัวใจบนโรงแรมที่ถูกใจแล้วเลือกรายการนี้",
    staysIn: "ที่พักใน {name}",
    rename: "เปลี่ยนชื่อ",
    renameLabel: "เปลี่ยนชื่อรายการ",
    nameLabel: "ชื่อรายการ",
    saving: "กำลังบันทึก…",
    delete: "ลบรายการ",
    deleteTitle: "ลบ “{name}”?",
    deleteBody: "ที่พัก {count} แห่งในรายการนี้จะถูกเอาออกจากรายการด้วย การจองที่มีอยู่ไม่ได้รับผลกระทบ",
    deleting: "กำลังลบ…",
  },
};

export default wishlists;
