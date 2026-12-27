// Dữ liệu gốc cho Quốc hội bóng tối (Shadow Parliament) — GDD 60 đại biểu
window.GAME_DATA = (() => {
  const COMMITTEES = [
    { id: 'econ', name: 'Kinh tế & Ngân sách', short: 'Kinh tế', color: '#e6b84c' },
    { id: 'law',  name: 'Pháp luật & Tư pháp', short: 'Pháp luật', color: '#58a6ff' },
    { id: 'def',  name: 'Quốc phòng & An ninh', short: 'Quốc phòng', color: '#e06c75' },
    { id: 'soc',  name: 'Văn hóa & Xã hội', short: 'Văn hóa-XH', color: '#56c271' }
  ];

  const SURNAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương'];
  const MIDDLES = ['Minh', 'Quốc', 'Thanh', 'Đức', 'Hải', 'Xuân', 'Ngọc', 'Thu', 'Hoài', 'Gia', 'Trung', 'Khánh', 'Hữu', 'Phương'];
  const FIRSTS = ['An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Hùng', 'Hương', 'Khang', 'Khôi', 'Lan', 'Linh', 'Long', 'Mai', 'Nam', 'Nga', 'Phong', 'Phúc', 'Quân', 'Sơn', 'Tâm', 'Thảo', 'Thắng', 'Trang', 'Tú', 'Tùng', 'Vinh', 'Vy'];

  const SKIN_TONES = ['#f2cbb0', '#e5b898', '#d9a480', '#f5d7c1'];
  const HAIR_COLORS = ['#1d1816', '#33261f', '#544741', '#8e8a86', '#2a2220'];
  const SUIT_COLORS = {
    econ: ['#2a3548', '#3c3128', '#2f293d'],
    law:  ['#1f2f46', '#223347', '#263852'],
    def:  ['#2b3a2d', '#334031', '#28362a'],
    soc:  ['#3c2b33', '#362d3c', '#2e3836']
  };

  const VIP_TITLES = [
    'Phó Chủ tịch Quốc hội',
    'Chủ nhiệm UB Kinh tế',
    'Phó Chủ nhiệm Thường trực',
    'Chủ nhiệm UB Pháp luật',
    'Ủy viên Thường vụ',
    'Trưởng đoàn Đại biểu',
    'Chủ nhiệm UB Quốc phòng',
    'Cố vấn An ninh',
    'Chủ nhiệm UB Văn hóa-XH',
    'Phó Chủ nhiệm UB',
    'Bí thư Đảng đoàn Khối',
    'Lão thành Nghị trường'
  ];

  function createNPCs() {
    const npcs = [];
    // Hàng 1: 12 VIP (3 mỗi khối), Hàng 2: 20 Cốt cán (5 mỗi khối), Hàng 3: 28 Phổ thông (7 mỗi khối)
    const tierConfigs = [
      { tier: 1, label: 'VIP — Hàng 1', count: 12, perComm: 3 },
      { tier: 2, label: 'Cốt cán — Hàng 2', count: 20, perComm: 5 },
      { tier: 3, label: 'Phổ thông — Hàng 3', count: 28, perComm: 7 }
    ];

    let id = 0;
    let vipIdx = 0;
    tierConfigs.forEach(tc => {
      COMMITTEES.forEach((comm, cIdx) => {
        for (let k = 0; k < tc.perComm; k++) {
          const s = SURNAMES[(id * 7 + cIdx * 3) % SURNAMES.length];
          const m = MIDDLES[(id * 5 + tc.tier * 4) % MIDDLES.length];
          const f = FIRSTS[(id * 11 + k * 3 + cIdx) % FIRSTS.length];
          const suits = SUIT_COLORS[comm.id];

          // Base friendship tuned so initial support > 30 (safe zone ~33-36)
          const seed = ((id * 37 + 13) % 100);
          let loyalty = 52;
          if (seed < 48) loyalty = 68 + (seed % 20);
          else if (seed < 74) loyalty = 44 + (seed % 19);
          else loyalty = 24 + (seed % 15);

          npcs.push({
            id,
            name: `${s} ${m} ${f}`,
            role: tc.tier === 1 ? VIP_TITLES[vipIdx++] : (tc.tier === 2 ? `Ủy viên ${comm.short}` : `Đại biểu ${comm.short}`),
            committee: comm.id,
            committeeName: comm.name,
            committeeShort: comm.short,
            committeeColor: comm.color,
            tier: tc.tier,
            tierLabel: tc.label,
            loyalty, // 0..100 (>=65 ủng hộ, 40-64 dao động, <40 đối lập)
            absent: false,
            investigated: false,
            hasScandal: (id % 9 === 2 || id % 13 === 5),
            mood: loyalty >= 65 ? 'Hòa nhã' : (loyalty >= 40 ? 'Dè dặt' : 'Căng thẳng'),
            vote: null, // 'yes' | 'no' | 'abs' | null
            skin: SKIN_TONES[id % SKIN_TONES.length],
            hair: HAIR_COLORS[(id * 3) % HAIR_COLORS.length],
            suit: suits[id % suits.length],
            glasses: (id % 4 === 0),
            groupIdx: cIdx * tc.perComm + k,
            x: 0, y: 0, r: tc.tier === 1 ? 19 : 16
          });
          id++;
        }
      });
    });
    return npcs;
  }

  const BILL_POOL = [
    {
      id: 'b_relief',
      title: 'Gói Cứu trợ Lũ lụt & An sinh Khẩn cấp',
      type: 'normal',
      committee: 'soc',
      desc: 'Giải ngân ngay quỹ dự phòng cho người dân vùng thiên tai và hộ nghèo.',
      isRelief: true,
      favorBias: { soc: 22, econ: -4, law: 8, def: 4 },
      passEffect: { leg: 9, ten: -14, cap: 5, sup: 2 },
      failEffect: { leg: -7, ten: 12, cap: -4, sup: -2 },
      shelvePenalty: { leg: -6, ten: 11 }
    },
    {
      id: 'b_tax_corp',
      title: 'Ưu đãi Thuế cho Tập đoàn Công nghệ Nội địa',
      type: 'normal',
      committee: 'econ',
      desc: 'Giảm thuế 5 năm cho doanh nghiệp lớn nhưng gây tranh cãi về công bằng ngân sách.',
      favorBias: { econ: 24, law: -2, def: 6, soc: -12 },
      passEffect: { leg: -3, ten: 7, cap: 18, sup: 1 },
      failEffect: { leg: 2, ten: -3, cap: -6, sup: -1 },
      shelvePenalty: { leg: -1, ten: 0 }
    },
    {
      id: 'b_audit',
      title: 'Luật Công khai Tài sản Quan chức Cấp cao',
      type: 'special',
      committee: 'law',
      desc: 'Luật đặc biệt (2/3): Siết chặt kiểm toán và minh bạch hóa thu nhập công.',
      favorBias: { law: 16, soc: 18, econ: -14, def: -10 },
      passEffect: { leg: 14, ten: -10, cap: -8, sup: -2 },
      failEffect: { leg: -8, ten: 9, cap: 6, sup: 1 },
      shelvePenalty: { leg: -5, ten: 6 }
    },
    {
      id: 'b_security',
      title: 'Mở rộng Quyền hạn Giám sát An ninh Quốc gia',
      type: 'special',
      committee: 'def',
      desc: 'Luật đặc biệt (2/3): Tăng công cụ bảo vệ an ninh nhưng bị lo ngại lạm quyền.',
      favorBias: { def: 26, econ: 2, law: -16, soc: -14 },
      passEffect: { leg: -8, ten: 10, cap: 20, sup: 2 },
      failEffect: { leg: 4, ten: -5, cap: -8, sup: -1 },
      shelvePenalty: { leg: 1, ten: -2 }
    },
    {
      id: 'b_health',
      title: 'Tăng Phụ cấp Y bác sĩ & Giáo viên Vùng sâu',
      type: 'normal',
      committee: 'soc',
      desc: 'Nâng thu nhập cho lực lượng tuyến đầu y tế và giáo dục.',
      isRelief: true,
      favorBias: { soc: 24, law: 10, econ: -6, def: 4 },
      passEffect: { leg: 8, ten: -9, cap: -4, sup: 2 },
      failEffect: { leg: -5, ten: 8, cap: -2, sup: -1 },
      shelvePenalty: { leg: -4, ten: 7 }
    },
    {
      id: 'b_highway',
      title: 'Trái phiếu Hạ tầng Cao tốc Liên vùng',
      type: 'normal',
      committee: 'econ',
      desc: 'Huy động vốn lớn xây tuyến giao thông chiến lược.',
      favorBias: { econ: 20, def: 10, law: 0, soc: 4 },
      passEffect: { leg: 5, ten: -3, cap: 12, sup: 1 },
      failEffect: { leg: -3, ten: 3, cap: -4, sup: -1 },
      shelvePenalty: { leg: -1, ten: 2 }
    },
    {
      id: 'b_cyber',
      title: 'Đạo luật Bảo vệ Dữ liệu & Không gian mạng',
      type: 'normal',
      committee: 'law',
      desc: 'Quy định rõ trách nhiệm nền tảng số và an toàn thông tin công dân.',
      favorBias: { law: 18, def: 14, econ: -6, soc: 6 },
      passEffect: { leg: 6, ten: -4, cap: 8, sup: 1 },
      failEffect: { leg: -3, ten: 3, cap: -3, sup: 0 },
      shelvePenalty: { leg: -2, ten: 2 }
    },
    {
      id: 'b_housing',
      title: 'Quỹ Nhà ở Xã hội cho Công nhân Khu công nghiệp',
      type: 'normal',
      committee: 'soc',
      desc: 'Hỗ trợ tín dụng lãi suất thấp để giảm áp lực chi phí sinh hoạt đô thị.',
      isRelief: true,
      favorBias: { soc: 22, econ: -8, law: 6, def: 2 },
      passEffect: { leg: 8, ten: -11, cap: -2, sup: 2 },
      failEffect: { leg: -5, ten: 9, cap: -3, sup: -1 },
      shelvePenalty: { leg: -4, ten: 8 }
    },
    {
      id: 'b_defense_budget',
      title: 'Nâng cấp Ngân sách Phòng thủ Biên giới',
      type: 'normal',
      committee: 'def',
      desc: 'Bổ sung trang thiết bị hiện đại và chế độ đãi ngộ cho lực lượng biên phòng.',
      favorBias: { def: 24, law: 4, econ: -6, soc: -4 },
      passEffect: { leg: 3, ten: 2, cap: 10, sup: 1 },
      failEffect: { leg: -2, ten: 1, cap: -5, sup: -1 },
      shelvePenalty: { leg: -1, ten: 1 }
    },
    {
      id: 'b_energy',
      title: 'Chuyển đổi Năng lượng Sạch & Lưới điện Quốc gia',
      type: 'normal',
      committee: 'econ',
      desc: 'Đầu tư năng lượng tái tạo và giảm dần phụ thuộc nhiên liệu hóa thạch.',
      favorBias: { econ: 8, soc: 16, law: 8, def: -2 },
      passEffect: { leg: 7, ten: -6, cap: 6, sup: 1 },
      failEffect: { leg: -3, ten: 4, cap: -2, sup: 0 },
      shelvePenalty: { leg: -2, ten: 3 }
    },
    {
      id: 'b_reform',
      title: 'Nghị quyết Cải tổ Bộ máy Hành chính Cấp tỉnh',
      type: 'special',
      committee: 'law',
      desc: 'Luật đặc biệt (2/3): Tinh gọn biên chế, sáp nhập đầu mối chồng chéo.',
      favorBias: { law: 14, econ: 12, def: -8, soc: -12 },
      passEffect: { leg: 11, ten: 6, cap: 15, sup: -2 },
      failEffect: { leg: -6, ten: -2, cap: -8, sup: 1 },
      shelvePenalty: { leg: -3, ten: 2 }
    },
    {
      id: 'b_confidence_vip',
      title: 'Lấy phiếu Tín nhiệm Thường vụ Nghị trường',
      type: 'confidence',
      committee: 'law',
      desc: 'Đánh giá mức Cao / Trung bình / Thấp để cảnh cáo hoặc ép nhân sự cấp cao nhượng bộ.',
      favorBias: { law: 10, econ: 4, def: 4, soc: 4 },
      passEffect: { leg: 6, ten: -4, cap: 10, sup: 2 },
      failEffect: { leg: -5, ten: 5, cap: -6, sup: -2 },
      shelvePenalty: { leg: 0, ten: 0 }
    }
  ];

  const VISITORS = [
    {
      title: 'Đại diện Hiệp hội Công nghiệp',
      quote: 'Ngài Chủ tịch, nếu đưa dự luật ưu đãi kinh tế lên nghị trường hôm nay, chúng tôi sẵn sàng bơm thêm nguồn lực hậu trường cho ngài.',
      choices: [
        { label: 'Nhận tài trợ hậu trường (+25 Quyền lực, -4 Uy tín)', fx: { cap: 25, leg: -4, commBoost: { id: 'econ', delta: 4 } } },
        { label: 'Từ chối giữ nguyên tắc (+5 Uy tín, +6 Quyền lực)', fx: { leg: 5, cap: 6 } }
      ]
    },
    {
      title: 'Chủ nhiệm Ủy ban Pháp luật',
      quote: 'Tôi có hồ sơ mật về vài lá phiếu dao động ở Hàng 1. Chỉ cần ngài bật đèn xanh cho lịch họp minh bạch.',
      choices: [
        { label: 'Trao đổi thông tin (Lộ 2 Scandal, -8 Quyền lực)', fx: { cap: -8, revealScandals: 2, leg: 2 } },
        { label: 'Nhờ vận động khối Pháp luật (+6 độ thân thiện)', fx: { commBoost: { id: 'law', delta: 6 }, cap: -10 } }
      ]
    },
    {
      title: 'Thư ký Văn phòng Thông tin',
      quote: 'Dư luận ngoài kia đang rất nhạy cảm. Một thông cáo khéo léo sáng nay sẽ hạ nhiệt đường phố đáng kể.',
      choices: [
        { label: 'Phát hành thông cáo trấn an (-8 Bất ổn, +4 Uy tín)', fx: { ten: -8, leg: 4, cap: -10 } },
        { label: 'Dành ngân sách PR cho ghế Chủ tọa (+3 độ thân thiện VIP)', fx: { vipBoost: 5, cap: -12 } }
      ]
    },
    {
      title: 'Phái viên Khối Quốc phòng',
      quote: 'Một số đại biểu khối khác đang có dấu hiệu vắng mặt phiên chiều. Ngài muốn giữ ổn định hay để họ vắng mặt?',
      choices: [
        { label: 'Vận động đủ sĩ số (+4 Uy tín, tất cả có mặt)', fx: { leg: 4, fullAttendance: true } },
        { label: 'Chấp nhận vắng mặt (giảm mẫu số 2/3, +10 Quyền lực)', fx: { cap: 10, absents: 4 } }
      ]
    }
  ];

  return { COMMITTEES, createNPCs, BILL_POOL, VISITORS };
})();
