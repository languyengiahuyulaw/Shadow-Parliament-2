// Dữ liệu gốc — Quốc hội bóng tối (Shadow Parliament v3)
window.GAME_DATA = (() => {
  // 14 ghế Bộ trưởng / Trưởng khối lớn quanh bàn chữ U khang trang (như ảnh mẫu)
  const MEMBERS = [
    // Hàng trên (6 ghế)
    { id: 0,  seat: 'top', slot: 0, label: 'Tài chính',  name: 'Trần Minh Quân',   faction: 'Kinh tế',  color: '#e6b84c', skin: '#f3cfb4', hair: '#1d1816', tie: '#d94848', suit: '#263244', glasses: true,  loyalty: 74, scandal: true },
    { id: 1,  seat: 'top', slot: 1, label: 'Công thương', name: 'Lê Hoàng Nam',    faction: 'Kinh tế',  color: '#e6b84c', skin: '#e8bc9c', hair: '#382a22', tie: '#f0b429', suit: '#3a2d24', glasses: false, loyalty: 58, scandal: false },
    { id: 2,  seat: 'top', slot: 2, label: 'Giao thông', name: 'Phạm Quốc Dũng',   faction: 'Kỹ trị',   color: '#58a6ff', skin: '#f1caa9', hair: '#7d7a76', tie: '#4ea1ff', suit: '#2a2e38', glasses: true,  loyalty: 52, scandal: true },
    { id: 3,  seat: 'top', slot: 3, label: 'Quốc phòng', name: 'Vũ Đức Thắng',     faction: 'Bảo thủ',  color: '#e06c75', skin: '#dfa985', hair: '#211b19', tie: '#c93c42', suit: '#28362c', glasses: false, loyalty: 78, scandal: false },
    { id: 4,  seat: 'top', slot: 4, label: 'Nội vụ',     name: 'Nguyễn Thu Hà',    faction: 'Bảo thủ',  color: '#e06c75', skin: '#f4d2ba', hair: '#241c1a', tie: '#4ea1ff', suit: '#222b3d', glasses: false, loyalty: 46, scandal: true },
    { id: 5,  seat: 'top', slot: 5, label: 'Tư pháp',    name: 'Đặng Hải Long',    faction: 'Kỹ trị',   color: '#58a6ff', skin: '#e6ba98', hair: '#6c6864', tie: '#8e6bd6', suit: '#232836', glasses: true,  loyalty: 69, scandal: false },

    // Cánh trái (4 ghế)
    { id: 6,  seat: 'left', slot: 0, label: 'An ninh',    name: 'Bùi Thanh Sơn',   faction: 'Bảo thủ',  color: '#e06c75', skin: '#dfb08f', hair: '#1d1715', tie: '#b83232', suit: '#2a332b', glasses: true,  loyalty: 70, scandal: false },
    { id: 7,  seat: 'left', slot: 1, label: 'Y tế',       name: 'Hoàng Ngọc Lan',  faction: 'Dân túy',  color: '#56c271', skin: '#f5d4bd', hair: '#2b1e1a', tie: '#38c172', suit: '#293542', glasses: false, loyalty: 66, scandal: false },
    { id: 8,  seat: 'left', slot: 2, label: 'Lao động',   name: 'Đỗ Xuân Phúc',    faction: 'Dân túy',  color: '#56c271', skin: '#e5b898', hair: '#30241e', tie: '#f0b429', suit: '#33292d', glasses: false, loyalty: 38, scandal: true },
    { id: 9,  seat: 'left', slot: 3, label: 'Nông nghiệp', name: 'Ngô Hữu Bình',   faction: 'Dân túy',  color: '#56c271', skin: '#dca886', hair: '#3f3530', tie: '#3fa35b', suit: '#2a332e', glasses: false, loyalty: 55, scandal: false },

    // Cánh phải (4 ghế)
    { id: 10, seat: 'right', slot: 0, label: 'Văn hóa',    name: 'Phan Phương Vy', faction: 'Dân túy',  color: '#56c271', skin: '#f5d6c0', hair: '#2d1e1c', tie: '#e06c75', suit: '#352736', glasses: false, loyalty: 62, scandal: false },
    { id: 11, seat: 'right', slot: 1, label: 'Giáo dục',   name: 'Hồ Khánh Linh',  faction: 'Kỹ trị',   color: '#58a6ff', skin: '#f2ccb2', hair: '#211a18', tie: '#4ea1ff', suit: '#243044', glasses: true,  loyalty: 72, scandal: false },
    { id: 12, seat: 'right', slot: 2, label: 'Ngoại giao', name: 'Dương Gia Khang', faction: 'Kinh tế', color: '#e6b84c', skin: '#e7ba99', hair: '#2e2521', tie: '#d4a13f', suit: '#252c3b', glasses: false, loyalty: 42, scandal: true },
    { id: 13, seat: 'right', slot: 3, label: 'Thông tin',  name: 'Võ Trung Tín',   faction: 'Kỹ trị',   color: '#58a6ff', skin: '#f0c7a8', hair: '#1d1715', tie: '#9e6be8', suit: '#2f293c', glasses: true,  loyalty: 65, scandal: false }
  ];

  // Đa dạng loại đề án Quốc hội cần thông qua (không chỉ Luật!)
  const AGENDA_POOL = [
    {
      id: 'a_relief',
      category: 'NGÂN SÁCH',
      type: 'normal',
      title: 'Phân bổ Gói Cứu trợ Lũ lụt & Vùng sâu',
      desc: 'Phê chuẩn trích quỹ dự phòng quốc gia để hỗ trợ người dân vùng thiên tai.',
      favor: { 'Dân túy': 18, 'Kỹ trị': 8, 'Kinh tế': -6, 'Bảo thủ': 4 },
      passFx: { leg: 9, ten: -14, cap: 6, sup: 1 },
      failFx: { leg: -6, ten: 11, cap: -4, sup: -1 }
    },
    {
      id: 'a_edu_law',
      category: 'DỰ LUẬT',
      type: 'normal',
      title: 'Phụ cấp Đặc thù Y bác sĩ & Giáo viên',
      desc: 'Nâng hệ số phụ cấp cho nhân sự tuyến đầu tại bệnh viện công và trường vùng xa.',
      favor: { 'Dân túy': 20, 'Kỹ trị': 10, 'Kinh tế': -8, 'Bảo thủ': 2 },
      passFx: { leg: 8, ten: -10, cap: 4, sup: 1 },
      failFx: { leg: -5, ten: 8, cap: -3, sup: -1 }
    },
    {
      id: 'a_tax_law',
      category: 'DỰ LUẬT',
      type: 'normal',
      title: 'Luật Ưu đãi Thuế Tập đoàn Công nghệ',
      desc: 'Miễn giảm thuế 5 năm cho doanh nghiệp lớn đầu tư nhà máy bán dẫn và AI.',
      favor: { 'Kinh tế': 24, 'Kỹ trị': 8, 'Bảo thủ': 4, 'Dân túy': -14 },
      passFx: { leg: -3, ten: 7, cap: 16, money: 25 },
      failFx: { leg: 2, ten: -4, cap: -6 }
    },
    {
      id: 'a_treaty',
      category: 'ĐIỀU ƯỚC QUỐC TẾ',
      type: 'special',
      title: 'Phê chuẩn Hiệp định Thương mại Liên lục địa',
      desc: 'Cần ≥2/3 phiếu thuận: Mở cửa thị trường xuất khẩu nhưng chịu áp lực cải cách thể chế.',
      favor: { 'Kinh tế': 20, 'Kỹ trị': 14, 'Bảo thủ': -14, 'Dân túy': -10 },
      passFx: { leg: 10, ten: 4, cap: 18, money: 40 },
      failFx: { leg: -6, ten: 5, cap: -8 }
    },
    {
      id: 'a_referendum',
      category: 'NGHỊ QUYẾT',
      type: 'special',
      title: 'Nghị quyết Cải tổ Bộ máy Hành chính',
      desc: 'Cần ≥2/3 phiếu thuận: Sáp nhập cơ quan chồng chéo, tinh gọn 20% biên chế.',
      favor: { 'Kỹ trị': 18, 'Kinh tế': 12, 'Bảo thủ': -14, 'Dân túy': -10 },
      passFx: { leg: 12, ten: 6, cap: 14, money: 15 },
      failFx: { leg: -7, ten: -2, cap: -6 }
    },
    {
      id: 'a_defense_budget',
      category: 'NGÂN SÁCH',
      type: 'normal',
      title: 'Dự toán Hiện đại hóa Quốc phòng Biên giới',
      desc: 'Phê chuẩn chi mua sắm trang thiết bị phòng thủ và nâng cấp hạ tầng an ninh.',
      favor: { 'Bảo thủ': 24, 'Kinh tế': 2, 'Kỹ trị': 4, 'Dân túy': -8 },
      passFx: { leg: 3, ten: 3, cap: 14, money: -10 },
      failFx: { leg: -3, ten: 2, cap: -6 }
    },
    {
      id: 'a_personnel',
      category: 'NHÂN SỰ',
      type: 'normal',
      title: 'Phê chuẩn Bổ nhiệm Thống đốc Ngân hàng TW',
      desc: 'Nhân sự then chốt điều hành lạm phát và lãi suất toàn nền kinh tế.',
      favor: { 'Kinh tế': 18, 'Kỹ trị': 12, 'Bảo thủ': 2, 'Dân túy': -6 },
      passFx: { leg: 5, ten: -5, cap: 12, sup: 1 },
      failFx: { leg: -5, ten: 6, cap: -8 }
    },
    {
      id: 'a_amnesty',
      category: 'ĐẶC BIỆT',
      type: 'normal',
      title: 'Nghị quyết Đặc xá & Ân giảm Quốc khánh',
      desc: 'Quyết định khoan hồng cho phạm nhân cải tạo tốt, tác động mạnh đến dư luận.',
      favor: { 'Dân túy': 14, 'Kỹ trị': 8, 'Bảo thủ': -16, 'Kinh tế': 2 },
      passFx: { leg: 7, ten: -6, cap: 4 },
      failFx: { leg: -4, ten: 5, cap: -2 }
    }
  ];

  // Các bức thư "đi đêm" xuất hiện trên bàn Chủ tịch buổi sáng
  const BRIBE_LETTERS = [
    {
      id: 'l_corp_tech',
      sender: 'Tập đoàn Viễn thông & AI Đại Dương',
      role: 'Doanh nghiệp lớn',
      money: 45,
      text: 'Kính gửi Ngài Chủ tịch, xin gửi chút "lộc" để Ngài ưu tiên đưa Đề án Ưu đãi Thuế ra biểu quyết chiều nay.',
      acceptFx: { money: 45, leg: -6, ten: 6, cap: 10 },
      rejectFx: { leg: 4, cap: 4 },
      accepted: false,
      handled: false
    },
    {
      id: 'l_minister_trans',
      sender: 'Bộ trưởng Giao thông Phạm Quốc Dũng',
      role: 'Nội các',
      money: 28,
      text: 'Nhờ Ngài gạt giúp hồ sơ kiểm toán dự án cao tốc sang kỳ sau. Tiền cảm ơn đã chuyển vào tài khoản hậu trường.',
      acceptFx: { money: 28, leg: -5, ten: 4, npcBoost: { id: 2, delta: 20 } },
      rejectFx: { leg: 3, npcBoost: { id: 2, delta: -10 } },
      accepted: false,
      handled: false
    },
    {
      id: 'l_faction_def',
      sender: 'Nhóm Cựu binh & Doanh nghiệp Quốc phòng',
      role: 'Phe Bảo thủ',
      money: 35,
      text: 'Chúng tôi mong Ngài ủng hộ ngân sách biên giới. Phe Bảo thủ sẽ sát cánh bảo vệ chiếc ghế Chủ tịch của Ngài.',
      acceptFx: { money: 35, leg: -4, ten: 3, factionBoost: { name: 'Bảo thủ', delta: 10 } },
      rejectFx: { leg: 3, factionBoost: { name: 'Bảo thủ', delta: -5 } },
      accepted: false,
      handled: false
    }
  ];

  return {
    createMembers: () => MEMBERS.map(m => ({ ...m, vote: null, investigated: false, absent: false })),
    AGENDA_POOL,
    createLetters: () => BRIBE_LETTERS.map(l => ({ ...l, handled: false, accepted: false }))
  };
})();
