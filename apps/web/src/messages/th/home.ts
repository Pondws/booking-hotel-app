import type en from "../en/home";
import type { Translation } from "../types";

const home: Translation<typeof en> = {
  heroTitle: "หาที่พักที่ใช่ ในราคาที่เห็นจริง",
  heroEyebrow: "โรงแรมทั่วประเทศไทย",
  heroBody: "ค้นหาตามเมืองและวันที่ ดูห้องว่างและราคารวมทุกคืนก่อนจอง ยกเลิกได้ก่อนวันเช็คอิน",
  videoPause: "หยุดวิดีโอพื้นหลัง",
  videoPlay: "เล่นวิดีโอพื้นหลัง",
  destinationsTitle: "จุดหมายยอดนิยม",
  destinationsSubtitle: "เมืองที่มีโรงแรมให้เลือกมากที่สุด",
  hotelsTitle: "โรงแรมแนะนำ",
  hotelsSubtitle: "ใส่วันที่ในช่องค้นหาเพื่อดูเฉพาะโรงแรมที่มีห้องว่าง",
  dealsTitle: "ดีลพิเศษและแต้มสมาชิกรางวัล",
  dealsBody: "ส่วนลดจองล่วงหน้า ดีลนาทีสุดท้าย และแต้มสะสมจากทุกการเข้าพัก",
  dealsCta: "ดูดีลทั้งหมด",
  whyTitle: "ทำไมต้องจองกับเรา",
  promises: {
    priceTitle: "ราคาจริง ไม่มีบวกเพิ่ม",
    priceBody: "เห็นราคาแต่ละคืนและราคารวมก่อนจอง ราคาที่จ่ายคือราคาที่เห็น",
    cancelTitle: "ยกเลิกได้ก่อนวันเช็คอิน",
    cancelBody: "เปลี่ยนแผนได้ ยกเลิกก่อนวันเข้าพักรับเงินคืนเต็มจำนวน",
    paymentTitle: "ชำระเงินปลอดภัย",
    paymentBody: "ระบบกันห้องให้ {minutes} นาที แล้วชำระด้วยบัตรผ่าน Stripe",
    reviewsTitle: "รีวิวจากผู้เข้าพักจริง",
    reviewsBody: "รีวิวได้เฉพาะคนที่เข้าพักเสร็จแล้วเท่านั้น",
  },
};

export default home;
