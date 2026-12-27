(function () {
  const TARGET_SEATS = 60;

  // 1. Mở rộng danh sách từ 14 -> 60 ghế
  function expandSeats(members) {
    if (!Array.isArray(members) || members.length >= TARGET_SEATS) return members;
    const baseCount = members.length;
    for (let i = baseCount + 1; i <= TARGET_SEATS; i++) {
      members.push({
        id: `mp_${i}`,
        name: `Đại biểu #${i}`,
        role: "Đại biểu",
        isBackbencher: true,
        support: Math.random() > 0.5,
        loyalty: 40 + Math.floor(Math.random() * 35),
        // Gắn thêm thuộc tính mặc định theo đúng object gốc của game
      });
    }
    return members;
  }

  // 2. Tính lại ngưỡng phiếu quá bán động (31/60)
  function getMajorityThreshold(total) {
    return Math.floor(total / 2) + 1;
  }

  // 3. Patch giao diện chữ bị hardcode "14"
  function patchStaticLabels(total) {
    const need = getMajorityThreshold(total);
    document.querySelectorAll("*").forEach((el) => {
      if (el.children.length === 0 && el.textContent.includes("/14")) {
        el.textContent = el.textContent
          .replaceAll("8/14", `${need}/${total}`)
          .replaceAll("/14", `/${total}`);
      }
      if (el.children.length === 0 && el.textContent.trim() === "14 GHẾ") {
        el.textContent = `${total} GHẾ`;
      }
    });
  }

  // 4. Kích hoạt sau khi game gốc đã khởi tạo xong
  window.addEventListener("load", () => {
    // Ví dụ: đổi `window.gameMembers` thành tên biến thật trong game của bạn
    if (window.gameMembers) {
      expandSeats(window.gameMembers);
      patchStaticLabels(window.gameMembers.length);
    }

    // Nếu game có hàm vẽ phòng họp toàn cục, bọc lại ở đây:
    // const originalRender = window.renderChamber;
    // window.renderChamber = function (...args) { ... };
  });
})();
