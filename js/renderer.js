// Canvas 2D Pixel Art Renderer — 3 cảnh: Phòng Chủ tịch (Sáng), Phòng họp Quốc hội khang trang (Chiều), Nhà xem Tin tức (Tối)
window.SCENE_RENDERER = (() => {
  let canvas, ctx;
  let hoveredKey = null;
  let selectedNpcId = null;
  let gavelAnim = 0;

  // Hitboxes for morning desk
  const OFFICE_HITBOXES = {
    bills:   { x: 240, y: 295, w: 220, h: 120, label: 'Chồng hồ sơ luật' },
    letters: { x: 565, y: 315, w: 195, h: 98,  label: 'Thư mật "đi đêm"' }
  };

  function init(el) {
    canvas = el;
    ctx = el.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    canvas.style.imageRendering = 'pixelated';
  }

  function rect(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function setHovered(key) { hoveredKey = key; }
  function setSelectedNpc(id) { selectedNpcId = id; }
  function triggerGavel() { gavelAnim = 1.0; }

  // ====== DRAW LARGE PIXEL NPC PORTRAIT (faithful to user's reference image) ======
  function drawBigNpcSprite(cx, cy, npc, scale = 1, t = 0) {
    const s = scale;
    const bob = Math.sin(t * 2.2 + npc.id * 0.9) > 0.72 ? -1 : 0;
    const x = Math.round(cx);
    const y = Math.round(cy + bob);

    // Shadow behind sprite
    rect(x - 20*s, y - 22*s, 40*s, 44*s, 'rgba(0,0,0,0.28)');

    // Hair back / side
    rect(x - 16*s, y - 22*s, 32*s, 14*s, npc.hair);

    // Face
    rect(x - 14*s, y - 16*s, 28*s, 20*s, npc.skin);
    // Hair fringe
    rect(x - 15*s, y - 21*s, 30*s, 6*s, npc.hair);
    rect(x - 15*s, y - 15*s, 4*s, 6*s, npc.hair);
    rect(x + 11*s, y - 15*s, 4*s, 6*s, npc.hair);

    // Eyes & eyebrows
    const angry = npc.loyalty < 40;
    rect(x - 8*s, y - 9*s, 4*s, 4*s, '#1b1412');
    rect(x + 4*s, y - 9*s, 4*s, 4*s, '#1b1412');
    // eye glints
    rect(x - 7*s, y - 9*s, 1.5*s, 1.5*s, '#ffffff');
    rect(x + 5*s, y - 9*s, 1.5*s, 1.5*s, '#ffffff');

    if (npc.glasses) {
      ctx.strokeStyle = '#d4aa59';
      ctx.lineWidth = Math.max(1.2, 1.6*s);
      ctx.strokeRect(x - 10*s, y - 11*s, 8*s, 6*s);
      ctx.strokeRect(x + 2*s, y - 11*s, 8*s, 6*s);
    }

    // Mouth based on loyalty mood
    if (npc.loyalty >= 65) {
      rect(x - 5*s, y - 1*s, 10*s, 2*s, '#6d3b2b');
      rect(x - 6*s, y - 2*s, 2*s, 2*s, '#6d3b2b');
      rect(x + 4*s, y - 2*s, 2*s, 2*s, '#6d3b2b');
    } else if (angry) {
      rect(x - 5*s, y - 1*s, 10*s, 2.5*s, '#5c1f1f');
      // steam puff for angry NPC
      rect(x + 14*s, y - 24*s, 6*s, 5*s, '#e6e6e6');
      rect(x + 16*s, y - 28*s, 5*s, 4*s, '#ffffff');
    } else {
      rect(x - 4*s, y - 1*s, 8*s, 2*s, '#7a4f3b');
    }

    // Suit shoulders & white shirt & tie
    rect(x - 18*s, y + 4*s, 36*s, 18*s, npc.suit);
    rect(x - 7*s, y + 4*s, 14*s, 18*s, '#f5f1e6');
    rect(x - 2.5*s, y + 6*s, 5*s, 15*s, npc.tie);
    // suit lapels
    rect(x - 10*s, y + 4*s, 4*s, 10*s, '#1b1d24');
    rect(x + 6*s, y + 4*s, 4*s, 10*s, '#1b1d24');
    // gold collar pin
    rect(x - 14*s, y + 10*s, 3*s, 3*s, '#ffd97d');
  }

  function drawMiniPortrait(npc, targetCtx, size = 38) {
    targetCtx.clearRect(0, 0, size, size);
    const oldCtx = ctx;
    ctx = targetCtx;
    rect(0, 0, size, size, '#231712');
    drawBigNpcSprite(size / 2, size / 2 + 2, npc, size / 44, 0);
    ctx = oldCtx;
  }

  // ====== SCENE 1: MORNING — SPEAKER'S OFFICE (Pixel Art) ======
  function drawMorningOffice(state, t) {
    const W = canvas.width, H = canvas.height;
    // Warm sunlit wood wall
    rect(0, 0, W, 320, '#2a1a13');
    for (let x = 0; x < W; x += 48) {
      rect(x, 0, 2, 320, '#1c100b');
      rect(x + 12, 24, 24, 220, '#332017');
    }
    // Gold wall molding
    rect(0, 250, W, 8, '#8a6232');
    rect(0, 258, W, 62, '#1f120d');

    // Large sunlit window on left-center
    rect(110, 42, 220, 175, '#5e3c24');
    rect(120, 52, 200, 155, '#8ec5e8');
    // city silhouette
    rect(120, 160, 200, 47, '#5a8ab0');
    rect(136, 130, 32, 77, '#436e91');
    rect(180, 118, 40, 89, '#396182');
    rect(236, 140, 36, 67, '#4b789c');
    // sunlight rays
    ctx.fillStyle = 'rgba(255, 228, 145, 0.16)';
    ctx.beginPath();
    ctx.moveTo(120, 52); ctx.lineTo(320, 52); ctx.lineTo(480, 380); ctx.lineTo(140, 380); ctx.closePath();
    ctx.fill();
    // mullions
    rect(218, 52, 6, 155, '#472c1a');
    rect(120, 126, 200, 6, '#472c1a');

    // Bookshelf on right
    rect(665, 48, 210, 200, '#452818');
    for (let row = 0; row < 4; row++) {
      const sy = 60 + row * 45;
      rect(675, sy, 190, 36, '#1c100a');
      const cols = ['#8c2f39', '#2b5f8c', '#3c7849', '#b88b35', '#613c78'];
      for (let bx = 680; bx < 855; bx += 14) {
        rect(bx, sy + 6, 11, 30, cols[(bx + row * 3) % cols.length]);
        rect(bx + 2, sy + 12, 7, 2, '#f0d8a8');
      }
    }

    // Center crest & framed portrait hint
    rect(430, 62, 140, 110, '#6e492a');
    rect(440, 72, 120, 90, '#4a171b');
    ctx.strokeStyle = '#ffd97d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(500, 117, 26, 0, Math.PI * 2);
    ctx.stroke();
    rect(497, 94, 6, 46, '#ffd97d');
    rect(482, 114, 36, 6, '#ffd97d');

    // Floor crimson rug
    rect(0, 320, W, H - 320, '#3a1417');
    rect(60, 340, W - 120, H - 360, '#4c1a1e');

    // HUGE GRAND MAHOGANY DESK
    rect(120, 275, 720, 215, '#59331d');
    rect(120, 275, 720, 14, '#c7933e');
    rect(140, 289, 680, 170, '#472716');
    // green leather desk blotter
    rect(210, 302, 540, 130, '#193b2d');
    ctx.strokeStyle = '#a8833e';
    ctx.lineWidth = 2;
    ctx.strokeRect(216, 308, 528, 118);

    // Desk lamp (warm glow)
    rect(145, 290, 24, 12, '#b88635');
    rect(155, 232, 6, 60, '#b88635');
    rect(134, 218, 48, 20, '#2ea46b');
    ctx.fillStyle = 'rgba(255, 235, 165, 0.14)';
    ctx.beginPath(); ctx.arc(158, 242, 70, 0, Math.PI * 2); ctx.fill();

    // Coffee cup
    rect(780, 355, 24, 26, '#e9dec4');
    rect(804, 361, 8, 14, '#e9dec4');
    rect(784, 359, 16, 5, '#4a2b1a');
    if (Math.sin(t * 3) > 0) rect(788, 342, 3, 10, 'rgba(255,255,255,0.45)');
    rect(796, 336, 3, 12, 'rgba(255,255,255,0.35)');

    // === INTERACTIVE 1: STACK OF LAW PAPERS ===
    const hb = OFFICE_HITBOXES.bills;
    const hBill = hoveredKey === 'bills';
    if (hBill) {
      ctx.fillStyle = 'rgba(255, 217, 125, 0.22)';
      ctx.fillRect(hb.x - 10, hb.y - 10, hb.w + 20, hb.h + 20);
      ctx.strokeStyle = '#ffd97d'; ctx.lineWidth = 3;
      ctx.strokeRect(hb.x - 8, hb.y - 8, hb.w + 16, hb.h + 16);
    }
    // Layered folders & crisp white law papers
    rect(hb.x + 12, hb.y + 20, 180, 88, '#7a5229');
    rect(hb.x + 6,  hb.y + 12, 180, 88, '#e3d5b8');
    rect(hb.x + 16, hb.y + 4,  176, 86, '#f7f0df');
    rect(hb.x + 28, hb.y + 18, 120, 6, '#5c1f1f');
    for (let ly = 34; ly <= 70; ly += 12) {
      rect(hb.x + 28, hb.y + ly, 144, 4, '#9b8d7a');
    }
    // Red wax ribbon
    rect(hb.x + 150, hb.y + 58, 22, 22, '#c9343a');
    rect(hb.x + 154, hb.y + 62, 14, 14, '#e64d53');

    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = hBill ? '#ffe69a' : '#f2dfc0';
    ctx.fillText(`📂 HỒ SƠ LUẬT (${state.selectedBills.length}/2)`, hb.x + hb.w / 2, hb.y + hb.h + 16);

    // === INTERACTIVE 2: BRIBE / SECRET ENVELOPES ===
    const hl = OFFICE_HITBOXES.letters;
    const hLet = hoveredKey === 'letters';
    if (hLet) {
      ctx.fillStyle = 'rgba(255, 130, 130, 0.22)';
      ctx.fillRect(hl.x - 10, hl.y - 10, hl.w + 20, hl.h + 20);
      ctx.strokeStyle = '#ff8e92'; ctx.lineWidth = 3;
      ctx.strokeRect(hl.x - 8, hl.y - 8, hl.w + 16, hl.h + 16);
    }
    // 3 overlapping secret envelopes with wax seals
    const envs = [
      { ox: 8,  oy: 18, c: '#d9c59e' },
      { ox: 28, oy: 8,  c: '#e6d4b0' },
      { ox: 46, oy: 22, c: '#f2e3c4' }
    ];
    envs.forEach(ev => {
      const ex = hl.x + ev.ox, ey = hl.y + ev.oy;
      rect(ex, ey, 124, 62, ev.c);
      ctx.strokeStyle = '#8a6b43'; ctx.lineWidth = 2; ctx.strokeRect(ex, ey, 124, 62);
      ctx.beginPath();
      ctx.moveTo(ex, ey); ctx.lineTo(ex + 62, ey + 34); ctx.lineTo(ex + 124, ey);
      ctx.stroke();
      // crimson wax seal
      rect(ex + 54, ey + 26, 16, 16, '#b8252a');
      rect(ex + 58, ey + 30, 8, 8, '#ff5c62');
    });

    const unread = state.letters.filter(l => !l.handled).length;
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = hLet ? '#ffb3b5' : '#f2dfc0';
    ctx.fillText(`✉ THƯ MẬT (${unread} mới)`, hl.x + hl.w / 2, hl.y + hl.h + 18);

    // Morning prompt label
    rect(250, 498, 460, 34, 'rgba(18, 12, 9, 0.85)');
    ctx.strokeStyle = '#c9973e'; ctx.lineWidth = 1.5; ctx.strokeRect(250, 498, 460, 34);
    ctx.font = 'bold 12px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#ffd97d';
    ctx.fillText('Rê chuột vào Hồ sơ luật hoặc Thư mật để thao tác', W / 2, 520);
  }

  // ====== SCENE 2: AFTERNOON — GRAND PARLIAMENT HALL (U-shaped, big NPCs matching reference image) ======
  function getMemberPos(m) {
    if (m.seat === 'top') {
      return { x: 180 + m.slot * 120, y: 174 };
    }
    if (m.seat === 'left') {
      return { x: 96, y: 242 + m.slot * 76 };
    }
    return { x: 864, y: 242 + m.slot * 76 };
  }

  function drawAfternoonChamber(state, t) {
    const W = canvas.width, H = canvas.height;
    // Rich dark mahogany walls
    rect(0, 0, W, 178, '#26140f');
    for (let x = 0; x < W; x += 40) {
      rect(x, 0, 2, 178, '#160b08');
      rect(x + 8, 16, 24, 146, '#2f1912');
    }
    // Ornate crown molding
    rect(0, 168, W, 12, '#8a6232');
    rect(0, 180, W, H - 180, '#441319'); // deep crimson carpet

    // Subtle carpet diamond pattern
    ctx.fillStyle = '#561920';
    for (let y = 198; y < H; y += 26) {
      for (let x = 24; x < W; x += 52) {
        ctx.fillRect(x, y, 18, 4);
      }
    }

    // Two grand arched windows with bright sky light & mullions
    [125, 705].forEach(wx => {
      rect(wx - 8, 16, 146, 128, '#5c3c24');
      rect(wx, 24, 130, 112, '#e8f3ff');
      // warm glowing curtains on edges
      rect(wx, 24, 14, 112, '#6d2326');
      rect(wx + 116, 24, 14, 112, '#6d2326');
      // sky gradient
      rect(wx + 14, 24, 102, 40, '#b5dcff');
      rect(wx + 14, 64, 102, 40, '#d8eeff');
      rect(wx + 14, 104, 102, 32, '#fff1cf');
      // mullions
      rect(wx + 62, 24, 6, 112, '#3a2417');
      rect(wx + 14, 78, 102, 6, '#3a2417');
      // floor light spill
      ctx.fillStyle = 'rgba(255, 244, 200, 0.10)';
      ctx.beginPath();
      ctx.moveTo(wx, 136); ctx.lineTo(wx + 130, 136);
      ctx.lineTo(wx + 190, 320); ctx.lineTo(wx - 50, 320); ctx.closePath();
      ctx.fill();
    });

    // Center Royal Crest Banner
    rect(406, 10, 148, 130, '#5a3a23');
    rect(416, 18, 128, 114, '#5e1419');
    ctx.strokeStyle = '#ffd97d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(480, 74, 34, 0, Math.PI * 2);
    ctx.stroke();
    // Stylized emblem inside crest
    rect(476, 48, 8, 52, '#ffd97d');
    rect(456, 70, 48, 8, '#ffd97d');
    rect(464, 58, 32, 6, '#f0b429');

    // Warm wall sconces between windows and crest
    [332, 628].forEach(sx => {
      rect(sx - 4, 68, 8, 22, '#c9973e');
      rect(sx - 8, 56, 16, 14, '#ffd97d');
      ctx.fillStyle = 'rgba(255, 217, 125, 0.18)';
      ctx.beginPath(); ctx.arc(sx, 64, 36, 0, Math.PI * 2); ctx.fill();
    });

    // Two grand potted plants in corners
    [22, W - 70].forEach(px => {
      rect(px + 8, 124, 32, 34, '#8a522a');
      rect(px + 4, 90, 40, 36, '#236339');
      rect(px + 12, 74, 24, 24, '#369154');
    });

    // Center carpet medallion (like user's reference)
    ctx.strokeStyle = '#b0843c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(W / 2, 342, 130, 62, 0, 0, Math.PI * 2);
    ctx.stroke();
    rect(W / 2 - 4, 260, 8, 164, '#b0843c');
    rect(W / 2 - 145, 338, 290, 8, '#b0843c');
    rect(W / 2 - 12, 330, 24, 24, '#ffd97d');
    rect(W / 2 - 7, 335, 14, 14, '#441319');

    // Grand U-shaped mahogany table
    rect(134, 198, 692, 54, '#5a3520');
    rect(134, 198, 692, 8, '#c9973e');
    rect(134, 244, 692, 8, '#361d11');
    // Left arm
    rect(134, 244, 86, 260, '#5a3520');
    rect(212, 244, 8, 260, '#c9973e');
    // Right arm
    rect(740, 244, 86, 260, '#5a3520');
    rect(740, 244, 8, 260, '#c9973e');

    // White folders & mic dots along the table
    for (let i = 0; i < 6; i++) {
      const fx = 160 + i * 120;
      rect(fx, 210, 42, 26, '#e6ece4');
      rect(fx + 6, 216, 18, 4, '#2f6a4f');
    }
    for (let i = 0; i < 4; i++) {
      const fy = 260 + i * 64;
      rect(152, fy, 42, 28, '#e6ece4');
      rect(764, fy, 42, 28, '#e6ece4');
    }

    // Draw 14 LARGE PIXEL NPC MEMBERS around the grand U-table
    state.members.forEach(m => {
      const pos = getMemberPos(m);
      const isHov = hoveredKey === `npc_${m.id}`;
      const isSel = selectedNpcId === m.id;

      // Seat frame highlight
      if (isSel || isHov) {
        ctx.strokeStyle = isSel ? '#ffd97d' : '#fff0b3';
        ctx.lineWidth = 3;
        ctx.strokeRect(pos.x - 28, pos.y - 30, 56, 64);
      }

      drawBigNpcSprite(pos.x, pos.y, m, 1.15, t);

      // Loyalty color bar under name
      const lCol = m.loyalty >= 65 ? '#38c172' : (m.loyalty >= 40 ? '#f5b935' : '#e5484d');
      rect(pos.x - 36, pos.y + 26, 72, 18, '#17100c');
      ctx.strokeStyle = lCol; ctx.lineWidth = 1.5;
      ctx.strokeRect(pos.x - 36, pos.y + 26, 72, 18);
      ctx.textAlign = 'center';
      ctx.font = 'bold 9.5px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = '#fff0d0';
      ctx.fillText(m.label, pos.x, pos.y + 39);

      // Live vote badge
      if (m.vote) {
        const vc = m.vote === 'yes' ? '#38c172' : (m.vote === 'no' ? '#e5484d' : '#f5b935');
        const vt = m.vote === 'yes' ? 'THUẬN' : (m.vote === 'no' ? 'CHỐNG' : 'TRẮNG');
        rect(pos.x - 24, pos.y - 44, 48, 15, vc);
        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#110c09';
        ctx.fillText(vt, pos.x, pos.y - 33);
      }

      // Scandal alert badge
      if (m.investigated && m.scandal) {
        rect(pos.x + 18, pos.y - 28, 14, 14, '#ff3b43');
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('!', pos.x + 25, pos.y - 17);
      }
    });

    // Bottom Speaker Podium [BẠN]
    const px = W / 2 - 96;
    rect(px, 444, 192, 62, '#5a3520');
    rect(px, 444, 192, 8, '#d4a13f');
    rect(W / 2 - 22, 412, 44, 34, '#3a2214');
    // Speaker head silhouette
    rect(W / 2 - 14, 420, 28, 20, '#f2cbb0');
    rect(W / 2 - 16, 415, 32, 8, '#1a1412');
    // Animated Gavel
    ctx.save();
    ctx.translate(W / 2 + 54, 456);
    ctx.rotate(gavelAnim > 0 ? -Math.sin(gavelAnim * Math.PI) * 0.9 : 0.2);
    rect(-4, -3, 28, 6, '#8a5429');
    rect(16, -11, 10, 22, '#543016');
    ctx.restore();

    rect(W / 2 - 58, 512, 116, 22, '#18110c');
    ctx.strokeStyle = '#d4a13f'; ctx.lineWidth = 1.5; ctx.strokeRect(W / 2 - 58, 512, 116, 22);
    ctx.font = 'bold 10.5px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#ffd97d';
    ctx.textAlign = 'center';
    ctx.fillText('CHỦ TỌA [BẠN]', W / 2, 527);
  }

  // ====== SCENE 3: EVENING — AT HOME WATCHING NEWS ON TV (Pixel Art) ======
  function drawEveningHomeTV(state, t) {
    const W = canvas.width, H = canvas.height;
    // Cozy dark blue evening living room
    rect(0, 0, W, 380, '#181d2c');
    rect(0, 380, W, H - 380, '#2a1c17');

    // Night window showing city lights
    rect(68, 54, 210, 170, '#3a2d28');
    rect(78, 64, 190, 150, '#0d1526');
    // Moon
    rect(108, 86, 24, 24, '#f5f0cf');
    // Distant skyscrapers & glowing lights
    const towers = [
      { x: 84, w: 34, h: 86 }, { x: 124, w: 42, h: 108 },
      { x: 174, w: 36, h: 76 }, { x: 218, w: 44, h: 96 }
    ];
    towers.forEach((tw, i) => {
      rect(tw.x, 214 - tw.h, tw.w, tw.h, '#162238');
      for (let wy = 220 - tw.h; wy < 204; wy += 12) {
        if ((wy + i * 7) % 3 !== 0) rect(tw.x + 6, wy, 5, 5, '#ffd97d');
        if ((wy + i * 5) % 2 === 0) rect(tw.x + 18, wy, 5, 5, '#8ec5e8');
      }
    });

    // Warm floor lamp on right
    rect(820, 110, 8, 250, '#8a6232');
    rect(790, 86, 68, 34, '#e0a943');
    ctx.fillStyle = 'rgba(255, 209, 102, 0.14)';
    ctx.beginPath(); ctx.arc(824, 130, 110, 0, Math.PI * 2); ctx.fill();

    // TV Console & HUGE PIXEL TV
    rect(318, 330, 410, 62, '#472a1c');
    rect(306, 68, 434, 266, '#14171f');
    rect(322, 84, 402, 234, '#1b365d'); // broadcast screen bg

    // TV glow spill on room
    ctx.fillStyle = 'rgba(110, 185, 255, 0.08)';
    ctx.beginPath(); ctx.arc(523, 210, 230, 0, Math.PI * 2); ctx.fill();

    // Broadcast Studio Graphics
    rect(322, 84, 402, 34, '#7a191e');
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('● TRỰC TIẾP  |  THỜI SỰ QUỐC HỘI 20:00', 338, 106);

    // Pixel News Anchor on right of TV
    drawBigNpcSprite(652, 206, {
      id: 99, skin: '#f3cfb4', hair: '#211917', suit: '#1f2b3d', tie: '#d94848', glasses: true, loyalty: 65
    }, 1.35, t);
    rect(608, 236, 88, 28, '#28456e');

    // News headlines from afternoon vote
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#ffd97d';
    ctx.fillText('TIÊU ĐIỂM KỲ HỌP CHIỀU NAY:', 338, 146);

    const reports = state.eveningReports || [];
    reports.slice(0, 3).forEach((rep, i) => {
      const ry = 172 + i * 38;
      rect(334, ry - 14, 260, 30, 'rgba(10, 18, 34, 0.72)');
      ctx.fillStyle = rep.passed ? '#52e088' : '#ff7b80';
      ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
      ctx.fillText(rep.passed ? '✓ THÔNG QUA' : '✕ BÁC BỎ', 342, ry + 5);
      ctx.fillStyle = '#e8f1ff';
      ctx.font = '11px "Be Vietnam Pro", sans-serif';
      ctx.fillText(rep.title.slice(0, 26) + (rep.title.length > 26 ? '…' : ''), 426, ry + 5);
    });

    // Bottom rolling news ticker
    rect(322, 286, 402, 32, '#a61c22');
    ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#fff5d6';
    const ticker = state.eveningTicker || 'Quốc hội vừa kết thúc phiên họp chiều • Dư luận theo dõi sát sao...';
    const offset = (t * 55) % (ticker.length * 7 + 420);
    ctx.save();
    ctx.beginPath(); ctx.rect(326, 286, 394, 32); ctx.clip();
    ctx.fillText(ticker, 720 - offset, 306);
    ctx.restore();

    // Sofa & back of Speaker watching TV (foreground)
    rect(236, 434, 520, 126, '#592328');
    rect(256, 412, 480, 42, '#6e2c32');
    // Speaker head silhouette from behind
    rect(468, 378, 56, 56, '#1f1918');
    rect(448, 430, 96, 80, '#2a3548');
    // Mug on side table
    rect(168, 466, 56, 70, '#472a1c');
    rect(182, 444, 24, 24, '#e9dec4');
  }

  function drawAnalogClock(clockCanvas, hourStr) {
    const cctx = clockCanvas.getContext('2d');
    const w = clockCanvas.width, r = w / 2 - 4, cx = w / 2, cy = w / 2;
    cctx.clearRect(0, 0, w, w);
    cctx.fillStyle = '#201510'; cctx.beginPath(); cctx.arc(cx, cy, r + 2, 0, Math.PI * 2); cctx.fill();
    cctx.strokeStyle = '#d4a34a'; cctx.lineWidth = 2; cctx.stroke();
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
    if (gavelAnim > 0) gavelAnim = Math.max(0, gavelAnim - 0.05);
    if (state.phase === 'morning') drawMorningOffice(state, timeSec);
    else if (state.phase === 'evening') drawEveningHomeTV(state, timeSec);
    else drawAfternoonChamber(state, timeSec);
  }

  function pickAt(mx, my, state) {
    if (state.phase === 'morning') {
      const b = OFFICE_HITBOXES.bills;
      if (mx >= b.x - 10 && mx <= b.x + b.w + 10 && my >= b.y - 10 && my <= b.y + b.h + 18) return { kind: 'bills' };
      const l = OFFICE_HITBOXES.letters;
      if (mx >= l.x - 10 && mx <= l.x + l.w + 10 && my >= l.y - 10 && my <= l.y + l.h + 18) return { kind: 'letters' };
      return null;
    }
    if (state.phase === 'afternoon' || state.phase === 'voting') {
      for (const m of state.members) {
        const p = getMemberPos(m);
        if (mx >= p.x - 32 && mx <= p.x + 32 && my >= p.y - 34 && my <= p.y + 44) return { kind: 'npc', npc: m };
      }
    }
    return null;
  }

  return {
    init, render, pickAt, setHovered, setSelectedNpc, triggerGavel,
    drawMiniPortrait, drawAnalogClock
  };
})();
