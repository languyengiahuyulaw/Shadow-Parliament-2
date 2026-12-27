// Canvas 2D Pixel Art Renderer — Hội trường bán nguyệt 60 đại biểu & bục Chủ tọa
window.CHAMBER_RENDERER = (() => {
  let canvas, ctx;
  let gavelAnim = 0; // 0..1
  let micFlash = 0;
  let ripples = []; // { x, y, r, alpha, color }
  let hoveredId = null;
  let selectedId = null;

  function init(el) {
    canvas = el;
    ctx = el.getContext('2d');
    ctx.imageSmoothingEnabled = false;
  }

  function triggerGavel() { gavelAnim = 1.0; }
  function triggerMicCut() { micFlash = 1.0; }
  function addRipple(x, y, color = '#ffd97d') {
    ripples.push({ x, y, r: 8, alpha: 0.95, color });
  }
  function setHovered(id) { hoveredId = id; }
  function setSelected(id) { selectedId = id; }

  function layoutSeats(npcs) {
    const W = canvas.width;
    const cx = W / 2;
    const cy = 415; // anchor for arcs looking from Speaker's podium down

    // Row 1 (12 VIPs), Row 2 (20 Core), Row 3 (28 General)
    const rows = [
      { tier: 1, rx: 245, ry: 92, count: 12, r: 19 },
      { tier: 2, rx: 325, ry: 146, count: 20, r: 16 },
      { tier: 3, rx: 405, ry: 200, count: 28, r: 14 }
    ];

    rows.forEach(row => {
      const list = npcs.filter(n => n.tier === row.tier);
      const startAngle = Math.PI + 0.16;
      const endAngle = 2 * Math.PI - 0.16;
      const step = (endAngle - startAngle) / (list.length - 1);
      list.forEach((npc, i) => {
        const a = startAngle + i * step;
        // subtle aisle gap between the 4 committees
        const gap = Math.floor(i / (list.length / 4)) * 0.035 - 0.052;
        npc.x = Math.round(cx + Math.cos(a + gap) * row.rx);
        npc.y = Math.round(cy + Math.sin(a + gap) * row.ry - 46);
        npc.r = row.r;
      });
    });
  }

  function drawPixelRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawBackdrop(state) {
    const W = canvas.width;
    const H = canvas.height;
    const phase = state.phase; // 'morning' | 'afternoon' | 'evening' | 'voting'

    // Base dark wood hall
    drawPixelRect(0, 0, W, H, '#170f0c');
    drawPixelRect(0, 0, W, 175, '#231510');
    drawPixelRect(0, 170, W, 12, '#4d3221'); // molding
    drawPixelRect(0, 182, W, H - 182, '#3d1518'); // crimson carpet

    // Carpet geometric pattern
    ctx.fillStyle = '#4c1a1e';
    for (let y = 192; y < H; y += 24) {
      for (let x = 20; x < W; x += 48) {
        ctx.fillRect(x, y, 16, 4);
      }
    }

    // Center emblem on carpet
    ctx.strokeStyle = '#9c7432';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(W / 2, 340, 130, 56, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Wall wood paneling
    for (let x = 0; x < W; x += 48) {
      drawPixelRect(x, 0, 2, 170, '#180d0a');
    }

    // Arched windows with time-of-day lighting
    const winColor = phase === 'morning' ? '#f7df99' : (phase === 'afternoon' ? '#e7f2ff' : '#1b2840');
    const glowColor = phase === 'morning'
      ? 'rgba(255, 224, 140, 0.14)'
      : (phase === 'afternoon' ? 'rgba(220, 240, 255, 0.12)' : 'rgba(58, 120, 90, 0.14)');

    [120, 740].forEach(wx => {
      drawPixelRect(wx - 6, 22, 112, 128, '#5a3a25');
      drawPixelRect(wx, 28, 100, 116, winColor);
      // window mullions
      drawPixelRect(wx + 48, 28, 4, 116, '#3a2417');
      drawPixelRect(wx, 82, 100, 4, '#3a2417');
      // moon or sun hint
      if (phase === 'evening' || phase === 'voting') {
        drawPixelRect(wx + 66, 44, 14, 14, '#e6efd8');
      } else if (phase === 'morning') {
        drawPixelRect(wx + 18, 44, 18, 18, '#fff7cc');
      }
      // soft light shaft
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.moveTo(wx, 144);
      ctx.lineTo(wx + 100, 144);
      ctx.lineTo(wx + 155, 310);
      ctx.lineTo(wx - 45, 310);
      ctx.closePath();
      ctx.fill();
    });

    // Green banker lamps for evening/voting
    if (phase === 'evening' || phase === 'voting') {
      [285, 675].forEach(lx => {
        drawPixelRect(lx - 2, 146, 4, 18, '#9b7731');
        drawPixelRect(lx - 12, 138, 24, 10, '#2ea46b');
        ctx.fillStyle = 'rgba(72, 220, 148, 0.18)';
        ctx.beginPath();
        ctx.arc(lx, 152, 34, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Center electronic scoreboard
    const bx = W / 2 - 145;
    drawPixelRect(bx - 6, 20, 302, 108, '#5f3f29');
    drawPixelRect(bx, 26, 290, 96, '#0d1412');
    drawPixelRect(bx + 2, 28, 286, 92, '#101c18');

    ctx.textAlign = 'center';
    ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#d9c08e';
    const title = state.activeBill ? state.activeBill.type === 'special' ? 'BIỂU QUYẾT LUẬT ĐẶC BIỆT (≥2/3)' : (state.activeBill.type === 'confidence' ? 'LẤY PHIẾU TÍN NHIỆM' : 'BIỂU QUYẾT LUẬT THƯỜNG (>50%)') : 'BẢNG ĐIỆN TỬ NGHỊ TRƯỜNG';
    ctx.fillText(title, W / 2, 46);

    const yes = state.npcs.filter(n => !n.absent && n.vote === 'yes').length;
    const abs = state.npcs.filter(n => !n.absent && n.vote === 'abs').length;
    const no  = state.npcs.filter(n => !n.absent && n.vote === 'no').length;
    const present = state.npcs.filter(n => !n.absent).length;

    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = '#4be08a';
    ctx.fillText(`✓${yes}`, W / 2 - 84, 78);
    ctx.fillStyle = '#f5c249';
    ctx.fillText(`?${abs}`, W / 2, 78);
    ctx.fillStyle = '#ff6b70';
    ctx.fillText(`✕${no}`, W / 2 + 84, 78);

    // Threshold bar
    const need = state.currentThreshold || Math.floor(present / 2) + 1;
    drawPixelRect(bx + 20, 92, 250, 12, '#24312b');
    const ratioYes = Math.min(1, yes / Math.max(1, present));
    const ratioNo = Math.min(1, no / Math.max(1, present));
    drawPixelRect(bx + 20, 92, Math.round(250 * ratioYes), 12, '#38c172');
    drawPixelRect(bx + 20 + 250 - Math.round(250 * ratioNo), 92, Math.round(250 * ratioNo), 12, '#e5484d');
    const needX = bx + 20 + Math.round(250 * (need / Math.max(1, present)));
    drawPixelRect(needX, 89, 2, 18, '#ffd97d');

    ctx.font = '10px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#b4c9be';
    ctx.fillText(`Cần: ${need}/${present} có mặt`, W / 2, 114);

    // Potted pixel plants
    [42, W - 78].forEach(px => {
      drawPixelRect(px, 146, 36, 26, '#7a4b2a');
      drawPixelRect(px + 4, 120, 28, 28, '#28643a');
      drawPixelRect(px + 10, 108, 16, 16, '#38864c');
    });
  }

  function drawCurvedDesks() {
    const cx = canvas.width / 2;
    const cy = 415;
    [
      { rx: 418, ry: 212, w: 30, col: '#4a2b1a' },
      { rx: 338, ry: 158, w: 30, col: '#57321e' },
      { rx: 258, ry: 104, w: 32, col: '#663c24' }
    ].forEach(d => {
      ctx.strokeStyle = d.col;
      ctx.lineWidth = d.w;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 44, d.rx, d.ry, 0, Math.PI + 0.12, 2 * Math.PI - 0.12);
      ctx.stroke();

      ctx.strokeStyle = '#9a6e38';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 44, d.rx + d.w / 2 - 2, d.ry + d.w / 2 - 2, 0, Math.PI + 0.12, 2 * Math.PI - 0.12);
      ctx.stroke();
    });
  }

  function drawMiniPortraitToCanvas(npc, targetCtx, size = 32) {
    targetCtx.clearRect(0, 0, size, size);
    const s = size / 16;
    targetCtx.fillStyle = '#241712';
    targetCtx.fillRect(0, 0, size, size);
    // shoulders / suit
    targetCtx.fillStyle = npc.suit;
    targetCtx.fillRect(2*s, 10*s, 12*s, 6*s);
    targetCtx.fillStyle = '#f2ede2';
    targetCtx.fillRect(6*s, 10*s, 4*s, 6*s);
    targetCtx.fillStyle = npc.committeeColor;
    targetCtx.fillRect(7*s, 11*s, 2*s, 5*s);
    // head
    targetCtx.fillStyle = npc.skin;
    targetCtx.fillRect(4*s, 3*s, 8*s, 7*s);
    // hair
    targetCtx.fillStyle = npc.hair;
    targetCtx.fillRect(4*s, 2*s, 8*s, 2*s);
    // eyes
    targetCtx.fillStyle = '#181412';
    targetCtx.fillRect(6*s, 6*s, 1*s, 1*s);
    targetCtx.fillRect(9*s, 6*s, 1*s, 1*s);
    if (npc.glasses) {
      targetCtx.strokeStyle = '#c9a66b';
      targetCtx.lineWidth = Math.max(1, s * 0.5);
      targetCtx.strokeRect(5.5*s, 5.5*s, 2.5*s, 2*s);
      targetCtx.strokeRect(8.5*s, 5.5*s, 2.5*s, 2*s);
    }
  }

  function drawNPC(npc, state, t) {
    const x = npc.x;
    const y = npc.y;
    const isHov = npc.id === hoveredId;
    const isSel = npc.id === selectedId;
    const isVip = npc.tier === 1;

    // Seat frame
    const sw = isVip ? 28 : 22;
    const sh = isVip ? 28 : 22;
    drawPixelRect(x - sw/2, y - sh/2, sw, sh, npc.absent ? '#18100d' : '#261712');
    ctx.strokeStyle = isSel ? '#ffd97d' : (isHov ? '#fff2b2' : npc.committeeColor);
    ctx.lineWidth = (isSel || isHov) ? 2.5 : 1.2;
    ctx.strokeRect(x - sw/2, y - sh/2, sw, sh);

    if (npc.absent) {
      ctx.fillStyle = '#6c5243';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TRỐNG', x, y + 3);
      return;
    }

    // Subtle idle bounce
    const bob = Math.sin(t * 2.5 + npc.id * 0.9) > 0.7 ? -1 : 0;

    // Suit torso
    drawPixelRect(x - 7, y + 2 + bob, 14, 9, npc.suit);
    drawPixelRect(x - 2, y + 2 + bob, 4, 9, '#f2eee4');
    drawPixelRect(x - 1, y + 3 + bob, 2, 7, npc.committeeColor);

    // Head
    drawPixelRect(x - 6, y - 9 + bob, 12, 11, npc.skin);
    drawPixelRect(x - 6, y - 10 + bob, 12, 3, npc.hair);

    // Eyes
    drawPixelRect(x - 3, y - 4 + bob, 2, 2, '#1a1412');
    drawPixelRect(x + 2, y - 4 + bob, 2, 2, '#1a1412');
    if (npc.glasses) {
      ctx.strokeStyle = '#d4b06b';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 4, y - 5 + bob, 4, 3);
      ctx.strokeRect(x + 1, y - 5 + bob, 4, 3);
    }

    // Loyalty indicator dot
    const lCol = npc.loyalty >= 65 ? '#38c172' : (npc.loyalty >= 40 ? '#f0b429' : '#e5484d');
    drawPixelRect(x + sw/2 - 5, y - sh/2 - 2, 6, 6, lCol);

    // VIP crown / pip
    if (isVip) {
      drawPixelRect(x - 5, y - sh/2 - 4, 10, 3, '#ffd97d');
    }

    // Scandal alert badge if exposed
    if (npc.investigated && npc.hasScandal) {
      drawPixelRect(x - sw/2 - 2, y - sh/2 - 2, 7, 7, '#ff3d47');
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', x - sw/2 + 1.5, y - sh/2 + 4);
    }

    // Live vote pill during voting/result
    if (npc.vote) {
      const vCol = npc.vote === 'yes' ? '#38c172' : (npc.vote === 'no' ? '#e5484d' : '#f0b429');
      drawPixelRect(x - 7, y + sh/2 - 1, 14, 5, vCol);
    }
  }

  function drawForegroundPodium(state) {
    const W = canvas.width;
    const H = canvas.height;

    // Podium wood desk
    drawPixelRect(0, H - 92, W, 92, '#341e13');
    drawPixelRect(0, H - 92, W, 8, '#9b7034');
    drawPixelRect(0, H - 84, W, 6, '#4f2f1e');

    // Center Speaker Desk
    const px = W / 2 - 120;
    drawPixelRect(px, H - 104, 240, 104, '#472818');
    drawPixelRect(px, H - 104, 240, 6, '#d1a34b');

    // Document stack on desk
    drawPixelRect(W / 2 - 96, H - 88, 42, 16, '#ebe0c9');
    drawPixelRect(W / 2 - 94, H - 91, 38, 6, '#f6eedc');
    drawPixelRect(W / 2 - 88, H - 83, 24, 2, '#9a8b74');

    // Microphone
    drawPixelRect(W / 2 - 2, H - 126, 4, 24, '#2f353b');
    drawPixelRect(W / 2 - 6, H - 134, 12, 10, micFlash > 0 ? '#ff4d57' : '#5e666e');
    if (micFlash > 0) {
      ctx.fillStyle = `rgba(255, 77, 87, ${micFlash * 0.45})`;
      ctx.beginPath();
      ctx.arc(W / 2, H - 129, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interactive Gavel
    const gx = W / 2 + 56;
    const gy = H - 84;
    ctx.save();
    ctx.translate(gx, gy);
    const angle = gavelAnim > 0 ? -Math.sin(gavelAnim * Math.PI) * 0.85 : 0.18;
    ctx.rotate(angle);
    drawPixelRect(-4, -3, 30, 6, '#7a4a24');
    drawPixelRect(18, -12, 12, 24, '#593318');
    drawPixelRect(19, -12, 10, 4, '#d1a34b');
    drawPixelRect(19, 8, 10, 4, '#d1a34b');
    ctx.restore();
    // gavel block
    drawPixelRect(gx + 10, H - 72, 28, 8, '#3b2112');
    drawPixelRect(gx + 12, H - 74, 24, 3, '#b88635');

    // Speaker label
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#ffd97d';
    ctx.fillText('BỤC CHỦ TỌA [BẠN]', W / 2, H - 30);

    // LEFT CORNER 60-LED VOTING CONSOLE
    const cx = 24;
    const cy = H - 80;
    drawPixelRect(cx - 6, cy - 16, 178, 82, '#14110f');
    ctx.strokeStyle = '#9c7432';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 6, cy - 16, 178, 82);
    ctx.textAlign = 'left';
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#d9c08e';
    ctx.fillText('BẢNG 60 ĐÈN BIỂU QUYẾT', cx + 2, cy - 4);

    for (let i = 0; i < 60; i++) {
      const npc = state.npcs[i];
      const col = i % 15;
      const row = Math.floor(i / 15);
      const lx = cx + col * 11 + 2;
      const ly = cy + row * 14 + 4;
      let led = '#323835';
      if (npc && !npc.absent) {
        if (npc.vote === 'yes') led = '#38e27c';
        else if (npc.vote === 'no') led = '#ff545b';
        else if (npc.vote === 'abs') led = '#f5c249';
        else led = npc.loyalty >= 65 ? '#1f6e3f' : (npc.loyalty >= 40 ? '#785a1c' : '#6e2326');
      } else {
        led = '#181412';
      }
      drawPixelRect(lx, ly, 7, 7, led);
    }

    // Right corner mini status card
    const rx = W - 196;
    const ry = H - 78;
    drawPixelRect(rx, ry, 172, 62, '#14110f');
    ctx.strokeStyle = '#6e4e34';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx, ry, 172, 62);
    ctx.fillStyle = '#f0cf82';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`TUẦN: ${state.week}/16`, rx + 10, ry + 18);
    ctx.fillStyle = '#dfd0b8';
    ctx.fillText(`NĂM: ${Math.ceil(state.week / 4)}/4`, rx + 96, ry + 18);
    ctx.fillText(`ỦNG HỘ: ${state.support}/60`, rx + 10, ry + 36);
    ctx.fillText(`NGƯỠNG: ${state.currentThreshold}`, rx + 10, ry + 52);
  }

  function drawAnalogClock(clockCanvas, hourStr) {
    const cctx = clockCanvas.getContext('2d');
    const w = clockCanvas.width;
    const r = w / 2 - 4;
    const cx = w / 2, cy = w / 2;
    cctx.clearRect(0, 0, w, w);
    cctx.fillStyle = '#201510';
    cctx.beginPath(); cctx.arc(cx, cy, r + 2, 0, Math.PI * 2); cctx.fill();
    cctx.strokeStyle = '#d4a34a'; cctx.lineWidth = 2; cctx.stroke();

    // tick marks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      cctx.strokeStyle = i % 3 === 0 ? '#ffd97d' : '#806449';
      cctx.lineWidth = i % 3 === 0 ? 2 : 1;
      cctx.beginPath();
      cctx.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
      cctx.lineTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1));
      cctx.stroke();
    }

    const [hh, mm] = hourStr.split(':').map(Number);
    const ha = ((hh % 12) + mm / 60) / 12 * Math.PI * 2 - Math.PI / 2;
    const ma = (mm / 60) * Math.PI * 2 - Math.PI / 2;

    cctx.strokeStyle = '#f6e8c8'; cctx.lineWidth = 2.5;
    cctx.beginPath(); cctx.moveTo(cx, cy); cctx.lineTo(cx + Math.cos(ha) * (r * 0.52), cy + Math.sin(ha) * (r * 0.52)); cctx.stroke();
    cctx.strokeStyle = '#ffd97d'; cctx.lineWidth = 1.6;
    cctx.beginPath(); cctx.moveTo(cx, cy); cctx.lineTo(cx + Math.cos(ma) * (r * 0.78), cy + Math.sin(ma) * (r * 0.78)); cctx.stroke();
    cctx.fillStyle = '#e5484d'; cctx.beginPath(); cctx.arc(cx, cy, 2.5, 0, Math.PI * 2); cctx.fill();
  }

  function render(state, timeSec) {
    if (!ctx) return;
    if (gavelAnim > 0) gavelAnim = Math.max(0, gavelAnim - 0.045);
    if (micFlash > 0) micFlash = Math.max(0, micFlash - 0.03);

    drawBackdrop(state);
    drawCurvedDesks();

    // Draw back row first for depth
    [3, 2, 1].forEach(tier => {
      state.npcs.filter(n => n.tier === tier).forEach(npc => drawNPC(npc, state, timeSec));
    });

    // Draw influence ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 1.6;
      rp.alpha -= 0.028;
      if (rp.alpha <= 0) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = rp.alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    drawForegroundPodium(state);
  }

  function pickNPC(mx, my, npcs) {
    for (const tier of [1, 2, 3]) {
      const list = npcs.filter(n => n.tier === tier);
      for (const npc of list) {
        const dx = mx - npc.x;
        const dy = my - npc.y;
        if (Math.abs(dx) <= (tier === 1 ? 16 : 13) && Math.abs(dy) <= (tier === 1 ? 16 : 13)) {
          return npc;
        }
      }
    }
    return null;
  }

  return {
    init, layoutSeats, render, pickNPC,
    triggerGavel, triggerMicCut, addRipple,
    setHovered, setSelected,
    drawMiniPortraitToCanvas, drawAnalogClock
  };
})();
