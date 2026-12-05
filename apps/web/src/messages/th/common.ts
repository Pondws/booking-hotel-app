import type en from "../en/common";
import type { Translation } from "../types";

const common: Translation<typeof en> = {
  meta: {
    title: "Booking Hotel — จองโรงแรมราคาจริง ยกเลิกได้ก่อนวันเข้าพัก",
    description: "ค้นหาโรงแรมตามเมืองและวันที่ เห็นห้องว่างและราคารวมจริงก่อนจอง",
  },
  nav: {
    main: "เมนูหลัก",
    mainMobile: "เมนูหลัก (มือถือ)",
    hotels: "ที่พัก",
    destinations: "จุดหมายปลายทาง",
    deals: "ดีลพิเศษ",
    rewards: "สมาชิกรางวัล",
    wishlist: "รายการโปรด",
    findStays: "ค้นหาที่พัก",
    allHotels: "โรงแรมทั้งหมด",
    myAccount: "บัญชีของฉัน",
    myBookings: "การจองของฉัน",
    accountDetails: "ข้อมูลบัญชี",
    help: "ช่วยเหลือ",
    helpCenter: "ศูนย์ช่วยเหลือ",
    cancellationPolicy: "นโยบายการยกเลิก",
    payment: "การชำระเงิน",
  },
  footer: {
    tagline: "ค้นหาโรงแรม เห็นห้องว่างและราคารวมจริงก่อนจอง ยกเลิกได้ก่อนวันเช็คอินและได้เงินคืนเต็มจำนวน",
    securePayment: "ชำระเงินปลอดภัยผ่าน Stripe",
    cards: "รองรับบัตรเครดิต/เดบิต",
    copyright: "© Booking Hotel · โปรเจกต์ฝึกหัด ระบบชำระเงินอยู่ในโหมดทดสอบ",
  },
  userNav: {
    label: "บัญชีผู้ใช้",
    login: "เข้าสู่ระบบ",
    register: "สมัครสมาชิก",
    myBookings: "การจองของฉัน",
    accountOf: "บัญชีของ {name}",
    logout: "ออกจากระบบ",
  },
  language: {
    label: "ภาษา",
    th: "ไทย",
    en: "English",
  },
  pagination: {
    label: "หน้าผลการค้นหา",
    previous: "ก่อนหน้า",
    next: "ถัดไป",
    pageOf: "หน้า {page} จาก {total}",
  },
  units: {
    nights: "{count} คืน",
    guests: "{count} คน",
    reviews: "{count, plural, =0 {ยังไม่มีรีวิว} other {# รีวิว}}",
  },
  rating: {
    excellent: "ยอดเยี่ยม",
    veryGood: "ดีมาก",
    good: "ดี",
    fair: "พอใช้",
    poor: "ควรปรับปรุง",
  },
  health: {
    checking: "กำลังตรวจสอบ API…",
    apiDown: "API ออฟไลน์",
    online: "API + DB ออนไลน์",
    dbDown: "DB ออฟไลน์",
  },
  status: {
    loading: "กำลังโหลด",
    loadingEllipsis: "กำลังโหลด…",
  },
  errors: {
    generic: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
    tooMany: "พยายามหลายครั้งเกินไป กรุณาลองใหม่ภายหลัง",
  },
  actions: {
    retry: "ลองใหม่",
    seeAll: "ดูทั้งหมด",
    cancel: "ยกเลิก",
    close: "ปิด",
    save: "บันทึก",
    back: "ย้อนกลับ",
  },
};

export default common;
