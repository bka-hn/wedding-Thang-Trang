/**
 * ============================================================================
 * THIỆP CƯỚI ONLINE — TRẦN VĂN THĂNG & PHẠM THỊ THÙY TRANG (26 - 27.12.2026)
 * ============================================================================
 * - Ảnh cưới đã được tuyển chọn & cắt chuẩn khung trong thư mục "photos/"
 * - Nhạc nền: "music/nhac-cuoi.mp3"
 * - Cá nhân hóa tên khách mời khi gửi link:
 *     https://<domain>/wedding-Thang-Trang/?guest=Anh+Minh
 */
window.WEDDING_CONFIG = {
  // Tiêu đề tab trình duyệt
  pageTitle: "Thiệp Mời Cưới — Trần Văn Thăng & Phạm Thị Thùy Trang · 27.12.2026",

  // Tên Cô dâu - Chú rể
  groomShort: "Thăng",
  brideShort: "Trang",
  groomFull: "Trần Văn Thăng",
  brideFull: "Phạm Thị Thùy Trang",
  coupleDisplay: "Văn Thăng - Thùy Trang",

  // Số điện thoại liên hệ trực tiếp (hiển thị thanh gọi nhanh cuối trang)
  phones: {
    groomLabel: "Chú rể Thăng",
    groomNumber: "0985985498",
    brideLabel: "Cô dâu Trang",
    brideNumber: "0373549031"
  },

  // Gia đình Nhà Trai (từ thiep_cuoi.jpg & địa chỉ cập nhật)
  groomParents: {
    father: "Ông : Trần Văn Tám",
    mother: "Bà : Phạm Thị Ban",
    address: "Xóm 6 - Phú Mỹ - Tiến Thắng - Hà Nội"
  },

  // Gia đình Nhà Gái (từ thiep_cuoi.jpg)
  brideParents: {
    father: "Ông : Phạm Văn Thực",
    mother: "Bà : Lỗ Thị Ngự",
    address: "Xóm 9 - Phú Mỹ - Tiến Thắng - Hà Nội"
  },

  // Thời gian trên bìa & Đồng hồ đếm ngược (Lễ Thành Hôn: Chủ Nhật 27/12/2026 11:30)
  weddingDateIso: "2026-12-27",
  secondaryDateIso: "2026-12-26",
  countdownTargetIso: "2026-12-27T11:30:00+07:00",
  coverPartyTime: "Thứ Bảy - 15 : 00",
  coverPartyDate: "26.12.2026",
  coverCeremonyTime: "Chủ Nhật - 11 : 30",
  coverCeremonyDate: "27.12.2026",
  calendarMonthTitle: "Tháng 12",

  // Chi tiết 4 sự kiện & Link Google Maps chính xác
  events: {
    // 1. Tiệc cưới Nhà Trai
    groomParty: {
      time: "Thứ Bảy - 15 : 00",
      date: "26 . 12 . 2026",
      lunarDate: "Tức Ngày 18 tháng 11 năm Bính Ngọ",
      venue: "TẠI GIA ĐÌNH NHÀ TRAI",
      address: "Xóm 6 - Phú Mỹ - Tiến Thắng - Hà Nội",
      mapUrl: "https://maps.app.goo.gl/cJofxvf6eKtR2kV28"
    },
    // 2. Tiệc cưới Nhà Gái
    brideParty: {
      time: "THỨ BẢY - 15 : 00",
      date: "26 . 12 . 2026",
      lunarDate: "Tức Ngày 18 tháng 11 năm Bính Ngọ",
      venue: "TẠI GIA ĐÌNH NHÀ GÁI",
      address: "Xóm 9 - Phú Mỹ - Tiến Thắng - Hà Nội",
      mapUrl: "https://maps.app.goo.gl/P3KsZ3AsX9EiqfrR7"
    },
    // 3. Lễ Vu Quy (10h30 Chủ Nhật 27/12/2026, tức 19/11 Bính Ngọ)
    vuQuy: {
      time: "Vào Chủ Nhật - 10h30",
      day: "27",
      month: "Tháng 12",
      year: "năm 2026",
      lunarDate: "Tức Ngày 19 tháng 11 năm Bính Ngọ",
      venue: "TẠI GIA ĐÌNH NHÀ GÁI",
      mapUrl: "https://maps.app.goo.gl/P3KsZ3AsX9EiqfrR7"
    },
    // 4. Lễ Thành Hôn (11h30 Chủ Nhật 27/12/2026, tức 19/11 Bính Ngọ)
    thanhHon: {
      time: "Vào Chủ Nhật - 11h30",
      day: "27",
      month: "Tháng 12",
      year: "năm 2026",
      lunarDate: "Tức Ngày 19 tháng 11 năm Bính Ngọ",
      venue: "TẠI GIA ĐÌNH NHÀ TRAI",
      mapUrl: "https://maps.app.goo.gl/cJofxvf6eKtR2kV28"
    }
  },

  // Lời mời & trích dẫn tình yêu
  invitationQuote:
    "Chúng mình sắp bắt đầu một hành trình mới cùng nhau.&nbsp;" +
    "<div>Niềm vui này sẽ trọn vẹn hơn khi có sự hiện diện của bạn.&nbsp;</div>" +
    "<div>Sự hiện diện của Quý vị là niềm vinh hạnh lớn cho gia đình chúng tôi.&nbsp;</div>" +
    "<div>Rất hân hạnh được đón tiếp!</div>",
  closingQuote:
    "Loại bỏ tất cả những lời yêu thương hoa mỹ,&nbsp;" +
    "<div>có lẽ tình yêu thực sự là sự đồng hành trọn đời bên nhau.</div>",

  // Hiệu ứng rơi trên thiệp: "flowers" (cánh hoa đào rơi), "hearts" (trái tim), "snowflakes", "stars", "mix", "none"
  fallingEffect: "flowers",

  // Tự động cuộn kể chuyện nhẹ nhàng (dừng ngay khi khách chạm tay cuộn)
  autoScroll: true,

  // Thông tin ngân hàng trong Hộp Mừng Cưới (ảnh QR thật ở photos/qr-chu-re.png & photos/qr-co-dau.png)
  bankAccounts: {
    groom: {
      bank: "Ngân hàng OCB",
      accountNumber: "0985985498",
      owner: "TRAN VAN THANG"
    },
    bride: {
      bank: "Techcombank",
      accountNumber: "3328 2838 86",
      owner: "PHAM THI THUY TRANG"
    }
  },

  // Hiển thị thẻ chào khách mời cá nhân hóa khi mở link dạng ?guest=Anh+Minh
  showGuestGreetingBadge: true,

  // (Tùy chọn) Dán link Formspree hoặc Google Apps Script Web App để nhận RSVP & Lời chúc thật về Email/Google Sheets
  webhookUrl: ""
};
