// Logic chính — Quốc hội bóng tối (Shadow Parliament)
(() => {
  const { COMMITTEES, createNPCs, BILL_POOL, VISITORS } = window.GAME_DATA;

  const state = {
    week: 1,
    maxWeeks: 16, // 4 năm nhiệm kỳ mô phỏng (4 kỳ/năm)
    phase: 'morning', // 'morning' | 'afternoon' | 'evening' | 'voting' | 'ended'
    timeStr: '08:00',
    legitimacy: 68,
    capital: 100,
    tension: 20,
    support: 34,
    npcs: [],
    officeBills: [],
    selectedBillIds: [],
    agendaBills: [],
    activeBillIndex: 0,
    activeBill: null,
    currentThreshold: 31,
    visitor: null,
    visitorResolved: false,
    usedPowersThisBill: { yield: false, cutmic: false, hearing: false },
    selectedNpcId: null,
    gameOver: false,
    isImpeachment: false,
    statsHistory: []
  };

  const els = {};
  let toastTimer = null;

  function $(id) { return document.getElementById(id); }

  function bindEls() {
    [
      'hudAgenda', 'statSupport', 'statLegitimacy', 'statCapital', 'statTension', 'speakerZoneBadge',
      'analogClock', 'clockTime', 'clockPhase', 'btnSound', 'btnOfficeToggle',
      'presentCount', 'thresholdInfo', 'chamberCanvas', 'npcTooltip', 'toastBanner',
      'btnYieldFloor', 'btnCutMic', 'btnGavel', 'btnHearing', 'btnMainAction',
      'billTypeTag', 'activeBillBox', 'selectedTierTag', 'npcInspector', 'eventLog',
      'officeModal', 'officeSubtitle', 'btnCloseOffice', 'selectedBillCount',
      'officeBillsList', 'officeVisitorBox', 'officeWarnText', 'btnStartAfternoon',
      'resultModal', 'resultTitle', 'resultBody', 'btnResultContinue'
    ].forEach(id => els[id] = $(id));
  }

  function showToast(msg, ms = 2400) {
    els.toastBanner.textContent = msg;
    els.toastBanner.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toastBanner.classList.add('hidden'), ms);
  }

  function log(msg, type = '') {
    const div = document.createElement('div');
    div.className = `log-entry ${type}`;
    div.textContent = `[Kỳ ${state.week}] ${msg}`;
    els.eventLog.prepend(div);
  }

  function clamp(v, lo = 0, hi = 100) { return Math.max(lo, Math.min(hi, Math.round(v))); }

  function recalcSupport() {
    state.support = state.npcs.filter(n => n.loyalty >= 65).length;
    const present = state.npcs.filter(n => !n.absent).length;
    const billType = state.isImpeachment ? 'special' : (state.activeBill ? state.activeBill.type : 'normal');
    if (billType === 'special') state.currentThreshold = Math.ceil((present * 2) / 3);
    else state.currentThreshold = Math.floor(present / 2) + 1;
  }

  function updateMood(npc) {
    npc.loyalty = clamp(npc.loyalty);
    npc.mood = npc.loyalty >= 65 ? 'Hòa nhã' : (npc.loyalty >= 40 ? 'Dè dặt' : 'Căng thẳng');
  }

  function getZoneLabel() {
    if (state.support > 30) return { text: 'AN TOÀN', cls: '' };
    if (state.support >= 21) return { text: 'TÊ LIỆT', cls: 'warn' };
    return { text: 'BÁO ĐỘNG ĐỎ', cls: 'danger' };
  }

  function updateHUD() {
    recalcSupport();
    const present = state.npcs.filter(n => !n.absent).length;
    const year = Math.ceil(state.week / 4);
    const phaseLabel = {
      morning: 'BUỔI SÁNG',
      afternoon: 'PHIÊN CHIỀU',
      evening: 'CUỐI CHIỀU',
      voting: 'BIỂU QUYẾT',
      ended: 'KẾT THÚC'
    }[state.phase] || '';

    els.hudAgenda.textContent = `Kỳ họp ${state.week}/${state.maxWeeks} • Năm ${year}/4 • ${state.timeStr}`;
    els.statSupport.textContent = `${state.support}/60`;
    els.statLegitimacy.textContent = `${state.legitimacy}%`;
    els.statCapital.textContent = `${state.capital}`;
    els.statTension.textContent = `${state.tension}%`;

    const z = getZoneLabel();
    els.speakerZoneBadge.textContent = z.text;
    els.speakerZoneBadge.className = `stat-pill status-pill ${z.cls}`;

    els.clockTime.textContent = state.timeStr;
    els.clockPhase.textContent = phaseLabel;
    window.CHAMBER_RENDERER.drawAnalogClock(els.analogClock, state.timeStr);

    els.presentCount.textContent = `Có mặt: ${present}/60`;
    const ruleText = state.isImpeachment
      ? `Phế truất Chủ tịch: ≥2/3 (${state.currentThreshold}/${present})`
      : (state.activeBill && state.activeBill.type === 'special'
        ? `Luật đặc biệt: ≥2/3 (${state.currentThreshold}/${present})`
        : (state.activeBill && state.activeBill.type === 'confidence'
          ? `Lấy phiếu tín nhiệm (${present} có mặt)`
          : `Luật thường: >50% (${state.currentThreshold}/${present})`));
    els.thresholdInfo.textContent = ruleText;

    // Speaker powers availability
    const inDebate = state.phase === 'afternoon';
    els.btnYieldFloor.disabled = !inDebate || state.usedPowersThisBill.yield;
    els.btnCutMic.disabled = !inDebate || state.usedPowersThisBill.cutmic;
    els.btnHearing.disabled = !inDebate || state.usedPowersThisBill.hearing || state.capital < 18;
    els.btnGavel.disabled = !inDebate && state.phase !== 'evening';

    if (state.phase === 'morning') {
      els.btnMainAction.textContent = 'MỞ VĂN PHÒNG SÁNG';
      els.btnMainAction.disabled = false;
    } else if (state.phase === 'afternoon') {
      els.btnMainAction.textContent = 'CHỐT THẢO LUẬN → BIỂU QUYẾT';
      els.btnMainAction.disabled = false;
    } else if (state.phase === 'evening') {
      els.btnMainAction.textContent = 'BẮT ĐẦU BỎ PHIẾU';
      els.btnMainAction.disabled = false;
    } else if (state.phase === 'voting') {
      els.btnMainAction.textContent = 'ĐANG KIỂM PHIẾU...';
      els.btnMainAction.disabled = true;
    }

    renderActiveBillBox();
    renderInspector();
  }

  function renderActiveBillBox() {
    if (state.isImpeachment) {
      els.billTypeTag.textContent = 'PHIÊN BẤT THƯỜNG';
      els.activeBillBox.innerHTML = `
        <div class="bill-name val-red">⚠ BỎ PHIẾU KÍN BÃI NHIỆM CHỦ TỊCH</div>
        <p class="muted">Sự ủng hộ rơi xuống dưới 21 ghế. Nếu ≥2/3 đại biểu có mặt bỏ phiếu chống, bạn sẽ mất ghế ngay lập tức.</p>
      `;
      return;
    }
    if (!state.activeBill) {
      els.billTypeTag.textContent = 'CHƯA CHỌN LUẬT';
      els.activeBillBox.innerHTML = `<p class="muted">Hãy vào <strong>Văn phòng riêng</strong> buổi sáng để chọn 2 dự luật đưa lên nghị trường và giao Ủy ban thẩm tra.</p>`;
      return;
    }
    const b = state.activeBill;
    const comm = COMMITTEES.find(c => c.id === b.assignedCommittee);
    els.billTypeTag.textContent = b.type === 'special' ? 'LUẬT ĐẶC BIỆT (2/3)' : (b.type === 'confidence' ? 'TÍN NHIỆM' : 'LUẬT THƯỜNG (>50%)');
    const chips = state.agendaBills.map((ab, idx) =>
      `<span class="queue-chip ${ab.done ? 'done' : (idx === state.activeBillIndex ? 'active' : '')}">${idx + 1}. ${ab.title.slice(0, 22)}...</span>`
    ).join('');
    els.activeBillBox.innerHTML = `
      <div class="bill-name">${b.title}</div>
      <p class="muted">${b.desc}</p>
      <div class="muted" style="margin-top:4px;">Ủy ban thẩm tra: <b style="color:${comm.color}">${comm.name}</b></div>
      <div class="bill-queue">${chips}</div>
    `;
  }

  function renderInspector() {
    const npc = state.npcs.find(n => n.id === state.selectedNpcId);
    if (!npc) {
      els.selectedTierTag.textContent = '—';
      return;
    }
    els.selectedTierTag.textContent = npc.tier === 1 ? 'VIP • KÉO 4-5 GHẾ' : (npc.tier === 2 ? 'CỐT CÁN' : 'PHỔ THÔNG');
    const lClass = npc.loyalty >= 65 ? 'val-green' : (npc.loyalty >= 40 ? 'val-gold' : 'val-red');
    const canAct = !npc.absent && (state.phase === 'afternoon' || state.phase === 'evening');

    els.npcInspector.innerHTML = `
      <div class="insp-head">
        <canvas id="inspAvatar" width="40" height="40" class="tt-avatar"></canvas>
        <div>
          <div class="tt-name">${npc.name}</div>
          <div class="tt-sub">${npc.role}</div>
          <div class="tt-sub" style="color:${npc.committeeColor}">${npc.committeeName}</div>
        </div>
      </div>
      <div class="insp-stat-grid">
        <div class="insp-box"><span>Thân thiện</span><b class="${lClass}">${npc.loyalty}% (${npc.mood})</b></div>
        <div class="insp-box"><span>Trạng thái</span><b>${npc.absent ? 'Vắng mặt' : (npc.investigated && npc.hasScandal ? '⚠ Bị lộ Scandal' : 'Đang dự họp')}</b></div>
      </div>
      <div class="insp-actions">
        <button class="btn-npc" id="actLobby" ${!canAct || state.capital < 10 ? 'disabled' : ''}>
          🤝 Đàm phán hậu trường<small>-10 Quyền lực • +12% (+VIP kéo khối)</small>
        </button>
        <button class="btn-npc" id="actInvestigate" ${!canAct || state.capital < 14 || npc.investigated ? 'disabled' : ''}>
          🕵 Điều tra Scandal<small>-14 Quyền lực • Răn đe / ép phiếu</small>
        </button>
        <button class="btn-npc" id="actPressure" ${!canAct || state.capital < 6 ? 'disabled' : ''}>
          🎭 Mặc cả / Ép ghế<small>-6 Quyền lực • -2 Uy tín • +10%</small>
        </button>
        <button class="btn-npc" id="actExcuse" ${npc.absent || state.capital < 12 ? 'disabled' : ''}>
          🚪 Cho phép vắng<small>-12 Quyền lực • Giảm mẫu số</small>
        </button>
      </div>
    `;
    const av = $('inspAvatar');
    if (av) window.CHAMBER_RENDERER.drawMiniPortraitToCanvas(npc, av.getContext('2d'), 40);

    const bLobby = $('actLobby');
    const bInv = $('actInvestigate');
    const bPress = $('actPressure');
    const bExc = $('actExcuse');

    if (bLobby) bLobby.onclick = () => doNpcAction(npc, 'lobby');
    if (bInv) bInv.onclick = () => doNpcAction(npc, 'investigate');
    if (bPress) bPress.onclick = () => doNpcAction(npc, 'pressure');
    if (bExc) bExc.onclick = () => doNpcAction(npc, 'excuse');
  }

  function applyVipRipple(npc, delta) {
    if (npc.tier !== 1) return 0;
    const followers = state.npcs.filter(n => !n.absent && n.committee === npc.committee && n.tier > 1 && n.id !== npc.id).slice(0, 5);
    followers.forEach(f => {
      f.loyalty += Math.round(delta * 0.65);
      updateMood(f);
      window.CHAMBER_RENDERER.addRipple(f.x, f.y, npc.committeeColor);
    });
    return followers.length;
  }

  function doNpcAction(npc, type) {
    window.SOUND.click();
    if (type === 'lobby') {
      state.capital -= 10;
      npc.loyalty += 12;
      updateMood(npc);
      const count = applyVipRipple(npc, 12);
      window.CHAMBER_RENDERER.addRipple(npc.x, npc.y, '#38c172');
      log(`Đàm phán thành công với ${npc.name}${count ? ` (kéo theo ${count} đại biểu)` : ''}.`, 'good');
      showToast(`${npc.name} tăng thiện cảm${count ? ` • Kéo theo ${count} ghế!` : ''}`);
    } else if (type === 'investigate') {
      state.capital -= 14;
      npc.investigated = true;
      if (npc.hasScandal) {
        npc.loyalty = Math.max(npc.loyalty, 82);
        updateMood(npc);
        applyVipRipple(npc, 10);
        window.CHAMBER_RENDERER.addRipple(npc.x, npc.y, '#ff545b');
        log(`Phát hiện Scandal của ${npc.name}! Ghế này lập tức nhượng bộ.`, 'warn');
        showToast(`Lộ Scandal của ${npc.name} — đã nắm thóp!`);
      } else {
        state.legitimacy = clamp(state.legitimacy - 3);
        npc.loyalty -= 8;
        updateMood(npc);
        log(`Điều tra ${npc.name} không có sai phạm (-3% Uy tín).`, 'bad');
        showToast(`${npc.name} trong sạch, tỏ ra bất mãn!`);
      }
    } else if (type === 'pressure') {
      state.capital -= 6;
      state.legitimacy = clamp(state.legitimacy - 2);
      npc.loyalty += 10;
      updateMood(npc);
      window.CHAMBER_RENDERER.addRipple(npc.x, npc.y, '#f0b429');
      log(`Dùng sức ép hành lang với ${npc.name} (-2% Uy tín).`, 'warn');
      showToast(`${npc.name} nhượng bộ trước sức ép.`);
    } else if (type === 'excuse') {
      state.capital -= 12;
      npc.absent = true;
      npc.vote = null;
      log(`${npc.name} được duyệt vắng mặt — mẫu số biểu quyết giảm.`, 'warn');
      showToast(`${npc.name} rời hội trường.`);
    }
    updateHUD();
  }

  function setupMorning() {
    state.phase = 'morning';
    state.timeStr = '08:00';
    state.isImpeachment = false;
    state.agendaBills = [];
    state.activeBill = null;
    state.selectedBillIds = [];
    state.activeBillIndex = 0;
    state.visitorResolved = false;

    // Reset votes & slight natural attendance drift
    state.npcs.forEach(n => {
      n.vote = null;
      n.absent = Math.random() < 0.04; // occasional absent seat for dynamic math
    });

    // Draw 4 bills for office morning
    const shuffled = [...BILL_POOL].sort(() => Math.random() - 0.5);
    state.officeBills = shuffled.slice(0, 4).map(b => ({ ...b, assignedCommittee: b.committee }));
    state.visitor = VISITORS[(state.week - 1) % VISITORS.length];

    updateHUD();
    openOfficeModal();
  }

  function openOfficeModal() {
    els.officeSubtitle.textContent = `Kỳ họp ${state.week} • Buổi sáng 08:00 — Chọn đúng 2 dự luật đưa lên lịch họp và giao Ủy ban thẩm tra.`;
    renderOfficeBills();
    renderVisitor();
    els.officeModal.classList.remove('hidden');
  }

  function renderOfficeBills() {
    els.selectedBillCount.textContent = `${state.selectedBillIds.length}`;
    els.btnStartAfternoon.disabled = state.selectedBillIds.length !== 2 || state.phase !== 'morning';
    els.officeWarnText.textContent = state.selectedBillIds.length === 2
      ? 'Đã chọn đủ 2 dự luật. Sẵn sàng khai mạc phiên chiều.'
      : 'Chọn đúng 2 dự luật để bắt đầu Phiên chiều.';

    els.officeBillsList.innerHTML = state.officeBills.map(b => {
      const sel = state.selectedBillIds.includes(b.id);
      const typeLabel = b.type === 'special' ? 'Đặc biệt (2/3)' : (b.type === 'confidence' ? 'Tín nhiệm' : 'Thường (>50%)');
      const opts = COMMITTEES.map(c =>
        `<option value="${c.id}" ${b.assignedCommittee === c.id ? 'selected' : ''}>${c.short}</option>`
      ).join('');
      return `
        <div class="office-bill ${sel ? 'selected' : ''}" data-bill-id="${b.id}">
          <div class="ob-head">
            <div class="ob-title">${sel ? '✅ ' : '☐ '}${b.title}</div>
            <span class="tag-pill">${typeLabel}</span>
          </div>
          <div class="ob-desc">${b.desc}</div>
          <div class="ob-meta">
            <span>${b.isRelief ? '⚠ Luật cứu trợ (ngâm sẽ tăng Bất ổn)' : 'Dự luật định kỳ'}</span>
            <label onclick="event.stopPropagation()">Ủy ban thẩm tra:
              <select class="ob-select" data-comm-bill="${b.id}">${opts}</select>
            </label>
          </div>
        </div>
      `;
    }).join('');

    els.officeBillsList.querySelectorAll('.office-bill').forEach(card => {
      card.onclick = () => {
        if (state.phase !== 'morning') return;
        const id = card.dataset.billId;
        if (state.selectedBillIds.includes(id)) {
          state.selectedBillIds = state.selectedBillIds.filter(x => x !== id);
        } else if (state.selectedBillIds.length < 2) {
          state.selectedBillIds.push(id);
        } else {
          showToast('Chỉ được chọn tối đa 2 dự luật mỗi kỳ!');
        }
        window.SOUND.click();
        renderOfficeBills();
      };
    });

    els.officeBillsList.querySelectorAll('.ob-select').forEach(sel => {
      sel.onchange = () => {
        const bill = state.officeBills.find(b => b.id === sel.dataset.commBill);
        if (bill) bill.assignedCommittee = sel.value;
      };
    });
  }

  function renderVisitor() {
    if (!state.visitor) return;
    if (state.visitorResolved) {
      els.officeVisitorBox.innerHTML = `<div class="visitor-title">${state.visitor.title}</div><p class="muted">Đã tiếp xong khách mật buổi sáng nay.</p>`;
      return;
    }
    const btns = state.visitor.choices.map((ch, idx) =>
      `<button class="btn-npc" data-vchoice="${idx}">${ch.label}</button>`
    ).join('');
    els.officeVisitorBox.innerHTML = `
      <div class="visitor-title">${state.visitor.title}</div>
      <p class="muted">"${state.visitor.quote}"</p>
      <div class="visitor-actions">${btns}</div>
    `;
    els.officeVisitorBox.querySelectorAll('[data-vchoice]').forEach(btn => {
      btn.onclick = () => {
        const ch = state.visitor.choices[Number(btn.dataset.vchoice)];
        const fx = ch.fx;
        if (fx.cap) state.capital = Math.max(0, state.capital + fx.cap);
        if (fx.leg) state.legitimacy = clamp(state.legitimacy + fx.leg);
        if (fx.ten) state.tension = clamp(state.tension + fx.ten);
        if (fx.commBoost) {
          state.npcs.filter(n => n.committee === fx.commBoost.id).forEach(n => {
            n.loyalty += fx.commBoost.delta; updateMood(n);
          });
        }
        if (fx.vipBoost) {
          state.npcs.filter(n => n.tier === 1).forEach(n => { n.loyalty += fx.vipBoost; updateMood(n); });
        }
        if (fx.revealScandals) {
          state.npcs.filter(n => n.hasScandal && !n.investigated).slice(0, fx.revealScandals).forEach(n => n.investigated = true);
        }
        if (fx.fullAttendance) state.npcs.forEach(n => n.absent = false);
        if (fx.absents) {
          state.npcs.filter(n => !n.absent && n.tier === 3).slice(0, fx.absents).forEach(n => n.absent = true);
        }
        state.visitorResolved = true;
        window.SOUND.paper();
        log(`Tiếp mật ${state.visitor.title}: ${ch.label}.`, 'warn');
        renderVisitor();
        updateHUD();
      };
    });
  }

  function startAfternoon() {
    if (state.selectedBillIds.length !== 2) return;
    const chosen = state.officeBills.filter(b => state.selectedBillIds.includes(b.id));
    const shelved = state.officeBills.filter(b => !state.selectedBillIds.includes(b.id));

    // Apply shelve penalty
    shelved.forEach(b => {
      if (b.shelvePenalty) {
        if (b.shelvePenalty.leg) state.legitimacy = clamp(state.legitimacy + b.shelvePenalty.leg);
        if (b.shelvePenalty.ten) state.tension = clamp(state.tension + b.shelvePenalty.ten);
      }
      if (b.isRelief) log(`Đã ngâm dự luật cứu trợ "${b.title}" — Bất ổn tăng!`, 'bad');
    });

    state.agendaBills = chosen.map(b => ({ ...b, done: false }));
    state.activeBillIndex = 0;
    state.activeBill = state.agendaBills[0];
    state.phase = 'afternoon';
    state.timeStr = '14:00';
    state.usedPowersThisBill = { yield: false, cutmic: false, hearing: false };
    state.npcs.forEach(n => n.vote = null);

    els.officeModal.classList.add('hidden');
    window.CHAMBER_RENDERER.triggerGavel();
    window.SOUND.gavel();
    log(`Khai mạc phiên chiều. Thảo luận: "${state.activeBill.title}".`, 'good');
    showToast('Phiên chiều bắt đầu! Hãy điều phối hội trường.');
    updateHUD();
  }

  function useSpeakerPower(power) {
    if (power === 'yield') {
      state.usedPowersThisBill.yield = true;
      state.legitimacy = clamp(state.legitimacy + 3);
      state.npcs.filter(n => !n.absent && n.committee === state.activeBill.assignedCommittee).forEach(n => {
        n.loyalty += 5; updateMood(n);
      });
      window.SOUND.click();
      log(`Điều phối phát biểu ưu tiên Ủy ban thẩm tra (+3% Uy tín).`, 'good');
      showToast('Đã điều phối phát biểu — không khí ôn hòa hơn.');
    } else if (power === 'cutmic') {
      state.usedPowersThisBill.cutmic = true;
      state.legitimacy = clamp(state.legitimacy - 6);
      window.CHAMBER_RENDERER.triggerMicCut();
      window.SOUND.cutMic();
      // Silence top 3 hostile NPCs slightly in effectiveness
      const hostiles = state.npcs.filter(n => !n.absent && n.loyalty < 45).slice(0, 4);
      hostiles.forEach(h => { h.loyalty += 9; updateMood(h); window.CHAMBER_RENDERER.addRipple(h.x, h.y, '#ff545b'); });
      log(`Ngắt mic phe đối lập (-6% Uy tín Thể chế).`, 'warn');
      showToast('Đã ngắt mic! Phe đối lập tạm im lặng.');
    } else if (power === 'hearing') {
      if (state.capital < 18) return;
      state.usedPowersThisBill.hearing = true;
      state.capital -= 18;
      window.SOUND.gavel();
      const target = state.npcs.find(n => !n.absent && n.hasScandal && !n.investigated) || state.npcs.find(n => !n.absent && n.tier === 1 && n.loyalty < 65);
      if (target) {
        target.investigated = true;
        target.loyalty = Math.min(100, target.loyalty + 20);
        updateMood(target);
        applyVipRipple(target, 14);
        window.CHAMBER_RENDERER.addRipple(target.x, target.y, '#a779e9');
        log(`Triệu tập điều trần ${target.name} — gây chấn động hội trường!`, 'warn');
        showToast(`Điều trần nhắm vào ${target.name}!`);
      }
    } else if (power === 'gavel') {
      window.CHAMBER_RENDERER.triggerGavel();
      window.SOUND.gavel();
      if (state.phase === 'afternoon') {
        state.phase = 'evening';
        state.timeStr = '17:30';
        log(`Gõ búa chốt thảo luận — chuyển sang phiên biểu quyết.`, 'good');
        showToast('Chốt thảo luận! Sẵn sàng bấm Bắt đầu bỏ phiếu.');
      } else if (state.phase === 'evening') {
        runVotingRollCall();
      }
    }
    updateHUD();
  }

  function computeNpcVote(npc, bill, isImpeach) {
    if (npc.absent) return null;
    if (isImpeach) {
      // For impeachment: 'yes' = VOTE AGAINST SPEAKER (remove), 'no' = keep speaker
      const score = (100 - npc.loyalty) + (state.tension * 0.25) - (state.legitimacy * 0.18) + (Math.random() * 14 - 7);
      return score >= 52 ? 'yes' : (score >= 40 ? 'abs' : 'no');
    }
    const commBonus = (bill.favorBias && bill.favorBias[npc.committee]) || 0;
    const assignedBonus = bill.assignedCommittee === npc.committee ? 8 : 0;
    const score = npc.loyalty + commBonus + assignedBonus + (Math.random() * 16 - 8);
    if (score >= 60) return 'yes';
    if (score >= 44) return 'abs';
    return 'no';
  }

  function runVotingRollCall() {
    state.phase = 'voting';
    state.timeStr = '18:30';
    state.npcs.forEach(n => n.vote = null);
    updateHUD();

    const presentNpcs = state.npcs.filter(n => !n.absent);
    let idx = 0;

    const timer = setInterval(() => {
      const batch = presentNpcs.slice(idx, idx + 3);
      batch.forEach(npc => {
        npc.vote = computeNpcVote(npc, state.activeBill, state.isImpeachment);
        if (npc.vote === 'yes') window.SOUND.voteYes();
        else if (npc.vote === 'no') window.SOUND.voteNo();
        else window.SOUND.voteAbs();
      });
      idx += 3;
      if (idx >= presentNpcs.length) {
        clearInterval(timer);
        setTimeout(finalizeVote, 550);
      }
    }, 65);
  }

  function finalizeVote() {
    const present = state.npcs.filter(n => !n.absent).length;
    const yes = state.npcs.filter(n => !n.absent && n.vote === 'yes').length;
    const abs = state.npcs.filter(n => !n.absent && n.vote === 'abs').length;
    const no  = state.npcs.filter(n => !n.absent && n.vote === 'no').length;
    const need = state.currentThreshold;

    if (state.isImpeachment) {
      if (yes >= need) {
        window.SOUND.alert();
        showEndScreen(false, 'BỊ PHẾ TRUẤT!', `Tại phiên họp bất thường, ${yes}/${present} đại biểu có mặt (≥2/3) đã bỏ phiếu kín bãi nhiệm bạn khỏi ghế Chủ tịch Quốc hội.`);
        return;
      } else {
        state.legitimacy = clamp(state.legitimacy + 6);
        state.npcs.filter(n => !n.absent).forEach(n => { n.loyalty += 5; updateMood(n); });
        state.isImpeachment = false;
        showResultModal('VƯỢT QUA BỎ PHIẾU BÃI NHIỆM!', `
          <p>Chỉ có <b>${yes}/${present}</b> phiếu bãi nhiệm (không đủ ngưỡng ${need}). Bạn giữ được chiếc búa Chủ tọa trong gang tấc!</p>
          ${renderVoteBar(yes, abs, no, present)}
        `, () => finishDayNewspaper(`Chủ tịch trụ vững sau phiên bỏ phiếu kín (${yes}/${present} phiếu chống).`));
        return;
      }
    }

    const bill = state.activeBill;
    const passed = yes >= need;
    let headline = '';
    const deltas = [];

    if (bill.type === 'confidence') {
      const level = yes >= present * 0.65 ? 'TÍN NHIỆM CAO' : (yes >= present * 0.45 ? 'TÍN NHIỆM TRUNG BÌNH' : 'TÍN NHIỆM THẤP');
      headline = `Kết quả Lấy phiếu Tín nhiệm: ${level} (${yes}/${present})`;
      const fx = yes >= present * 0.45 ? bill.passEffect : bill.failEffect;
      applyFx(fx, deltas);
    } else if (passed) {
      headline = `Quốc hội THÔNG QUA: ${bill.title}`;
      applyFx(bill.passEffect, deltas);
      log(`Thông qua "${bill.title}" (${yes}/${present} Thuận).`, 'good');
    } else {
      headline = `Quốc hội BÁC BỎ: ${bill.title}`;
      applyFx(bill.failEffect, deltas);
      log(`Bác bỏ "${bill.title}" (${yes}/${present} Thuận, cần ${need}).`, 'bad');
    }

    bill.done = true;
    showResultModal(passed || bill.type === 'confidence' ? 'KẾT QUẢ BIỂU QUYẾT' : 'DỰ LUẬT BỊ BÁC BỎ', `
      <div class="bill-name">${bill.title}</div>
      <p>${headline} — Ngưỡng cần: <b>${need}/${present}</b> có mặt.</p>
      ${renderVoteBar(yes, abs, no, present)}
      <div class="np-deltas">${deltas.map(d => `<span class="delta-chip">${d}</span>`).join('')}</div>
    `, () => {
      // Check social tension defeat
      if (state.tension >= 100) {
        showEndScreen(false, 'BẠO LOẠN ĐƯỜNG PHỐ!', 'Độ bất ổn xã hội chạm đỉnh 100%. Người dân tràn vào tòa nhà Quốc hội — nhiệm kỳ sụp đổ.');
        return;
      }

      // Check next bill on agenda or end of day
      if (state.activeBillIndex + 1 < state.agendaBills.length) {
        state.activeBillIndex++;
        state.activeBill = state.agendaBills[state.activeBillIndex];
        state.phase = 'afternoon';
        state.timeStr = '15:30';
        state.usedPowersThisBill = { yield: false, cutmic: false, hearing: false };
        state.npcs.forEach(n => n.vote = null);
        updateHUD();
        showToast(`Chuyển sang dự luật thứ 2: ${state.activeBill.title}`);
      } else {
        recalcSupport();
        if (state.support < 21) {
          triggerImpeachmentVote();
        } else {
          finishDayNewspaper(headline);
        }
      }
    });
  }

  function applyFx(fx, deltas) {
    if (!fx) return;
    if (fx.leg) { state.legitimacy = clamp(state.legitimacy + fx.leg); deltas.push(`Uy tín ${fx.leg > 0 ? '+' : ''}${fx.leg}%`); }
    if (fx.ten) { state.tension = clamp(state.tension + fx.ten); deltas.push(`Bất ổn ${fx.ten > 0 ? '+' : ''}${fx.ten}%`); }
    if (fx.cap) { state.capital = Math.max(0, state.capital + fx.cap); deltas.push(`Quyền lực ${fx.cap > 0 ? '+' : ''}${fx.cap}`); }
    if (fx.sup) {
      state.npcs.slice().sort(() => Math.random() - 0.5).slice(0, Math.abs(fx.sup) * 2).forEach(n => {
        n.loyalty += fx.sup > 0 ? 7 : -7; updateMood(n);
      });
      deltas.push(`Ảnh hưởng ${fx.sup > 0 ? '+' : ''}${fx.sup}`);
    }
  }

  function renderVoteBar(yes, abs, no, present) {
    const yp = (yes / Math.max(1, present)) * 100;
    const ap = (abs / Math.max(1, present)) * 100;
    const np = (no / Math.max(1, present)) * 100;
    return `
      <div class="vote-summary-bar">
        <div class="vs-yes" style="width:${yp}%"></div>
        <div class="vs-abs" style="width:${ap}%"></div>
        <div class="vs-no" style="width:${np}%"></div>
      </div>
      <div class="muted">Thuận: <b class="val-green">${yes}</b> • Trắng: <b class="val-gold">${abs}</b> • Chống: <b class="val-red">${no}</b></div>
    `;
  }

  function triggerImpeachmentVote() {
    window.SOUND.alert();
    state.isImpeachment = true;
    state.phase = 'evening';
    state.timeStr = '20:00';
    state.npcs.forEach(n => n.vote = null);
    updateHUD();
    showToast('⚠ BÁO ĐỘNG ĐỎ: Dưới 21 ghế ủng hộ! Kích hoạt bỏ phiếu bãi nhiệm!', 4000);
    log('Báo động đỏ! Phiên họp bất thường bãi nhiệm Chủ tịch được triệu tập.', 'bad');
  }

  function finishDayNewspaper(headline) {
    state.timeStr = '20:30';
    state.phase = 'evening';
    updateHUD();

    const tone = state.tension >= 70
      ? 'Đường phố sôi sục lo ngại bất ổn. Giới quan sát cảnh báo nghị trường đang mất kiểm soát.'
      : (state.legitimacy >= 70
        ? 'Dư luận đánh giá cao tính minh bạch và bản lĩnh điều hành của ghế Chủ tọa.'
        : 'Các phe phái hậu trường đang âm thầm vận động cho kỳ họp tiếp theo.');

    showResultModal('NHẬT BÁO NGHỊ TRƯỜNG — CUỐI NGÀY', `
      <div class="newspaper">
        <div class="np-mast">THỜI BÁO QUỐC HỘI • SỐ ${state.week}</div>
        <div class="np-headline">${headline}</div>
        <p>${tone}</p>
        <div class="np-deltas">
          <span class="delta-chip">Ủng hộ: ${state.support}/60</span>
          <span class="delta-chip">Uy tín: ${state.legitimacy}%</span>
          <span class="delta-chip">Quyền lực: ${state.capital}</span>
          <span class="delta-chip">Bất ổn: ${state.tension}%</span>
        </div>
      </div>
    `, () => {
      if (state.week >= state.maxWeeks) {
        const ending = getEnding();
        showEndScreen(true, ending.title, ending.desc);
      } else {
        state.week++;
        setupMorning();
      }
    });
  }

  function getEnding() {
    if (state.legitimacy >= 72 && state.tension <= 35) {
      return { title: 'NGƯỜI BẢO VỆ THỂ CHẾ', desc: 'Bạn hoàn tất 4 năm nhiệm kỳ với uy tín cao và xã hội ổn định. Tên tuổi bạn được ghi nhận như biểu tượng pháp quyền.' };
    }
    if (state.capital >= 120 && state.support >= 38) {
      return { title: 'ÔNG TRÙM NGHỊ TRƯỜNG', desc: 'Mọi đường dây quyền lực đều nằm trong tay bạn. Không một dự luật nào vượt qua được chiếc búa gỗ nếu thiếu cái gật đầu của Chủ tịch.' };
    }
    if (state.support >= 34) {
      return { title: 'BÀN ĐẠP QUYỀN LỰC TỐI CAO', desc: 'Với sự hậu thuẫn vững chắc từ các ủy ban chủ chốt, ghế Chủ tịch chỉ là bước đệm cho đỉnh cao quyền lực tiếp theo.' };
    }
    return { title: 'CHÍNH KHÁCH SINH TỒN', desc: 'Giữa muôn trùng sóng gió và thỏa hiệp hậu trường, bạn vẫn giữ được ghế đến cuối nhiệm kỳ 4 năm.' };
  }

  function showEndScreen(win, title, desc) {
    state.gameOver = true;
    state.phase = 'ended';
    showResultModal(win ? 'HOÀN TẤT NHIỆM KỲ 4 NĂM' : 'NHIỆM KỲ SỤP ĐỔ', `
      <h3 style="color:${win ? '#7ef0a6' : '#ff8e92'};margin-top:0">${title}</h3>
      <p>${desc}</p>
      <div class="np-deltas">
        <span class="delta-chip">Ủng hộ cuối: ${state.support}/60</span>
        <span class="delta-chip">Uy tín: ${state.legitimacy}%</span>
        <span class="delta-chip">Quyền lực: ${state.capital}</span>
        <span class="delta-chip">Bất ổn: ${state.tension}%</span>
      </div>
    `, () => location.reload());
    els.btnResultContinue.textContent = 'CHƠI LẠI TỪ ĐẦU';
  }

  let onResultCallback = null;
  function showResultModal(title, html, cb) {
    els.resultTitle.textContent = title;
    els.resultBody.innerHTML = html;
    els.btnResultContinue.textContent = 'TIẾP TỤC';
    onResultCallback = cb;
    els.resultModal.classList.remove('hidden');
  }

  function getCanvasMousePos(e) {
    const rect = els.chamberCanvas.getBoundingClientRect();
    const scaleX = els.chamberCanvas.width / rect.width;
    const scaleY = els.chamberCanvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  function initEvents() {
    els.btnSound.onclick = () => {
      const on = window.SOUND.toggle();
      els.btnSound.textContent = on ? '🔊' : '🔇';
    };
    els.btnOfficeToggle.onclick = () => {
      if (state.phase === 'morning') openOfficeModal();
      else showToast('Văn phòng riêng mở vào buổi sáng trước phiên họp.');
    };
    els.btnCloseOffice.onclick = () => els.officeModal.classList.add('hidden');
    els.btnStartAfternoon.onclick = startAfternoon;

    els.btnYieldFloor.onclick = () => useSpeakerPower('yield');
    els.btnCutMic.onclick = () => useSpeakerPower('cutmic');
    els.btnGavel.onclick = () => useSpeakerPower('gavel');
    els.btnHearing.onclick = () => useSpeakerPower('hearing');

    els.btnMainAction.onclick = () => {
      if (state.phase === 'morning') openOfficeModal();
      else if (state.phase === 'afternoon') useSpeakerPower('gavel');
      else if (state.phase === 'evening') runVotingRollCall();
    };

    els.btnResultContinue.onclick = () => {
      els.resultModal.classList.add('hidden');
      if (onResultCallback) {
        const fn = onResultCallback;
        onResultCallback = null;
        fn();
      }
    };

    els.chamberCanvas.addEventListener('mousemove', e => {
      const { x, y } = getCanvasMousePos(e);
      const npc = window.CHAMBER_RENDERER.pickNPC(x, y, state.npcs);
      window.CHAMBER_RENDERER.setHovered(npc ? npc.id : null);
      if (npc) {
        const lCol = npc.loyalty >= 65 ? 'val-green' : (npc.loyalty >= 40 ? 'val-gold' : 'val-red');
        els.npcTooltip.innerHTML = `
          <div class="tt-head">
            <canvas id="ttAv" width="34" height="34" class="tt-avatar"></canvas>
            <div>
              <div class="tt-name">${npc.name}</div>
              <div class="tt-sub">${npc.role}</div>
            </div>
          </div>
          <div class="tt-row"><span>Khối:</span><b style="color:${npc.committeeColor}">${npc.committeeShort}</b></div>
          <div class="tt-row"><span>Thân thiện:</span><b class="${lCol}">${npc.loyalty}% (${npc.mood})</b></div>
          <div class="tt-row"><span>Trạng thái:</span><b>${npc.absent ? 'Vắng mặt' : (npc.investigated && npc.hasScandal ? 'Lộ Scandal' : 'Có mặt')}</b></div>
        `;
        const av = $('ttAv');
        if (av) window.CHAMBER_RENDERER.drawMiniPortraitToCanvas(npc, av.getContext('2d'), 34);
        els.npcTooltip.style.left = `${Math.min(window.innerWidth - 240, e.clientX + 14)}px`;
        els.npcTooltip.style.top = `${Math.min(window.innerHeight - 130, e.clientY + 14)}px`;
        els.npcTooltip.classList.remove('hidden');
      } else {
        els.npcTooltip.classList.add('hidden');
      }
    });

    els.chamberCanvas.addEventListener('mouseleave', () => {
      window.CHAMBER_RENDERER.setHovered(null);
      els.npcTooltip.classList.add('hidden');
    });

    els.chamberCanvas.addEventListener('click', e => {
      const { x, y } = getCanvasMousePos(e);
      // Clickable gavel on podium
      if (y > els.chamberCanvas.height - 115 && x > els.chamberCanvas.width / 2 + 40 && x < els.chamberCanvas.width / 2 + 100) {
        useSpeakerPower('gavel');
        return;
      }
      const npc = window.CHAMBER_RENDERER.pickNPC(x, y, state.npcs);
      if (npc) {
        state.selectedNpcId = npc.id;
        window.CHAMBER_RENDERER.setSelected(npc.id);
        window.SOUND.click();
        renderInspector();
      }
    });
  }

  function loop(ts) {
    window.CHAMBER_RENDERER.render(state, ts * 0.001);
    requestAnimationFrame(loop);
  }

  function boot() {
    bindEls();
    state.npcs = createNPCs();
    window.CHAMBER_RENDERER.init(els.chamberCanvas);
    window.CHAMBER_RENDERER.layoutSeats(state.npcs);
    initEvents();
    setupMorning();
    requestAnimationFrame(loop);
  }

  window.addEventListener('DOMContentLoaded', boot);
})();
