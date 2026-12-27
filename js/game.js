// Logic chính — Quốc hội bóng tối (Shadow Parliament v3)
(() => {
  const { createMembers, AGENDA_POOL, createLetters } = window.GAME_DATA;

  const state = {
    week: 1,
    maxWeeks: 12,
    phase: 'morning', // 'morning' | 'afternoon' | 'voting' | 'evening'
    timeStr: '08:00',
    money: 120,
    legitimacy: 68,
    capital: 100,
    tension: 20,
    members: [],
    morningPool: [],
    selectedBills: [],
    activeBillIndex: 0,
    activeBill: null,
    letters: [],
    selectedNpcId: null,
    eveningReports: [],
    eveningTicker: ''
  };

  const els = {};
  let toastTimer = null;
  function $(id) { return document.getElementById(id); }

  function bindEls() {
    [
      'hudAgenda', 'statMoney', 'statSupport', 'statLegitimacy', 'statCapital', 'statTension',
      'analogClock', 'clockTime', 'clockPhase', 'btnSound',
      'pillMorning', 'pillAfternoon', 'pillEvening', 'toolbarRight',
      'sceneCanvas', 'pixelTooltip', 'toastBanner', 'footerLeft', 'btnSecondaryAction', 'btnMainAction',
      'panelTitle', 'panelTag', 'activeBillBox', 'inspectorTitle', 'selectedTierTag', 'inspectorBody', 'eventLog',
      'billsModal', 'btnCloseBills', 'billsModalList', 'billsModalStatus', 'btnConfirmBills',
      'lettersModal', 'btnCloseLetters', 'btnCloseLettersFoot', 'lettersModalList',
      'resultModal', 'resultTitle', 'resultBody', 'btnResultContinue'
    ].forEach(id => els[id] = $(id));
  }

  function clamp(v, lo = 0, hi = 100) { return Math.max(lo, Math.min(hi, Math.round(v))); }
  function showToast(msg, ms = 2400) {
    els.toastBanner.textContent = msg;
    els.toastBanner.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toastBanner.classList.add('hidden'), ms);
  }
  function log(msg, type = '') {
    const d = document.createElement('div');
    d.className = `log-entry ${type}`;
    d.textContent = `[Kỳ ${state.week}] ${msg}`;
    els.eventLog.prepend(d);
  }

  function supportCount() { return state.members.filter(m => m.loyalty >= 65).length; }

  function updateHUD() {
    const sup = supportCount();
    els.hudAgenda.textContent = `Kỳ họp ${state.week}/${state.maxWeeks} • Năm ${Math.ceil(state.week / 3)}/4 • ${state.timeStr}`;
    els.statMoney.textContent = `${state.money} tỷ`;
    els.statSupport.textContent = `${sup}/${state.members.length}`;
    els.statLegitimacy.textContent = `${state.legitimacy}%`;
    els.statCapital.textContent = `${state.capital}`;
    els.statTension.textContent = `${state.tension}%`;

    els.clockTime.textContent = state.timeStr;
    els.clockPhase.textContent = state.phase === 'morning' ? 'PHÒNG CHỦ TỊCH' : (state.phase === 'evening' ? 'TIN TỨC TỐI' : 'NGHỊ TRƯỜNG');
    window.SCENE_RENDERER.drawAnalogClock(els.analogClock, state.timeStr);

    els.pillMorning.classList.toggle('active', state.phase === 'morning');
    els.pillAfternoon.classList.toggle('active', state.phase === 'afternoon' || state.phase === 'voting');
    els.pillEvening.classList.toggle('active', state.phase === 'evening');

    if (state.phase === 'morning') {
      els.panelTitle.textContent = 'BÀN LÀM VIỆC SÁNG';
      els.panelTag.textContent = 'PHÒNG RIÊNG';
      els.toolbarRight.textContent = 'Rê chuột vào Hồ sơ luật hoặc Thư mật trên bàn';
      els.footerLeft.innerHTML = `<span class="hint-text">Đã chọn <b>${state.selectedBills.length}/2</b> đề án • Chưa đọc <b>${state.letters.filter(l => !l.handled).length}</b> thư mật.</span>`;
      els.btnSecondaryAction.classList.add('hidden');
      els.btnMainAction.textContent = 'VÀO PHÒNG HỌP CHIỀU (14:00)';
      els.btnMainAction.disabled = state.selectedBills.length === 0;
      els.activeBillBox.innerHTML = state.selectedBills.length
        ? state.selectedBills.map((b, i) => `<div class="bill-name">${i+1}. [${b.category}] ${b.title}</div>`).join('')
        : `<p class="muted">Rê chuột/nhấp vào <b>chồng hồ sơ luật</b> trên bàn làm việc để chọn đề án đưa ra bỏ phiếu chiều nay.</p>`;
      els.inspectorBody.innerHTML = `<p class="muted">Rê chuột vào <b>phong thư mật</b> trên bàn để xem đề nghị "đi đêm" từ Bộ trưởng, phe phái và doanh nghiệp kèm số tiền cụ thể.</p>`;
      els.selectedTierTag.textContent = 'GỢI Ý';
    } else if (state.phase === 'afternoon' || state.phase === 'voting') {
      const b = state.activeBill;
      const need = b.type === 'special' ? Math.ceil((state.members.length * 2) / 3) : Math.floor(state.members.length / 2) + 1;
      els.panelTitle.textContent = 'ĐỀ ÁN BIỂU QUYẾT';
      els.panelTag.textContent = b.category;
      els.toolbarRight.textContent = b.type === 'special' ? `Ngưỡng đặc biệt: ≥2/3 (${need}/14)` : `Luật thường: >50% (${need}/14)`;
      els.footerLeft.innerHTML = `<span class="hint-text">Nhấp vào từng Bộ trưởng/Đại biểu quanh bàn chữ U để đàm phán hoặc điều tra Scandal.</span>`;
      els.btnSecondaryAction.classList.remove('hidden');
      els.btnSecondaryAction.textContent = 'Hạ nhiệt sớm (-8 QL)';
      els.btnSecondaryAction.disabled = state.capital < 8 || state.phase === 'voting';
      els.btnMainAction.textContent = state.phase === 'voting' ? 'ĐANG BỎ PHIẾU...' : '🔨 BỎ PHIẾU NGAY';
      els.btnMainAction.disabled = state.phase === 'voting';
      els.activeBillBox.innerHTML = `<div class="bill-name">${b.title}</div><p class="muted">${b.desc}</p><p class="muted" style="margin-top:4px;">Tiến độ kỳ họp: <b>${state.activeBillIndex + 1}/${state.selectedBills.length}</b></p>`;
      renderNpcInspector();
    } else if (state.phase === 'evening') {
      els.panelTitle.textContent = 'BẢN TIN THỜI SỰ 20:00';
      els.panelTag.textContent = 'TẠI NHÀ';
      els.toolbarRight.textContent = 'Tổng kết phiên họp buổi chiều trên sóng truyền hình';
      els.footerLeft.innerHTML = `<span class="hint-text">Dư luận đang phản ứng với các quyết sách chiều nay.</span>`;
      els.btnSecondaryAction.classList.add('hidden');
      els.btnMainAction.textContent = state.week >= state.maxWeeks ? 'XEM KẾT CỤC NHIỆM KỲ' : 'SANG KỲ HỌP TIẾP THEO →';
      els.btnMainAction.disabled = false;
      els.activeBillBox.innerHTML = state.eveningReports.map(r =>
        `<div class="bill-name" style="color:${r.passed ? '#7ef0a6' : '#ff8e92'}">${r.passed ? '✓' : '✕'} ${r.title}</div>`
      ).join('');
      els.inspectorBody.innerHTML = `<p class="muted">Sau mỗi kỳ họp, hãy theo dõi độ <b>Bất ổn xã hội</b> và <b>Uy tín thể chế</b> để giữ ghế vững vàng.</p>`;
      els.selectedTierTag.textContent = 'TỔNG KẾT';
    }
  }

  function renderNpcInspector() {
    const m = state.members.find(x => x.id === state.selectedNpcId);
    if (!m) {
      els.selectedTierTag.textContent = '14 GHẾ';
      els.inspectorBody.innerHTML = `<p class="muted">Chọn một ghế trên sơ đồ phòng họp chữ U để đàm phán, chi tiền hậu trường hoặc điều tra Scandal.</p>`;
      return;
    }
    const lc = m.loyalty >= 65 ? 'val-green' : (m.loyalty >= 40 ? 'val-gold' : 'val-red');
    els.selectedTierTag.textContent = m.faction;
    els.inspectorBody.innerHTML = `
      <div class="insp-head">
        <canvas id="inspAv" width="42" height="42" class="tt-avatar"></canvas>
        <div>
          <div class="tt-name">${m.name}</div>
          <div class="tt-sub">Bộ trưởng ${m.label} • Phe ${m.faction}</div>
        </div>
      </div>
      <div class="insp-stat-grid">
        <div class="insp-box"><span>Thân thiện</span><b class="${lc}">${m.loyalty}%</b></div>
        <div class="insp-box"><span>Hồ sơ mật</span><b>${m.investigated ? (m.scandal ? '⚠ Có Scandal' : 'Trong sạch') : 'Chưa điều tra'}</b></div>
      </div>
      <div class="insp-actions">
        <button class="btn-npc" id="actLobby" ${state.capital < 10 ? 'disabled' : ''}>🤝 Đàm phán<small>-10 Quyền lực • +14%</small></button>
        <button class="btn-npc" id="actBribe" ${state.money < 15 ? 'disabled' : ''}>💰 Chuyển quỹ ngầm<small>-15 tỷ • +20% • -2 Uy tín</small></button>
        <button class="btn-npc" id="actInv" ${state.capital < 12 || m.investigated ? 'disabled' : ''}>🕵 Điều tra<small>-12 Quyền lực • Nắm thóp</small></button>
        <button class="btn-npc" id="actCool" ${state.money < 10 ? 'disabled' : ''}>☕ Hạ nhiệt riêng<small>-10 tỷ • -5% Bất ổn</small></button>
      </div>
    `;
    const av = $('inspAv');
    if (av) window.SCENE_RENDERER.drawMiniPortrait(m, av.getContext('2d'), 42);

    const b1 = $('actLobby'), b2 = $('actBribe'), b3 = $('actInv'), b4 = $('actCool');
    if (b1) b1.onclick = () => { state.capital -= 10; m.loyalty = clamp(m.loyalty + 14); window.SOUND.click(); log(`Đàm phán với ${m.name} (+14%).`, 'good'); updateHUD(); };
    if (b2) b2.onclick = () => { state.money -= 15; state.legitimacy = clamp(state.legitimacy - 2); m.loyalty = clamp(m.loyalty + 20); window.SOUND.coin(); log(`Dùng quỹ ngầm thuyết phục ${m.name} (+20%).`, 'warn'); updateHUD(); };
    if (b3) b3.onclick = () => {
      state.capital -= 12; m.investigated = true;
      if (m.scandal) { m.loyalty = 86; log(`Bắt thóp Scandal của ${m.name}!`, 'warn'); showToast(`Lộ Scandal của ${m.name}!`); }
      else { m.loyalty = clamp(m.loyalty - 8); state.legitimacy = clamp(state.legitimacy - 2); log(`${m.name} trong sạch, tỏ ra bất mãn.`, 'bad'); }
      window.SOUND.click(); updateHUD();
    };
    if (b4) b4.onclick = () => { state.money -= 10; state.tension = clamp(state.tension - 5); window.SOUND.paper(); log(`Hạ nhiệt dư luận qua kênh ${m.label}.`, 'good'); updateHUD(); };
  }

  function setupMorning() {
    state.phase = 'morning';
    state.timeStr = '08:00';
    state.selectedBills = [];
    state.eveningReports = [];
    state.members.forEach(m => m.vote = null);
    state.morningPool = [...AGENDA_POOL].sort(() => Math.random() - 0.5).slice(0, 4);
    state.letters = createLetters();
    updateHUD();
  }

  function openBillsModal() {
    els.billsModalList.innerHTML = state.morningPool.map(b => {
      const sel = state.selectedBills.some(x => x.id === b.id);
      return `
        <div class="bill-card ${sel ? 'selected' : ''}" data-bid="${b.id}">
          <div class="bc-top">
            <div class="bc-title">${sel ? '✅ ' : '☐ '}${b.title}</div>
            <span class="bc-cat">${b.category}</span>
          </div>
          <div class="bc-desc">${b.desc}</div>
          <div class="bc-fx">${b.type === 'special' ? 'Ngưỡng đặc biệt: ≥2/3 phiếu' : 'Ngưỡng thường: >50% phiếu'}</div>
        </div>
      `;
    }).join('');
    els.billsModalStatus.textContent = `Đã chọn ${state.selectedBills.length}/2 đề án`;
    els.billsModalList.querySelectorAll('.bill-card').forEach(card => {
      card.onclick = () => {
        const b = state.morningPool.find(x => x.id === card.dataset.bid);
        if (state.selectedBills.some(x => x.id === b.id)) {
          state.selectedBills = state.selectedBills.filter(x => x.id !== b.id);
        } else if (state.selectedBills.length < 2) {
          state.selectedBills.push(b);
        } else {
          showToast('Chỉ chọn tối đa 2 đề án mỗi kỳ!');
        }
        window.SOUND.paper();
        openBillsModal();
      };
    });
    els.billsModal.classList.remove('hidden');
  }

  function openLettersModal() {
    els.lettersModalList.innerHTML = state.letters.map(l => `
      <div class="letter-card">
        <div class="letter-head">
          <span>${l.sender} (${l.role})</span>
          <span class="letter-money">+${l.money} tỷ</span>
        </div>
        <div class="letter-body">"${l.text}"</div>
        <div class="letter-actions">
          ${l.handled
            ? `<b>${l.accepted ? '✓ Đã nhận phong bì' : '✕ Đã từ chối'}</b>`
            : `<button class="btn-primary" data-acc="${l.id}">Nhận ${l.money} tỷ</button>
               <button class="btn-secondary" data-rej="${l.id}">Từ chối giữ uy tín</button>`}
        </div>
      </div>
    `).join('');

    els.lettersModalList.querySelectorAll('[data-acc]').forEach(btn => {
      btn.onclick = () => {
        const l = state.letters.find(x => x.id === btn.dataset.acc);
        l.handled = true; l.accepted = true;
        applyFx(l.acceptFx);
        window.SOUND.coin();
        log(`Nhận ${l.money} tỷ thư mật từ ${l.sender}.`, 'warn');
        openLettersModal(); updateHUD();
      };
    });
    els.lettersModalList.querySelectorAll('[data-rej]').forEach(btn => {
      btn.onclick = () => {
        const l = state.letters.find(x => x.id === btn.dataset.rej);
        l.handled = true; l.accepted = false;
        applyFx(l.rejectFx);
        window.SOUND.paper();
        log(`Từ chối thư mật từ ${l.sender} (+Uy tín).`, 'good');
        openLettersModal(); updateHUD();
      };
    });
    els.lettersModal.classList.remove('hidden');
  }

  function applyFx(fx) {
    if (!fx) return;
    if (fx.money) state.money = Math.max(0, state.money + fx.money);
    if (fx.leg) state.legitimacy = clamp(state.legitimacy + fx.leg);
    if (fx.ten) state.tension = clamp(state.tension + fx.ten);
    if (fx.cap) state.capital = Math.max(0, state.capital + fx.cap);
    if (fx.npcBoost) {
      const m = state.members.find(x => x.id === fx.npcBoost.id);
      if (m) m.loyalty = clamp(m.loyalty + fx.npcBoost.delta);
    }
    if (fx.factionBoost) {
      state.members.filter(x => x.faction === fx.factionBoost.name).forEach(x => x.loyalty = clamp(x.loyalty + fx.factionBoost.delta));
    }
    if (fx.sup) {
      state.members.slice().sort(() => Math.random() - 0.5).slice(0, Math.abs(fx.sup) * 2).forEach(x => x.loyalty = clamp(x.loyalty + (fx.sup > 0 ? 8 : -8)));
    }
  }

  function startAfternoon() {
    if (state.selectedBills.length === 0) return;
    state.phase = 'afternoon';
    state.timeStr = '14:00';
    state.activeBillIndex = 0;
    state.activeBill = state.selectedBills[0];
    state.members.forEach(m => m.vote = null);
    window.SCENE_RENDERER.triggerGavel();
    window.SOUND.gavel();
    log(`Khai mạc phiên chiều: "${state.activeBill.title}".`, 'good');
    updateHUD();
  }

  function runVote() {
    state.phase = 'voting';
    state.timeStr = '16:00';
    window.SCENE_RENDERER.triggerGavel();
    window.SOUND.gavel();
    state.members.forEach(m => m.vote = null);
    updateHUD();

    let idx = 0;
    const timer = setInterval(() => {
      const m = state.members[idx++];
      if (m) {
        const bias = (state.activeBill.favor && state.activeBill.favor[m.faction]) || 0;
        const score = m.loyalty + bias + (Math.random() * 18 - 9);
        m.vote = score >= 58 ? 'yes' : (score >= 42 ? 'abs' : 'no');
        if (m.vote === 'yes') window.SOUND.voteYes();
        else if (m.vote === 'no') window.SOUND.voteNo();
        else window.SOUND.voteAbs();
      }
      if (idx >= state.members.length) {
        clearInterval(timer);
        setTimeout(finishVote, 450);
      }
    }, 90);
  }

  function finishVote() {
    const b = state.activeBill;
    const yes = state.members.filter(m => m.vote === 'yes').length;
    const abs = state.members.filter(m => m.vote === 'abs').length;
    const no  = state.members.filter(m => m.vote === 'no').length;
    const need = b.type === 'special' ? Math.ceil((state.members.length * 2) / 3) : Math.floor(state.members.length / 2) + 1;
    const passed = yes >= need;

    applyFx(passed ? b.passFx : b.failFx);
    state.eveningReports.push({ title: b.title, passed, yes, no, abs });
    log(`${passed ? 'Thông qua' : 'Bác bỏ'} "${b.title}" (${yes}/${state.members.length} Thuận).`, passed ? 'good' : 'bad');

    els.resultTitle.textContent = passed ? 'ĐỀ ÁN ĐƯỢC THÔNG QUA' : 'ĐỀ ÁN BỊ BÁC BỎ';
    els.resultBody.innerHTML = `
      <div class="bill-name">${b.title}</div>
      <p>Kết quả: <b class="val-green">${yes} Thuận</b> • <b class="val-gold">${abs} Trắng</b> • <b class="val-red">${no} Chống</b> (cần ${need})</p>
      <div class="vote-summary-bar">
        <div class="vs-yes" style="width:${(yes/14)*100}%"></div>
        <div class="vs-abs" style="width:${(abs/14)*100}%"></div>
        <div class="vs-no" style="width:${(no/14)*100}%"></div>
      </div>
    `;
    els.resultModal.classList.remove('hidden');
  }

  function afterVoteModal() {
    els.resultModal.classList.add('hidden');
    if (state.tension >= 100) {
      alert('Bạo loạn xã hội đạt 100%! Nhiệm kỳ của bạn kết thúc.');
      location.reload();
      return;
    }
    if (state.activeBillIndex + 1 < state.selectedBills.length) {
      state.activeBillIndex++;
      state.activeBill = state.selectedBills[state.activeBillIndex];
      state.phase = 'afternoon';
      state.timeStr = '15:30';
      state.members.forEach(m => m.vote = null);
      updateHUD();
    } else {
      state.phase = 'evening';
      state.timeStr = '20:00';
      state.eveningTicker = state.eveningReports.map(r => `${r.passed ? 'THÔNG QUA' : 'BÁC BỎ'}: ${r.title} (${r.yes} Thuận - ${r.no} Chống)`).join('   •   ');
      window.SOUND.tv();
      updateHUD();
    }
  }

  function getCanvasPos(e) {
    const r = els.sceneCanvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (els.sceneCanvas.width / r.width),
      y: (e.clientY - r.top) * (els.sceneCanvas.height / r.height)
    };
  }

  function initEvents() {
    els.btnSound.onclick = () => { els.btnSound.textContent = window.SOUND.toggle() ? '🔊' : '🔇'; };
    els.btnCloseBills.onclick = () => els.billsModal.classList.add('hidden');
    els.btnConfirmBills.onclick = () => { els.billsModal.classList.add('hidden'); updateHUD(); };
    els.btnCloseLetters.onclick = () => els.lettersModal.classList.add('hidden');
    els.btnCloseLettersFoot.onclick = () => els.lettersModal.classList.add('hidden');
    els.btnResultContinue.onclick = afterVoteModal;

    els.btnSecondaryAction.onclick = () => {
      if (state.phase === 'afternoon' && state.capital >= 8) {
        state.capital -= 8;
        state.tension = clamp(state.tension - 7);
        state.legitimacy = clamp(state.legitimacy + 3);
        window.SOUND.click();
        log('Hạ nhiệt sớm hội trường (-7% Bất ổn, +3% Uy tín).', 'good');
        updateHUD();
      }
    };

    els.btnMainAction.onclick = () => {
      if (state.phase === 'morning') startAfternoon();
      else if (state.phase === 'afternoon') runVote();
      else if (state.phase === 'evening') {
        if (state.week >= state.maxWeeks) {
          alert(`Hoàn tất 12 kỳ họp! Quỹ ngầm: ${state.money} tỷ | Uy tín: ${state.legitimacy}% | Bất ổn: ${state.tension}%`);
          location.reload();
        } else {
          state.week++;
          setupMorning();
        }
      }
    };

    els.sceneCanvas.addEventListener('mousemove', e => {
      const { x, y } = getCanvasPos(e);
      const hit = window.SCENE_RENDERER.pickAt(x, y, state);
      if (hit && hit.kind === 'bills') {
        window.SCENE_RENDERER.setHovered('bills');
        els.pixelTooltip.innerHTML = `<div class="tt-name">📂 Chồng hồ sơ luật</div><div class="tt-note">Nhấp để mở danh sách đề án và chọn tối đa 2 nội dung bỏ phiếu chiều nay.</div>`;
        els.pixelTooltip.style.left = `${Math.min(window.innerWidth - 265, e.clientX + 14)}px`;
        els.pixelTooltip.style.top = `${Math.min(window.innerHeight - 100, e.clientY + 14)}px`;
        els.pixelTooltip.classList.remove('hidden');
      } else if (hit && hit.kind === 'letters') {
        window.SCENE_RENDERER.setHovered('letters');
        const unread = state.letters.filter(l => !l.handled);
        const preview = unread.length
          ? unread.map(l => `• ${l.sender}: <b>+${l.money} tỷ</b>`).join('<br>')
          : 'Tất cả thư mật sáng nay đã xử lý.';
        els.pixelTooltip.innerHTML = `<div class="tt-name">✉ Thư mật "đi đêm"</div><div class="tt-note">${preview}<br><i style="color:#ffd97d">Nhấp để mở đọc &amp; quyết định</i></div>`;
        els.pixelTooltip.style.left = `${Math.min(window.innerWidth - 265, e.clientX + 14)}px`;
        els.pixelTooltip.style.top = `${Math.min(window.innerHeight - 140, e.clientY + 14)}px`;
        els.pixelTooltip.classList.remove('hidden');
      } else if (hit && hit.kind === 'npc') {
        const m = hit.npc;
        window.SCENE_RENDERER.setHovered(`npc_${m.id}`);
        const lc = m.loyalty >= 65 ? 'val-green' : (m.loyalty >= 40 ? 'val-gold' : 'val-red');
        els.pixelTooltip.innerHTML = `
          <div class="tt-head">
            <canvas id="ttAv" width="38" height="38" class="tt-avatar"></canvas>
            <div><div class="tt-name">${m.name}</div><div class="tt-sub">${m.label} • Phe ${m.faction}</div></div>
          </div>
          <div class="tt-row"><span>Thân thiện:</span><b class="${lc}">${m.loyalty}%</b></div>
        `;
        const av = $('ttAv');
        if (av) window.SCENE_RENDERER.drawMiniPortrait(m, av.getContext('2d'), 38);
        els.pixelTooltip.style.left = `${Math.min(window.innerWidth - 265, e.clientX + 14)}px`;
        els.pixelTooltip.style.top = `${Math.min(window.innerHeight - 110, e.clientY + 14)}px`;
        els.pixelTooltip.classList.remove('hidden');
      } else {
        window.SCENE_RENDERER.setHovered(null);
        els.pixelTooltip.classList.add('hidden');
      }
    });

    els.sceneCanvas.addEventListener('mouseleave', () => {
      window.SCENE_RENDERER.setHovered(null);
      els.pixelTooltip.classList.add('hidden');
    });

    els.sceneCanvas.addEventListener('click', e => {
      const { x, y } = getCanvasPos(e);
      const hit = window.SCENE_RENDERER.pickAt(x, y, state);
      if (!hit) return;
      if (hit.kind === 'bills') openBillsModal();
      else if (hit.kind === 'letters') openLettersModal();
      else if (hit.kind === 'npc') {
        state.selectedNpcId = hit.npc.id;
        window.SCENE_RENDERER.setSelectedNpc(hit.npc.id);
        window.SOUND.click();
        renderNpcInspector();
      }
    });
  }

  function loop(ts) {
    window.SCENE_RENDERER.render(state, ts * 0.001);
    requestAnimationFrame(loop);
  }

  window.addEventListener('DOMContentLoaded', () => {
    bindEls();
    state.members = createMembers();
    window.SCENE_RENDERER.init(els.sceneCanvas);
    initEvents();
    setupMorning();
    requestAnimationFrame(loop);
  });
})();
