/* =========================================================================
   자산 문명 — buildings.js (상세 건축 파트)
   ART[kind](ctx, x, y, s, t, pal, p, world, stage)
   ========================================================================= */
(function () {
  const CIV = window.CIV;
  const ART = (CIV.ART = {});
  const shade = CIV.util.shade;
  const rgba = CIV.util.rgba;

  /* ---------------- 기본 도형 ---------------- */
  function poly(ctx, pts, fill) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function strokePts(ctx, pts, color, w) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 1;
    ctx.stroke();
  }
  function grad(ctx, x0, y0, x1, y1, c0, c1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    return g;
  }
  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, a));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.2, r), 0, 7); ctx.fill();
  }
  function shadow(ctx, x, y, rx, ry) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    ctx.fillStyle = "rgba(14,22,14,.22)";
    ctx.fill();
  }

  /* ---------------- 질감 헬퍼 ---------------- */
  // 벽돌 줄눈
  function bricks(ctx, x, y, w, h, tone, step) {
    const s = step || Math.max(2.4, w / 12);
    ctx.strokeStyle = rgba(tone, 0.28);
    ctx.lineWidth = 0.55;
    let row = 0;
    for (let yy = y + h; yy > y; yy -= s) {
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
      const off = (row % 2) ? s * 0.5 : 0;
      for (let xx = x + off; xx < x + w; xx += s * 1.6) {
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, Math.max(y, yy - s)); ctx.stroke();
      }
      row++;
    }
  }
  // 석조 블록
  function stoneBlocks(ctx, x, y, w, h, tone) {
    ctx.strokeStyle = rgba(tone, 0.35);
    ctx.lineWidth = 0.6;
    const rows = 4, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const yy = y + r * rh;
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
      const off = r % 2 ? w / 8 : 0;
      for (let xx = x + off; xx < x + w; xx += w / 4) {
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + rh); ctx.stroke();
      }
    }
  }
  // 창 + 창살 + 실내 불빛
  function windowUnit(ctx, x, y, w, h, t, warm, lit) {
    const l = 0.5 + 0.5 * Math.abs(Math.sin(t / 2600 + x * 0.11 + y * 0.07));
    if (warm) {
      ctx.fillStyle = "rgba(255,206,120," + (lit === undefined ? (0.55 + 0.35 * l) : lit).toFixed(2) + ")";
    } else {
      ctx.fillStyle = "rgba(150,196,224," + (0.45 + 0.35 * l).toFixed(2) + ")";
    }
    ctx.fillRect(x, y, w, h);
    if (w > 2.4 && h > 2.4) {
      ctx.strokeStyle = "rgba(60,48,34,.55)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
      ctx.moveTo(x, y + h * 0.45); ctx.lineTo(x + w, y + h * 0.45);
      ctx.stroke();
    }
  }
  function windowsFront(ctx, x, y, w, h, rows, cols, t, pal, warm) {
    const ww = Math.max(1.6, (w / cols) * 0.44), wh = Math.max(1.8, (h / rows) * 0.40);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = x - w / 2 + (w / cols) * (c + 0.5) - ww / 2;
        const cy = y - h + (h / rows) * (r + 0.56) - wh / 2;
        // 창틀
        ctx.fillStyle = "rgba(58,46,32,.55)";
        ctx.fillRect(cx - 0.7, cy - 0.7, ww + 1.4, wh + 1.4);
        windowUnit(ctx, cx, cy, ww, wh, t, warm);
      }
    }
  }

  // 2.5D 블록: 그림자 + 오른면 + 윗면 + 앞면 + 벽돌/석조 + 림라이트
  function block(ctx, x, y, w, h, depth, col, opts) {
    opts = opts || {};
    const d = depth === undefined ? 1 : depth;
    const dx = w * 0.30 * (opts.depthK || 1);
    const dy = w * 0.16 * (opts.depthK || 1);

    // 오른쪽 면
    poly(ctx, [[x + w / 2, y], [x + w / 2 + dx, y - dy], [x + w / 2 + dx, y - dy - h], [x + w / 2, y - h]], shade(col, -0.30 * d));
    // 윗면
    poly(ctx, [[x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2 + dx, y - h - dy], [x - w / 2 + dx, y - h - dy]], shade(col, 0.22 * d));
    // 앞면
    ctx.fillStyle = grad(ctx, x, y - h, x, y, shade(col, 0.10 * d), shade(col, -0.12 * d));
    ctx.fillRect(x - w / 2, y - h, w, h);

    // 질감
    if (opts.brick) bricks(ctx, x - w / 2, y - h, w, h, shade(col, -0.4), opts.brickStep);
    else if (opts.stone) stoneBlocks(ctx, x - w / 2, y - h, w, h, shade(col, -0.4));

    // 림라이트(빛 받는 윗 모서리)
    ctx.strokeStyle = "rgba(255,248,225,.35)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x + w / 2, y - h);
    ctx.lineTo(x + w / 2 + dx, y - h - dy);
    ctx.stroke();

    // 외곽선
    ctx.strokeStyle = "rgba(36,28,20,.32)";
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x - w / 2, y - h, w, h);
    return { dx, dy };
  }

  // 계단
  function stairs(ctx, x, y, w, n, col, h) {
    const sh = (h || 2.2), sw = w * 0.06;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = shade(col, -0.04 * i);
      ctx.fillRect(x - w / 2 - i * sw * 0.4, y - (i + 1) * sh, w + i * sw * 0.8, sh);
      ctx.strokeStyle = "rgba(50,42,30,.18)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x - w / 2 - i * sw * 0.4, y - (i + 1) * sh, w + i * sw * 0.8, sh);
    }
  }

  // 아치 개구부
  function archHole(ctx, x, y, w, h, col, keystone) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x - w / 2, y - h + w / 2);
    ctx.quadraticCurveTo(x, y - h - w * 0.12, x + w / 2, y - h + w / 2);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    if (keystone) {
      poly(ctx, [[x - 1.4, y - h + w / 2 - 1], [x + 1.4, y - h + w / 2 - 1], [x + 1.8, y - h + w * 0.05], [x - 1.8, y - h + w * 0.05]], keystone);
    }
  }

  // 깃발(깃대 + 물결)
  function flag(ctx, x, y, s, t, color, phase) {
    ctx.save();
    ctx.strokeStyle = "#6a5a44"; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 22 * s); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 22 * s);
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      const yy = y - 22 * s + Math.sin(t / 260 + u * 4 + (phase || 0)) * 2.6 * s * u;
      ctx.lineTo(x + u * 16 * s, yy + u * 1.6 * s);
    }
    for (let i = 6; i >= 0; i--) {
      const u = i / 6;
      const yy = y - 22 * s + Math.sin(t / 260 + u * 4 + (phase || 0)) * 2.6 * s * u + 8.5 * s;
      ctx.lineTo(x + u * 16 * s, yy);
    }
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = "rgba(60,30,20,.3)"; ctx.lineWidth = 0.5; ctx.stroke();
    ctx.restore();
  }

  function smoke(ctx, x, y, t, seed, s, tone, alpha) {
    for (let i = 0; i < 6; i++) {
      const ph = (((t / 3000) + i * 0.17 + seed * 0.31) % 1 + 1) % 1;
      const yy = y - ph * 50 * s;
      const xx = x + Math.sin(ph * 4.4 + i + seed) * 8 * s + ph * 14 * s;
      const r = (2.2 + ph * 9) * s;
      const a = (1 - ph) * 0.42 * (alpha === undefined ? 1 : alpha);
      ctx.fillStyle = "rgba(" + (tone || "210,212,206") + "," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(xx, yy, r, 0, 7); ctx.fill();
    }
  }

  /* =========================================================
     1. 모닥불 · 캠프
     ========================================================= */
  ART.campfire = function (ctx, x, y, s, t) {
    const f = 0.82 + 0.18 * Math.sin(t / 90) * Math.sin(t / 47 + 1);
    glow(ctx, x, y - 8 * s, 52 * s * f, "#ff9a3c", 0.30);
    // 돌 테두리(입체)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const px = x + Math.cos(a) * 12 * s, py = y + Math.sin(a) * 5 * s;
      ctx.fillStyle = i % 2 ? "#7b766c" : "#918c81";
      ctx.beginPath(); ctx.ellipse(px, py, 3.4 * s, 2.4 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.18)";
      ctx.beginPath(); ctx.ellipse(px - 0.8 * s, py - 0.7 * s, 1.8 * s, 1.1 * s, 0, 0, 7); ctx.fill();
    }
    // 장작
    ctx.save(); ctx.translate(x, y);
    for (const [ang, col] of [[0.3, "#4b3524"], [-0.55, "#3d2b1d"], [0.05, "#5a4029"]]) {
      ctx.save(); ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.fillRect(-9 * s, -1.7 * s, 18 * s, 3.4 * s);
      ctx.fillStyle = "rgba(255,120,40,.35)";
      ctx.fillRect(-9 * s, -0.4 * s, 18 * s, 0.8 * s);
      ctx.restore();
    }
    ctx.restore();
    // 불꽃 층
    const flames = [[0, 20, "#ff8a2c", 1], [-3.8, 14, "#ffb547", 0.9], [3.6, 13, "#ffc86a", 0.85], [0, 27, "#ffe9a8", 0.5], [-1.2, 9, "#fff3c6", 0.6]];
    for (const [ox, hh, col, k] of flames) {
      const flick = 1 + 0.18 * Math.sin(t / 105 + ox * 3) + 0.12 * Math.sin(t / 57 + ox);
      ctx.beginPath();
      ctx.moveTo(x + ox * s, y - 1 * s);
      ctx.bezierCurveTo(x + (ox - 4.8 * k) * s, y - hh * 0.45 * s * flick, x + (ox - 2.4 * k) * s, y - hh * 0.82 * s * flick, x + ox * s, y - hh * s * flick);
      ctx.bezierCurveTo(x + (ox + 2.6 * k) * s, y - hh * 0.8 * s * flick, x + (ox + 4.8 * k) * s, y - hh * 0.42 * s * flick, x + ox * s, y - 1 * s);
      ctx.fillStyle = col; ctx.globalAlpha = 0.9; ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
      const ph = ((t / 1200) + i * 0.2) % 1;
      ctx.fillStyle = "rgba(255,196,110," + (0.75 * (1 - ph)).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(x + Math.sin(ph * 8 + i) * 8 * s, y - 8 * s - ph * 34 * s, 1.3 * s, 0, 7);
      ctx.fill();
    }
  };

  /* =========================================================
     2. 천막 · 움막 · 초가
     ========================================================= */
  ART.tent = function (ctx, x, y, s, t, pal, p) {
    const col = (p && p.tint) || "#b09368";
    shadow(ctx, x, y + 2, 16 * s, 5 * s);
    // 가죽 천막(좌우 면 분리)
    poly(ctx, [[x - 13 * s, y], [x, y - 23 * s], [x - 1 * s, y]], shade(col, -0.12));
    poly(ctx, [[x - 1 * s, y], [x, y - 23 * s], [x + 13 * s, y]], shade(col, 0.08));
    // 이음선
    ctx.strokeStyle = "rgba(80,58,30,.35)"; ctx.lineWidth = 0.6;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 8 * i * s, y - 2 * s);
      ctx.lineTo(x - 2 * i * s, y - 23 * s + i * 6 * s);
      ctx.stroke();
    }
    // 출입구
    poly(ctx, [[x - 3 * s, y], [x - 0.5 * s, y - 11 * s], [x + 2 * s, y]], "#43301f");
    // 장대와 깃
    ctx.strokeStyle = "#6b5334"; ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.moveTo(x, y - 23 * s); ctx.lineTo(x + 2 * s, y - 28 * s); ctx.stroke();
    poly(ctx, [[x + 2 * s, y - 28 * s], [x + 8 * s, y - 26.5 * s], [x + 2 * s, y - 25 * s]], "#c2553f");
    // 말뚝
    ctx.strokeStyle = "rgba(90,70,44,.8)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - 13 * s, y); ctx.lineTo(x - 14 * s, y + 2 * s); ctx.stroke();
  };

  ART.longhouse = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 3, 28 * s, 8 * s);
    // 통나무 벽
    block(ctx, x, y, 32 * s, 12 * s, 1.15, "#b0895c");
    ctx.strokeStyle = "rgba(80,56,30,.35)"; ctx.lineWidth = 0.7;
    for (let i = 1; i < 4; i++) {
      const yy = y - i * 3 * s;
      ctx.beginPath(); ctx.moveTo(x - 16 * s, yy); ctx.lineTo(x + 16 * s, yy); ctx.stroke();
    }
    // 문
    ctx.fillStyle = "#42301f";
    ctx.fillRect(x - 2.5 * s, y - 8 * s, 5.5 * s, 8 * s);
    ctx.strokeStyle = "#d8cbb0"; ctx.lineWidth = 0.6;
    ctx.strokeRect(x - 2.5 * s, y - 8 * s, 5.5 * s, 8 * s);
    // 초가지붕(겹겹)
    const rh = 15 * s;
    poly(ctx, [[x - 19 * s, y - 11 * s], [x - 10 * s, y - 11 * s - rh], [x + 13 * s, y - 11 * s - rh], [x + 22 * s, y - 11 * s]],
      grad(ctx, x, y - 11 * s, x, y - 11 * s - rh, "#b1904f", "#7d6236"));
    ctx.strokeStyle = "rgba(70,52,26,.30)"; ctx.lineWidth = 0.8;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 3.2 * s, y - 12 * s);
      ctx.lineTo(x + i * 3.4 * s + 3 * s, y - 11 * s - rh * 0.92);
      ctx.stroke();
    }
    // 용마루
    poly(ctx, [[x - 10 * s, y - 11 * s - rh], [x + 13 * s, y - 11 * s - rh], [x + 13 * s, y - 12.4 * s - rh], [x - 10 * s, y - 12.4 * s - rh]], "#6c5430");
    // 연기
    smoke(ctx, x + 9 * s, y - 13 * s - rh, t, 0.4, s * 0.7);
  };

  ART.cottage = function (ctx, x, y, s, t, pal, p) {
    const wall = (p && p.tint) || "#dcc79a";
    shadow(ctx, x, y + 3, 19 * s, 6 * s);
    // 석축 기단
    block(ctx, x, y, 22 * s, 3.4 * s, 0.7, "#a99f8c");
    // 벽
    block(ctx, x, y - 3.4 * s, 19 * s, 10 * s, 1.0, wall, { stone: true });
    // 목재 가새
    ctx.strokeStyle = "rgba(92,64,36,.55)"; ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    ctx.moveTo(x - 9.5 * s, y - 3.4 * s); ctx.lineTo(x - 9.5 * s, y - 13.4 * s);
    ctx.moveTo(x + 9.5 * s, y - 3.4 * s); ctx.lineTo(x + 9.5 * s, y - 13.4 * s);
    ctx.stroke();
    // 창(셔터)
    ctx.fillStyle = "rgba(255,204,120,.9)";
    ctx.fillRect(x - 7 * s, y - 11.4 * s, 4.2 * s, 3.8 * s);
    ctx.strokeStyle = "rgba(70,50,30,.7)"; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(x - 4.9 * s, y - 11.4 * s); ctx.lineTo(x - 4.9 * s, y - 7.6 * s); ctx.stroke();
    ctx.fillStyle = "#7d5738";
    ctx.fillRect(x - 8.4 * s, y - 11.4 * s, 1.2 * s, 4 * s);
    ctx.fillRect(x - 2.6 * s, y - 11.4 * s, 1.2 * s, 4 * s);
    // 문
    ctx.fillStyle = "#553b26";
    ctx.fillRect(x + 2.6 * s, y - 9.6 * s, 4.4 * s, 6.2 * s);
    ctx.strokeStyle = "#c8b894"; ctx.lineWidth = 0.6;
    ctx.strokeRect(x + 2.6 * s, y - 9.6 * s, 4.4 * s, 6.2 * s);
    ctx.fillStyle = "#d8b34a";
    ctx.beginPath(); ctx.arc(x + 6 * s, y - 6.4 * s, 0.6 * s, 0, 7); ctx.fill();
    // 초가 지붕(두 겹)
    const rh = 13 * s;
    poly(ctx, [[x - 16 * s, y - 13 * s], [x - 8 * s, y - 13 * s - rh], [x + 10 * s, y - 13 * s - rh], [x + 17 * s, y - 13 * s]],
      grad(ctx, x, y - 13 * s, x, y - 13 * s - rh, "#bb9a5c", "#7f6538"));
    ctx.strokeStyle = "rgba(70,52,26,.32)"; ctx.lineWidth = 0.8;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 2.9 * s, y - 13.4 * s);
      ctx.lineTo(x + i * 3.1 * s + 2.4 * s, y - 13 * s - rh * 0.95);
      ctx.stroke();
    }
    // 용마루 + 굴뚝
    poly(ctx, [[x - 8 * s, y - 13 * s - rh], [x + 10 * s, y - 13 * s - rh], [x + 10 * s, y - 14.6 * s - rh], [x - 8 * s, y - 14.6 * s - rh]], "#6d5432");
    ctx.fillStyle = "#9d8f79";
    ctx.fillRect(x + 9.4 * s, y - 26 * s, 3.6 * s, 7.6 * s);
    ctx.fillStyle = "#7d7263";
    ctx.fillRect(x + 8.9 * s, y - 26.8 * s, 4.6 * s, 1.4 * s);
    smoke(ctx, x + 11.2 * s, y - 27 * s, t, (p && p.seed) || 0.3, s * 0.8);
  };

  ART.windmill = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 3, 15 * s, 5 * s);
    // 석조 몸통(테이퍼)
    poly(ctx, [[x - 9 * s, y], [x + 9 * s, y], [x + 6 * s, y - 28 * s], [x - 6 * s, y - 28 * s]], "#d6c8ac");
    poly(ctx, [[x + 1 * s, y], [x + 9 * s, y], [x + 6 * s, y - 28 * s], [x + 1 * s, y - 28 * s]], "#b3a68b");
    ctx.strokeStyle = "rgba(120,104,80,.35)"; ctx.lineWidth = 0.6;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 9 * s + i * 0.55 * s, y);
      ctx.lineTo(x - 6 * s + i * 0.4 * s, y - 28 * s);
      ctx.stroke();
    }
    // 창·문
    ctx.fillStyle = "rgba(255,206,130,.85)";
    ctx.fillRect(x - 1.8 * s, y - 20 * s, 3.4 * s, 3 * s);
    ctx.fillStyle = "#4b3623";
    ctx.fillRect(x - 2 * s, y - 7 * s, 4 * s, 7 * s);
    // 회전 갤러리
    ctx.fillStyle = "#8a7355";
    ctx.fillRect(x - 7.6 * s, y - 22 * s, 15.2 * s, 1.6 * s);
    // 팔각 지붕
    poly(ctx, [[x - 7 * s, y - 28 * s], [x + 7 * s, y - 28 * s], [x, y - 35 * s]], "#7c6440");
    poly(ctx, [[x - 7 * s, y - 28 * s], [x, y - 35 * s], [x, y - 28 * s]], "#94794f");
    // 날개
    const rot = t / 620 + (p && p.phase ? p.phase : 0);
    ctx.save();
    ctx.translate(x, y - 28 * s);
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(rot + i * Math.PI / 2);
      // 살
      ctx.strokeStyle = "#7a6446"; ctx.lineWidth = 1 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(19 * s, 0); ctx.stroke();
      // 천
      ctx.fillStyle = "rgba(246,238,220,.95)";
      ctx.beginPath();
      ctx.moveTo(3 * s, -1.6 * s); ctx.lineTo(19 * s, -1.6 * s); ctx.lineTo(19 * s, 3.4 * s); ctx.lineTo(3 * s, 3.4 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(150,130,98,.8)"; ctx.lineWidth = 0.6 * s;
      for (let k = 1; k < 4; k++) {
        ctx.beginPath(); ctx.moveTo(3 * s + k * 4 * s, -1.6 * s); ctx.lineTo(3 * s + k * 4 * s, 3.4 * s); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = "#5d4a30";
    ctx.beginPath(); ctx.arc(x, y - 28 * s, 2.4 * s, 0, 7); ctx.fill();
    ctx.fillStyle = "#d8c9a8";
    ctx.beginPath(); ctx.arc(x, y - 28 * s, 1 * s, 0, 7); ctx.fill();
  };

  /* =========================================================
     3. 요새 · 신전 · 극장 · 수로
     ========================================================= */
  ART.fort = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 3, 26 * s, 9 * s);
    // 석축 기단
    block(ctx, x, y, 42 * s, 7 * s, 1.25, "#9a9481", { stone: true });
    // 목책(뾰족)
    for (let i = -7; i <= 7; i++) {
      const px = x + i * 2.9 * s;
      ctx.fillStyle = i % 2 ? "#8a6c44" : "#7a5f3b";
      ctx.fillRect(px - 1.3 * s, y - 21 * s, 2.6 * s, 14 * s);
      poly(ctx, [[px - 1.3 * s, y - 21 * s], [px, y - 25 * s], [px + 1.3 * s, y - 21 * s]], "#5f4a30");
    }
    // 횡목
    ctx.fillStyle = "#6b5334";
    ctx.fillRect(x - 21 * s, y - 17 * s, 42 * s, 1.3 * s);
    // 성문
    archHole(ctx, x, y - 6 * s, 10 * s, 9 * s, "#3d2c1c", "#a89b80");
    ctx.strokeStyle = "#c9bda2"; ctx.lineWidth = 1 * s;
    ctx.strokeRect(x - 5 * s, y - 15 * s, 10 * s, 1.4 * s);
    // 망루
    block(ctx, x + 13 * s, y - 4 * s, 14 * s, 22 * s, 1.1, "#8d7450", { brick: true });
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = "rgba(60,44,28,.5)";
      ctx.fillRect(x + 13 * s + i * 2.8 * s - 1, y - 26 * s + 2, 1.8 * s, 2.6 * s);
    }
    poly(ctx, [[x + 5.5 * s, y - 26 * s], [x + 20.5 * s, y - 26 * s], [x + 13 * s, y - 35 * s]], "#8a6f47");
    // 깃발·화톳불
    flag(ctx, x - 21 * s, y - 15 * s, s * 0.92, t, "#c0442f", 1);
    flag(ctx, x + 20 * s, y - 33 * s, s * 0.78, t, "#d8a13f", 2);
    glow(ctx, x - 8 * s, y - 26 * s, 12 * s, "#ffb347", 0.45 + 0.1 * Math.sin(t / 200));
    ellipse(ctx, x - 8 * s, y - 26 * s, 1.9 * s, 3.2 * s, "#ffcf78");
    ellipse(ctx, x - 8 * s, y - 22 * s, 3 * s, 1.2 * s, "#6b5a44");
  };

  ART.temple = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 4, 28 * s, 9 * s);
    // 계단
    stairs(ctx, x, y + 2 * s, 44 * s, 3, "#d9d2bc", 2.4 * s);
    // 기단
    block(ctx, x, y - 7.2 * s, 40 * s, 2.6 * s, 0.8, "#e6e0cc");
    // 기둥(플루팅)
    for (let i = 0; i < 6; i++) {
      const px = x - 15 * s + i * 6 * s;
      const cw = 2.2 * s;
      ctx.fillStyle = grad(ctx, px - cw, 0, px + cw, 0, "#f3edda", "#c6bda2");
      ctx.fillRect(px - cw, y - 24 * s, cw * 2, 17 * s);
      ctx.strokeStyle = "rgba(150,140,110,.5)"; ctx.lineWidth = 0.45;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(px + k * 0.9 * s, y - 24 * s);
        ctx.lineTo(px + k * 0.9 * s, y - 7 * s);
        ctx.stroke();
      }
      // 주두
      ctx.fillStyle = "#efe8d4";
      ctx.fillRect(px - cw * 1.45, y - 25.4 * s, cw * 2.9, 1.8 * s);
      ctx.fillRect(px - cw * 1.2, y - 7 * s, cw * 2.4, 1.2 * s);
    }
    // 엔타블라처
    ctx.fillStyle = "#eae3cf";
    ctx.fillRect(x - 18.5 * s, y - 29 * s, 37 * s, 3.8 * s);
    ctx.strokeStyle = "rgba(140,130,100,.45)"; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(x - 18.5 * s, y - 27.2 * s); ctx.lineTo(x + 18.5 * s, y - 27.2 * s); ctx.stroke();
    for (let i = -5; i <= 5; i++) {
      ctx.fillStyle = "rgba(150,140,110,.35)";
      ctx.fillRect(x + i * 3.2 * s - 0.8 * s, y - 29 * s, 1.6 * s, 1.2 * s);
    }
    // 박공
    poly(ctx, [[x - 19.5 * s, y - 29 * s], [x + 19.5 * s, y - 29 * s], [x, y - 37 * s]],
      grad(ctx, x, y - 29 * s, x, y - 37 * s, "#f5efdb", "#cec7af"));
    ctx.strokeStyle = "rgba(150,140,110,.55)"; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(x - 14 * s, y - 31 * s); ctx.lineTo(x, y - 36 * s); ctx.lineTo(x + 14 * s, y - 31 * s); ctx.stroke();
    // 압독과 부조
    ctx.fillStyle = "rgba(120,110,88,.35)";
    for (let i = 0; i < 5; i++) ctx.fillRect(x - 10 * s + i * 5 * s, y - 32.4 * s, 2.4 * s, 1.1 * s);
    // 제단 불
    glow(ctx, x + 2 * s, y - 9 * s, 16 * s, "#ffbb55", 0.4);
    poly(ctx, [[x + 0.4 * s, y - 8 * s], [x + 3.6 * s, y - 8 * s], [x + 2 * s, y - 14 * s]], "#ffd27a");
  };

  ART.aqueduct = function (ctx, x, y, s, t, pal, p) {
    const span = (p && p.span ? p.span : 3) * 26 * s;
    const h = 30 * s;
    shadow(ctx, x, y + 2, span * 0.6, 6 * s);
    // 상부 수로
    block(ctx, x, y - h, span, 5 * s, 1.0, "#cbc4aa", { stone: true });
    ctx.fillStyle = "#8fa2a6";
    ctx.fillRect(x - span / 2, y - h - 1 * s, span, 1.4 * s);
    // 아치
    const n = Math.max(2, Math.round(span / (18 * s)));
    const pw = span / n;
    for (let i = 0; i < n; i++) {
      const ax = x - span / 2 + pw * i;
      // 교각
      ctx.fillStyle = "#c3bba2";
      ctx.fillRect(ax + 0.8 * s, y - h + 5 * s, 5 * s, h - 5 * s);
      ctx.fillStyle = "rgba(255,252,240,.25)";
      ctx.fillRect(ax + 0.8 * s, y - h + 5 * s, 1.2 * s, h - 5 * s);
      // 아치 구멍
      ctx.beginPath();
      ctx.moveTo(ax + 0.8 * s, y - h + 5.4 * s);
      ctx.lineTo(ax + pw - 0.8 * s, y - h + 5.4 * s);
      ctx.lineTo(ax + pw - 0.8 * s, y - h + 13 * s);
      ctx.quadraticCurveTo(ax + pw / 2, y - h - 2 * s, ax + 0.8 * s, y - h + 13 * s);
      ctx.closePath();
      ctx.fillStyle = pal.sky[1];
      ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
      // 쐐기돌
      ctx.fillStyle = "#d6cfb4";
      ctx.fillRect(ax + pw / 2 - 1 * s, y - h + 4 * s, 2 * s, 1.6 * s);
    }
    // 흐르는 물
    for (let i = 0; i < 6; i++) {
      const ph = ((t / 1700) + i * 0.18) % 1;
      ctx.fillStyle = "rgba(150,225,240,.6)";
      ctx.fillRect(x - span / 2 + ph * span, y - h - 1.4 * s, 5 * s, 1.8 * s);
    }
  };

  ART.colosseum = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 3, 31 * s, 11 * s);
    const rx = 27 * s, ry = 9.4 * s, h = 21 * s;
    // 외벽
    ctx.beginPath();
    ctx.ellipse(x, y - h, rx, ry, 0, 0, Math.PI);
    ctx.fillStyle = "#d5cbae";
    ctx.fill();
    ctx.fillRect(x - rx, y - h, rx * 2, h);
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI);
    ctx.fillStyle = "#b8ad91"; ctx.fill();
    // 3단 아치
    for (let tier = 0; tier < 3; tier++) {
      const yy = y - h + tier * 6.6 * s + 4 * s;
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * 0.10 + (i / 7) * Math.PI * 0.80;
        const px = x - Math.cos(a) * rx * 0.84;
        const py = yy + Math.sin(a) * ry * 0.52;
        ctx.fillStyle = "rgba(64,56,42,.6)";
        ctx.beginPath();
        ctx.ellipse(px, py, 1.9 * s, 2.5 * s, 0, 0, 7);
        ctx.fill();
        ctx.fillStyle = "rgba(230,224,204,.35)";
        ctx.fillRect(px - 2.4 * s, py - 3.2 * s, 4.8 * s, 0.8 * s);
      }
    }
    // 관중
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const px = x + Math.cos(a) * rx * 0.42, py = y - h + 1.4 * s + Math.sin(a) * ry * 0.38;
      ctx.fillStyle = ["#e8d9b0", "#c46a4a", "#6a86b0", "#d8c08a"][i % 4];
      ctx.beginPath(); ctx.arc(px, py, 1.1 * s, 0, 7); ctx.fill();
    }
    // 차양 깃대
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = "rgba(90,74,52,.55)"; ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.moveTo(x + i * 9 * s, y - h - 2 * s);
      ctx.lineTo(x + i * 9 * s - 2 * s, y - h - 7 * s);
      ctx.stroke();
    }
  };

  /* =========================================================
     4. 중세 성채 · 르네상스 대성당
     ========================================================= */
  ART.castle = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 4, 34 * s, 11 * s);
    const stone = "#a9a696";
    // 성벽
    block(ctx, x, y, 64 * s, 17 * s, 1.2, stone, { stone: true });
    // 총안
    for (let i = -9; i <= 9; i++) {
      ctx.fillStyle = "#8f8c7d";
      ctx.fillRect(x + i * 3.3 * s, y - 20.5 * s, 1.9 * s, 3.5 * s);
      ctx.fillStyle = "rgba(255,255,255,.16)";
      ctx.fillRect(x + i * 3.3 * s, y - 20.5 * s, 1.9 * s, 0.7 * s);
    }
    // 성문(아치 + 철문)
    archHole(ctx, x, y, 9 * s, 12 * s, "#2f2418", "#cfc9b3");
    ctx.strokeStyle = "rgba(190,186,170,.55)"; ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 1.9 * s, y - 11 * s); ctx.lineTo(x + i * 1.9 * s, y); ctx.stroke();
    }
    // 중앙 성탑
    block(ctx, x, y - 5 * s, 24 * s, 32 * s, 1.25, shade(stone, 0.05), { stone: true });
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = "#9b9889";
      ctx.fillRect(x + i * 3.2 * s - 1 * s, y - 38.5 * s, 2.2 * s, 3.6 * s);
    }
    windowsFront(ctx, x, y - 9 * s, 17 * s, 21 * s, 2, 3, t, pal, true);
    // 망루 두 개
    for (const [tx, th] of [[-28, 27], [28, 25]]) {
      const px = x + tx * s;
      ctx.fillStyle = grad(ctx, px - 6.5 * s, 0, px + 6.5 * s, 0, "#bab7a7", "#8d8a7c");
      ctx.fillRect(px - 6.2 * s, y - th * s, 12.4 * s, th * s);
      ctx.strokeStyle = "rgba(70,66,56,.22)"; ctx.lineWidth = 0.6;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(px - 6.2 * s, y - (th * i) / 5 * s); ctx.lineTo(px + 6.2 * s, y - (th * i) / 5 * s); ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(px, y - th * s, 6.2 * s, 2.4 * s, 0, 0, 7);
      ctx.fillStyle = "#c3c0b0"; ctx.fill();
      // 원뿔 지붕
      poly(ctx, [[px - 7.6 * s, y - th * s], [px + 7.6 * s, y - th * s], [px, y - th * s - 14 * s]], "#7b3f3a");
      poly(ctx, [[px - 7.6 * s, y - th * s], [px, y - th * s], [px, y - th * s - 14 * s]], "#93504a");
      flag(ctx, px, y - th * s - 14 * s, s * 0.85, t, "#c7432f", tx > 0 ? 1 : 3);
      // 창
      ctx.fillStyle = "rgba(255,206,130,.8)";
      ctx.fillRect(px - 1.2 * s, y - th * s + 5 * s, 2.4 * s, 4 * s);
      ctx.fillRect(px - 1.2 * s, y - th * s + 14 * s, 2.4 * s, 4 * s);
    }
    // 성문 횃불
    glow(ctx, x - 6.4 * s, y - 9 * s, 11 * s, "#ffb64d", 0.45 + 0.1 * Math.sin(t / 180));
    // 깃발(성벽)
    flag(ctx, x - 20 * s, y - 17 * s, s * 0.7, t, "#d8a13f", 2.4);
  };

  ART.cathedral = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 4, 34 * s, 10 * s);
    const wall = "#e9dec2";
    // 계단·광장
    stairs(ctx, x - 2 * s, y + 2 * s, 40 * s, 2, "#d9d2bc", 2.2 * s);
    // 신랑(본당)
    block(ctx, x - 6 * s, y, 44 * s, 21 * s, 1.1, wall, { stone: true });
    // 측랑(낮은 부속)
    block(ctx, x + 22 * s, y, 12 * s, 13 * s, 0.9, wall);
    // 지붕(타일 줄)
    const rc0 = "#c07a56", rc1 = "#9d5c3f";
    poly(ctx, [[x - 28 * s, y - 21 * s], [x - 20 * s, y - 32 * s], [x + 7 * s, y - 32 * s], [x + 17 * s, y - 21 * s]], rc1);
    poly(ctx, [[x - 28 * s, y - 21 * s], [x - 20 * s, y - 32 * s], [x + 7 * s, y - 32 * s], [x - 4 * s, y - 21 * s]], rc0);
    ctx.strokeStyle = "rgba(110,60,40,.35)"; ctx.lineWidth = 0.7;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 21 * s + i * 4 * s, y - 30.6 * s);
      ctx.lineTo(x - 27 * s + i * 4.2 * s, y - 21.4 * s);
      ctx.stroke();
    }
    // 용마루 장식
    ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - 20 * s, y - 32 * s); ctx.lineTo(x + 7 * s, y - 32 * s); ctx.stroke();
    // 장미창(스테인드글라스)
    const cx = x - 13 * s, cy = y - 12 * s;
    ctx.beginPath(); ctx.arc(cx, cy, 5.4 * s, 0, 7);
    const rg = ctx.createRadialGradient(cx, cy, 0.6, cx, cy, 5.4 * s);
    rg.addColorStop(0, "#f6e6a8"); rg.addColorStop(0.45, "#7fb0d8"); rg.addColorStop(1, "#2f5b8a");
    ctx.fillStyle = rg; ctx.fill();
    ctx.strokeStyle = "#cbbd9c"; ctx.lineWidth = 1.2 * s; ctx.stroke();
    for (let i = 0; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(i / 10 * Math.PI * 2) * 5.1 * s, cy + Math.sin(i / 10 * Math.PI * 2) * 5.1 * s);
      ctx.strokeStyle = "rgba(203,189,156,.9)"; ctx.lineWidth = 0.6 * s; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy, 1.4 * s, 0, 7); ctx.fillStyle = "#f8eec2"; ctx.fill();
    // 아치 창(스테인드글라스)
    for (let i = 0; i < 3; i++) {
      const px = x + 1 * s + i * 7.4 * s;
      ctx.beginPath();
      ctx.moveTo(px - 2.2 * s, y - 4 * s);
      ctx.lineTo(px - 2.2 * s, y - 12 * s);
      ctx.quadraticCurveTo(px, y - 16.4 * s, px + 2.2 * s, y - 12 * s);
      ctx.lineTo(px + 2.2 * s, y - 4 * s);
      ctx.closePath();
      const g2 = ctx.createLinearGradient(px, y - 16 * s, px, y - 4 * s);
      g2.addColorStop(0, "rgba(255,214,140,.9)");
      g2.addColorStop(1, "rgba(190,80,70,.75)");
      ctx.fillStyle = g2; ctx.fill();
      ctx.strokeStyle = "rgba(90,70,50,.6)"; ctx.lineWidth = 0.6 * s;
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, y - 15 * s); ctx.lineTo(px, y - 4 * s);
      ctx.stroke();
    }
    // 종탑(2단 + 첨탑)
    const sx = x + 21 * s, tw = 12 * s, th = 40 * s;
    block(ctx, sx, y, tw, th, 0.95, "#f2e8cf", { stone: true });
    block(ctx, sx, y - th, tw * 0.78, 6 * s, 0.85, "#e6dcc0");
    // 시계
    ctx.beginPath(); ctx.arc(sx, y - th + 1 * s, 2.8 * s, 0, 7);
    ctx.fillStyle = "#f8eed4"; ctx.fill();
    ctx.strokeStyle = "#8d7d5f"; ctx.lineWidth = 0.7 * s; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx, y - th + 1 * s);
    ctx.lineTo(sx + Math.sin(t / 4000) * 1.7 * s, y - th + 1 * s - Math.cos(t / 4000) * 1.7 * s);
    ctx.stroke();
    // 아치 종창
    for (const dx of [-2.6, 2.6]) {
      ctx.beginPath();
      ctx.moveTo(sx + dx * s - 1 * s, y - th + 12 * s);
      ctx.lineTo(sx + dx * s - 1 * s, y - th + 6 * s);
      ctx.quadraticCurveTo(sx + dx * s, y - th + 4 * s, sx + dx * s + 1 * s, y - th + 6 * s);
      ctx.lineTo(sx + dx * s + 1 * s, y - th + 12 * s);
      ctx.closePath();
      ctx.fillStyle = "rgba(40,36,30,.6)"; ctx.fill();
    }
    // 첨탑
    poly(ctx, [[sx - tw * 0.62, y - th - 6 * s], [sx + tw * 0.62, y - th - 6 * s], [sx, y - th - 30 * s]],
      grad(ctx, sx, y - th - 6 * s, sx, y - th - 30 * s, "#f7eed6", "#bda986"));
    ctx.strokeStyle = "#9c8a6a"; ctx.lineWidth = 0.8 * s;
    ctx.beginPath(); ctx.moveTo(sx - tw * 0.62, y - th - 6 * s); ctx.lineTo(sx, y - th - 30 * s); ctx.stroke();
    // 십자
    ctx.strokeStyle = "#f0d78a"; ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.moveTo(sx, y - th - 30 * s); ctx.lineTo(sx, y - th - 38 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 3 * s, y - th - 34.5 * s); ctx.lineTo(sx + 3 * s, y - th - 34.5 * s); ctx.stroke();
    // 버트레스
    for (let i = 0; i < 3; i++) {
      const bx = x - 27 * s + i * 13 * s;
      poly(ctx, [[bx, y], [bx + 3.2 * s, y], [bx + 4.6 * s, y - 15 * s], [bx + 1.4 * s, y - 15 * s]], shade(wall, -0.08));
      ctx.strokeStyle = "rgba(140,120,90,.35)"; ctx.lineWidth = 0.5;
      ctx.stroke();
    }
    // 종소리
    const w = ((t / 2600) % 1 + 1) % 1;
    ctx.strokeStyle = "rgba(255,240,200," + (0.22 * (1 - w)).toFixed(2) + ")";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(sx, y - th - 4 * s, 6 + w * 18, -0.7, 0.7); ctx.stroke();
  };

  /* =========================================================
     5. 르네상스 거리 · 항구
     ========================================================= */
  ART.townhouse = function (ctx, x, y, s, t, pal, p) {
    const cols = ["#e6d2ab", "#d3b492", "#e0bda3", "#cdb996", "#dcc9a4"];
    const c = cols[((p && p.v) || 0) % cols.length];
    const hh = 21 * s + (((p && p.v) || 0) % 3) * 2.2 * s;
    shadow(ctx, x, y + 2, 16 * s, 5 * s);
    block(ctx, x, y, 17.5 * s, hh, 1.05, c, { brick: true });
    // 층 구분선
    ctx.strokeStyle = "rgba(120,96,64,.3)"; ctx.lineWidth = 0.7;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x - 8.7 * s, y - (hh / 3) * i); ctx.lineTo(x + 8.7 * s, y - (hh / 3) * i); ctx.stroke();
    }
    windowsFront(ctx, x, y - 2 * s, 13 * s, hh - 6 * s, 3, 2, t, pal, true);
    // 상점 차양
    ctx.fillStyle = "rgba(176,62,50,.9)";
    poly(ctx, [[x - 4.5 * s, y - 6.5 * s], [x + 4.5 * s, y - 6.5 * s], [x + 5.6 * s, y - 4 * s], [x - 5.6 * s, y - 4 * s]]);
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 ? "#efe3cd" : "#b0402f";
      poly(ctx, [[x + i * 2.2 * s, y - 6.5 * s], [x + (i + 1) * 2.2 * s, y - 6.5 * s], [x + (i + 1) * 2.4 * s + 0.6 * s, y - 4 * s], [x + i * 2.4 * s + 0.6 * s, y - 4 * s]]);
    }
    // 박공 지붕 + 계단식 박공
    poly(ctx, [[x - 9.5 * s, y - hh], [x - 4 * s, y - hh - 6.5 * s], [x + 5 * s, y - hh - 6.5 * s], [x + 10 * s, y - hh]], "#a35f42");
    poly(ctx, [[x - 9.5 * s, y - hh], [x - 4 * s, y - hh - 6.5 * s], [x + 5 * s, y - hh - 6.5 * s], [x + 10 * s, y - hh]], grad(ctx, x, y - hh, x, y - hh - 7 * s, "#bb7050", "#8f4f37"));
    ctx.strokeStyle = "rgba(80,40,28,.3)"; ctx.lineWidth = 0.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 6 * s + i * 4 * s, y - hh - 5 * s);
      ctx.lineTo(x - 8 * s + i * 4.2 * s, y - hh - 0.5 * s);
      ctx.stroke();
    }
    // 굴뚝
    ctx.fillStyle = "#9a8b74";
    ctx.fillRect(x + 5.5 * s, y - hh - 9 * s, 2.8 * s, 5 * s);
    if (p && p.seed > 0.62) smoke(ctx, x + 6.9 * s, y - hh - 10 * s, t, p.seed, s * 0.5, "200,198,190", 0.7);
  };

  ART.lighthouse = function (ctx, x, y, s, t) {
    shadow(ctx, x, y + 2, 12 * s, 4 * s);
    // 암초
    ellipse(ctx, x, y + 1, 13 * s, 4 * s, "#8b8878");
    // 줄무늬 탑
    poly(ctx, [[x - 7.4 * s, y], [x + 7.4 * s, y], [x + 4.4 * s, y - 27 * s], [x - 4.4 * s, y - 27 * s]], "#efe9db");
    for (let i = 0; i < 4; i++) {
      const y0 = y - i * 6.6 * s, y1 = y - (i + 1) * 6.6 * s;
      const w0 = 7.4 - i * 0.72, w1 = 7.4 - (i + 1) * 0.72;
      if (i % 2 === 0) {
        poly(ctx, [[x - w0 * s, y0], [x + w0 * s, y0], [x + w1 * s, y1], [x - w1 * s, y1]], "#c2493a");
      }
    }
    // 갤러리
    ctx.fillStyle = "#4c4a44";
    ctx.fillRect(x - 6 * s, y - 29 * s, 12 * s, 1.6 * s);
    ctx.strokeStyle = "#4c4a44"; ctx.lineWidth = 0.7;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 1.2 * s, y - 29 * s); ctx.lineTo(x + i * 1.2 * s, y - 31 * s); ctx.stroke();
    }
    // 등명기
    ctx.fillStyle = "rgba(255,244,200,.95)";
    ctx.fillRect(x - 3.2 * s, y - 35 * s, 6.4 * s, 6 * s);
    ctx.strokeStyle = "#4c4a44"; ctx.lineWidth = 0.8;
    ctx.strokeRect(x - 3.2 * s, y - 35 * s, 6.4 * s, 6 * s);
    poly(ctx, [[x - 3.8 * s, y - 35 * s], [x + 3.8 * s, y - 35 * s], [x, y - 38.5 * s]], "#4c4a44");
    const beam = 0.7 + 0.3 * Math.sin(t / 700);
    glow(ctx, x, y - 32 * s, 20 * s * beam, "#fff0b0", 0.5);
    // 회전 빛줄기
    const ang = (t / 2400) % (Math.PI * 2);
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#fff6cc";
    ctx.beginPath();
    ctx.moveTo(x, y - 32 * s);
    ctx.lineTo(x + Math.cos(ang) * 46 * s, y - 32 * s + Math.sin(ang) * 12 * s - 6 * s);
    ctx.lineTo(x + Math.cos(ang) * 46 * s, y - 32 * s + Math.sin(ang) * 12 * s + 6 * s);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  ART.crane = function (ctx, x, y, s, t) {
    const sw = Math.sin(t / 2000) * 0.1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sw);
    ctx.strokeStyle = "#6b5a44"; ctx.lineWidth = 2.2 * s;
    ctx.beginPath(); ctx.moveTo(-9 * s, 0); ctx.lineTo(0, -32 * s); ctx.lineTo(9 * s, 0); ctx.stroke();
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.moveTo(0, -32 * s); ctx.lineTo(22 * s, -28 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -32 * s); ctx.lineTo(-10 * s, -24 * s); ctx.stroke();
    // 도르래 줄
    ctx.strokeStyle = "rgba(50,42,32,.85)"; ctx.lineWidth = 0.8 * s;
    const drop = 12 + Math.sin(t / 1600) * 4;
    ctx.beginPath(); ctx.moveTo(22 * s, -28 * s); ctx.lineTo(22 * s, -28 * s + drop * s); ctx.stroke();
    ctx.fillStyle = "#8a6b42";
    ctx.fillRect(20 * s, -28 * s + drop * s, 4 * s, 3.4 * s);
    ctx.strokeStyle = "#5a4a36"; ctx.lineWidth = 1 * s;
    ctx.beginPath(); ctx.moveTo(-9 * s, 0); ctx.lineTo(9 * s, 0); ctx.stroke();
    ctx.restore();
  };

  ART.warehouse = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 2, 19 * s, 6 * s);
    block(ctx, x, y, 25 * s, 13 * s, 1.1, "#b8a183", { brick: true });
    // 톱니 지붕
    for (let i = 0; i < 3; i++) {
      const px = x - 11 * s + i * 8 * s;
      poly(ctx, [[px, y - 13 * s], [px + 6.5 * s, y - 13 * s], [px + 6.5 * s, y - 17.5 * s]], "#7d6b57");
      ctx.fillStyle = "rgba(190,208,220,.55)";
      ctx.fillRect(px + 4.6 * s, y - 17 * s, 1.6 * s, 3.4 * s);
    }
    // 큰 문 + 셔터
    ctx.fillStyle = "#5a4531";
    ctx.fillRect(x - 4 * s, y - 9 * s, 8 * s, 9 * s);
    ctx.strokeStyle = "rgba(220,210,190,.4)"; ctx.lineWidth = 0.6;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(x - 4 * s, y - i * 1.8 * s); ctx.lineTo(x + 4 * s, y - i * 1.8 * s); ctx.stroke();
    }
    // 호이스트 빔
    ctx.strokeStyle = "#6b5436"; ctx.lineWidth = 1.3 * s;
    ctx.beginPath(); ctx.moveTo(x + 8 * s, y - 13 * s); ctx.lineTo(x + 13 * s, y - 19 * s); ctx.stroke();
  };

  ART.ship = function (ctx, x, y, s, t, pal, p) {
    const bob = Math.sin(t / 1100 + ((p && p.phase) || 0)) * 1.3 * s;
    ctx.save();
    ctx.translate(0, bob);
    // 선체(선체 판)
    poly(ctx, [[x - 17 * s, y], [x + 17 * s, y], [x + 12.5 * s, y - 7.5 * s], [x - 12.5 * s, y - 7.5 * s]],
      grad(ctx, x, y - 7.5 * s, x, y, "#8d6c44", "#5d4527"));
    poly(ctx, [[x - 17 * s, y], [x - 12 * s, y + 3.4 * s], [x + 12 * s, y + 3.4 * s], [x + 17 * s, y]], "#45311d");
    ctx.strokeStyle = "rgba(240,230,210,.22)"; ctx.lineWidth = 0.6;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 5 * s, y - 1 * s); ctx.lineTo(x + i * 5 * s, y - 6.5 * s); ctx.stroke();
    }
    // 선미 장식
    poly(ctx, [[x + 15 * s, y - 7.5 * s], [x + 18 * s, y - 12 * s], [x + 15 * s, y - 11 * s]], "#8d6c44");
    // 돛대·활대·돛
    for (const [mx, hh, sw] of [[-7, 33, 11], [2, 37, 13], [11, 28, 8.5]]) {
      ctx.strokeStyle = "#6b4f2e"; ctx.lineWidth = 1.7 * s;
      ctx.beginPath(); ctx.moveTo(x + mx * s, y - 6 * s); ctx.lineTo(x + mx * s, y - hh * s); ctx.stroke();
      const sway = Math.sin(t / 900 + mx) * 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(x + mx * s, y - hh * s + 2 * s);
      ctx.quadraticCurveTo(x + (mx - sw) * s + sway, y - hh * 0.55 * s, x + mx * s, y - 9 * s);
      ctx.quadraticCurveTo(x + (mx + sw * 0.55) * s, y - hh * 0.55 * s, x + mx * s, y - hh * s + 2 * s);
      ctx.closePath();
      ctx.fillStyle = "rgba(249,245,234,.95)"; ctx.fill();
      ctx.strokeStyle = "rgba(186,176,158,.8)"; ctx.lineWidth = 0.6 * s; ctx.stroke();
      // 활대
      ctx.strokeStyle = "rgba(120,96,64,.7)"; ctx.lineWidth = 0.7 * s;
      ctx.beginPath();
      ctx.moveTo(x + (mx - sw) * s + sway, y - hh * 0.6 * s);
      ctx.lineTo(x + (mx + sw * 0.4) * s, y - hh * 0.6 * s);
      ctx.stroke();
    }
    // 삭구
    ctx.strokeStyle = "rgba(70,60,48,.45)"; ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(x - 7 * s, y - 33 * s); ctx.lineTo(x - 17 * s, y - 6 * s);
    ctx.moveTo(x + 2 * s, y - 37 * s); ctx.lineTo(x + 17 * s, y - 7 * s);
    ctx.stroke();
    flag(ctx, x + 11 * s, y - 28 * s, s * 0.72, t, "#c94a3a", 1);
    ctx.restore();
    // 항적
    for (let i = 0; i < 3; i++) {
      const ph = ((t / 1500) + i * 0.3) % 1;
      ctx.strokeStyle = "rgba(255,255,255," + (0.24 * (1 - ph)).toFixed(2) + ")";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(x, y + 3 * s, 15 * s + ph * 15 * s, 2.4 * s + ph * 2 * s, 0, 0, 7);
      ctx.stroke();
    }
  };

  /* =========================================================
     6. 산업 · 근대
     ========================================================= */
  ART.factory = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 3, 28 * s, 9 * s);
    block(ctx, x, y, 40 * s, 17 * s, 1.2, "#9c7b5f", { brick: true });
    // 톱니 지붕 + 천창
    for (let i = 0; i < 4; i++) {
      const px = x - 18 * s + i * 9.2 * s;
      poly(ctx, [[px, y - 17 * s], [px + 7.4 * s, y - 17 * s], [px + 7.4 * s, y - 23.5 * s]], "#5c5148");
      ctx.fillStyle = "rgba(180,205,220,.55)";
      ctx.fillRect(px + 5.4 * s, y - 22.6 * s, 1.8 * s, 4.4 * s);
      ctx.strokeStyle = "rgba(40,36,30,.5)"; ctx.lineWidth = 0.5;
      ctx.strokeRect(px + 5.4 * s, y - 22.6 * s, 1.8 * s, 4.4 * s);
    }
    // 아치 창(따뜻한 불빛)
    for (let i = 0; i < 5; i++) {
      const px = x - 15 * s + i * 7.4 * s;
      ctx.beginPath();
      ctx.moveTo(px - 2.2 * s, y - 4 * s);
      ctx.lineTo(px - 2.2 * s, y - 11 * s);
      ctx.quadraticCurveTo(px, y - 14 * s, px + 2.2 * s, y - 11 * s);
      ctx.lineTo(px + 2.2 * s, y - 4 * s);
      ctx.closePath();
      ctx.fillStyle = "rgba(255,198,110,.8)"; ctx.fill();
      ctx.strokeStyle = "rgba(60,44,30,.6)"; ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, y - 13 * s); ctx.lineTo(px, y - 4 * s); ctx.stroke();
    }
    // 문
    ctx.fillStyle = "#4a3421";
    ctx.fillRect(x + 13 * s, y - 9 * s, 6 * s, 9 * s);
    // 굴뚝 2개(밴드)
    for (const [cx, hh, sd] of [[-14, 42, 0.2], [6, 48, 0.7]]) {
      const cw = 3.2 * s;
      ctx.fillStyle = grad(ctx, x + cx * s - cw, 0, x + cx * s + cw, 0, "#96775c", "#6b5241");
      ctx.fillRect(x + cx * s - cw, y - 17 * s - hh * s, cw * 2, hh * s);
      ctx.fillStyle = "#5c4638";
      ctx.fillRect(x + cx * s - cw * 1.25, y - 17 * s - hh * s - 2.4 * s, cw * 2.5, 2.6 * s);
      for (let i = 1; i < 6; i++) {
        ctx.fillStyle = "rgba(240,230,214,.16)";
        ctx.fillRect(x + cx * s - cw, y - 17 * s - hh * s + (hh / 6) * i * s, cw * 2, 0.8 * s);
      }
      smoke(ctx, x + cx * s, y - 19 * s - hh * s, t, sd, s * 1.2, "120,118,112", 1);
    }
  };

  ART.station = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 2, 26 * s, 8 * s);
    block(ctx, x - 2 * s, y, 38 * s, 14 * s, 1.1, "#c9b295", { brick: true });
    // 유리 아치 지붕
    ctx.beginPath();
    ctx.ellipse(x - 2 * s, y - 14 * s, 21 * s, 13 * s, 0, Math.PI, 0);
    ctx.fillStyle = grad(ctx, x, y - 27 * s, x, y - 14 * s, "#93a4b2", "#5d6b78");
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x - 2 * s, y - 14 * s, 21 * s, 13 * s, 0, Math.PI, 0);
    ctx.clip();
    for (let i = -4; i <= 4; i++) {
      ctx.strokeStyle = "rgba(226,236,242,.45)"; ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.moveTo(x - 2 * s + i * 4.6 * s, y - 14 * s);
      ctx.lineTo(x - 2 * s + i * 4.6 * s, y - 28 * s);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x - 2 * s, y - 14 * s, 21 * s, 13 * s * (i / 3), 0, Math.PI, 0);
      ctx.stroke();
    }
    ctx.restore();
    // 시계탑
    const tx = x + 19 * s;
    block(ctx, tx, y, 9 * s, 26 * s, 1.0, "#d8c3a4", { stone: true });
    poly(ctx, [[tx - 5 * s, y - 26 * s], [tx + 5 * s, y - 26 * s], [tx, y - 33 * s]], "#7d6349");
    ctx.beginPath(); ctx.arc(tx, y - 21 * s, 3.2 * s, 0, 7);
    ctx.fillStyle = "#f6ecd6"; ctx.fill();
    ctx.strokeStyle = "#4a4238"; ctx.lineWidth = 0.8 * s; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx, y - 21 * s);
    ctx.lineTo(tx + Math.sin(t / 3000) * 2 * s, y - 21 * s - Math.cos(t / 3000) * 2 * s);
    ctx.stroke();
    // 승강장 지붕·가스등
    for (let i = 0; i < 3; i++) {
      const px = x - 18 * s + i * 13 * s;
      ctx.strokeStyle = "#5a5348"; ctx.lineWidth = 1 * s;
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y - 10 * s); ctx.stroke();
      glow(ctx, px, y - 11 * s, 8 * s, "#ffd28a", 0.45);
      ctx.fillStyle = "#fff0c0";
      ctx.beginPath(); ctx.arc(px, y - 11 * s, 1.5 * s, 0, 7); ctx.fill();
    }
  };

  ART.manor = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 3, 27 * s, 8 * s);
    block(ctx, x, y, 34 * s, 21 * s, 1.15, "#d8c8ac", { brick: true });
    // 박공 지붕
    poly(ctx, [[x - 19 * s, y - 21 * s], [x - 8 * s, y - 32 * s], [x + 9 * s, y - 32 * s], [x + 19 * s, y - 21 * s]], "#5e4a47");
    poly(ctx, [[x - 19 * s, y - 21 * s], [x - 8 * s, y - 32 * s], [x + 9 * s, y - 32 * s], [x + 19 * s, y - 21 * s]], grad(ctx, x, y - 21 * s, x, y - 32 * s, "#7c6561", "#4d3b39"));
    ctx.strokeStyle = "rgba(30,22,20,.3)"; ctx.lineWidth = 0.6;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 3.6 * s, y - 31 * s);
      ctx.lineTo(x + i * 4.2 * s, y - 21.6 * s);
      ctx.stroke();
    }
    // 지붕창(dormer)
    for (const dx of [-9, 3]) {
      poly(ctx, [[x + dx * s - 3 * s, y - 24 * s], [x + dx * s, y - 28 * s], [x + dx * s + 3 * s, y - 24 * s]], "#6b5551");
      ctx.fillStyle = "rgba(255,206,130,.75)";
      ctx.fillRect(x + dx * s - 1.6 * s, y - 24 * s, 3.2 * s, 2.6 * s);
    }
    // 돌출 창
    block(ctx, x - 7 * s, y, 10 * s, 23 * s, 1.05, "#e2d3b8");
    poly(ctx, [[x - 12.5 * s, y - 23 * s], [x - 7 * s, y - 29 * s], [x - 1.5 * s, y - 23 * s]], "#5e4a47");
    windowsFront(ctx, x + 7 * s, y - 4 * s, 13 * s, 15 * s, 2, 2, t, pal, true);
    windowsFront(ctx, x - 7 * s, y - 6 * s, 7 * s, 15 * s, 3, 1, t, pal, true);
    // 현관 포치
    poly(ctx, [[x + 0.5 * s, y - 9 * s], [x + 6 * s, y - 12 * s], [x + 11.5 * s, y - 9 * s]], "#6b5551");
    ctx.fillStyle = "#4b3a2c";
    ctx.fillRect(x + 2.4 * s, y - 8 * s, 6 * s, 8 * s);
    ctx.strokeStyle = "#e8dcc0"; ctx.lineWidth = 0.7;
    ctx.strokeRect(x + 2.4 * s, y - 8 * s, 6 * s, 8 * s);
    // 굴뚝
    for (const dx of [-13, 11]) {
      ctx.fillStyle = "#8d6a5c";
      ctx.fillRect(x + dx * s, y - 35 * s, 3.6 * s, 8 * s);
      ctx.fillStyle = "#6f5248";
      ctx.fillRect(x + dx * s - 0.6 * s, y - 35.8 * s, 4.8 * s, 1.2 * s);
      smoke(ctx, x + dx * s + 1.8 * s, y - 36 * s, t, dx * 0.1, s * 0.62);
    }
    // 가스등·울타리
    for (const gx of [-20, 20]) {
      ctx.strokeStyle = "#3f3f3a"; ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.moveTo(x + gx * s, y); ctx.lineTo(x + gx * s, y - 13 * s); ctx.stroke();
      glow(ctx, x + gx * s, y - 14 * s, 10 * s, "#ffd28a", 0.5);
      ctx.fillStyle = "#fff0c0";
      ctx.beginPath(); ctx.arc(x + gx * s, y - 14 * s, 1.8 * s, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = "rgba(60,60,54,.55)"; ctx.lineWidth = 0.8 * s;
    for (let i = -24; i <= -18; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * s, y); ctx.lineTo(x + i * s, y - 4 * s); ctx.stroke();
    }
  };

  /* =========================================================
     7. 현대 · 미래
     ========================================================= */
  ART.decoTower = function (ctx, x, y, s, t, pal, p) {
    const hue = (p && p.v) || 0;
    const body = hue ? "#4a4356" : "#3e4a5e";
    shadow(ctx, x, y + 2, 17 * s, 5 * s);
    block(ctx, x, y, 27 * s, 19 * s, 1.2, body);
    block(ctx, x, y - 19 * s, 19 * s, 23 * s, 1.15, shade(body, 0.06));
    block(ctx, x, y - 42 * s, 12 * s, 21 * s, 1.1, shade(body, 0.12));
    // 수직 플루팅
    ctx.strokeStyle = "rgba(255,255,255,.10)"; ctx.lineWidth = 0.8;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 3.4 * s, y - 4 * s);
      ctx.lineTo(x + i * 3.4 * s, y - 18 * s);
      ctx.stroke();
    }
    // 네온 밴드
    const pulse = 0.55 + 0.45 * Math.sin(t / 900 + hue);
    for (const [yy, w] of [[-19, 9.5], [-42, 6], [-63, 3.2]]) {
      ctx.strokeStyle = rgba(pal.accent, 0.5 + 0.45 * pulse);
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.moveTo(x - w * s, y + yy * s); ctx.lineTo(x + w * s, y + yy * s); ctx.stroke();
      glow(ctx, x, y + yy * s, 16 * s, pal.accent, 0.12 + 0.1 * pulse);
    }
    // 첨탑
    poly(ctx, [[x - 3.4 * s, y - 63 * s], [x + 3.4 * s, y - 63 * s], [x, y - 78 * s]], shade(body, 0.24));
    windowsFront(ctx, x, y - 4 * s, 23 * s, 13 * s, 2, 4, t, pal, true);
    windowsFront(ctx, x, y - 25 * s, 16 * s, 15 * s, 3, 3, t, pal, true);
    windowsFront(ctx, x, y - 46 * s, 9 * s, 13 * s, 3, 2, t, pal, true);
    // 옥상 조명
    glow(ctx, x, y - 66 * s, 8 * s, "#ff5a4a", Math.sin(t / 700) > 0 ? 0.6 : 0.15);
  };

  ART.glassTower = function (ctx, x, y, s, t, pal, p) {
    const hh = (p && p.h) || 74;
    const w = 21 * s;
    shadow(ctx, x, y + 2, 16 * s, 5 * s);
    // 포디움
    block(ctx, x, y, w * 0.92, 8 * s, 1.1, "#6b7c8c");
    // 커튼월 본체
    ctx.fillStyle = grad(ctx, x - w / 2, 0, x + w / 2, 0, "#94bcd4", "#456c88");
    ctx.fillRect(x - w / 2, y - hh * s, w, hh * s);
    // 커튼월 그리드
    const rows = Math.round(hh / 4.4);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 5; c++) {
        const lit = Math.abs(Math.sin(t / 2200 + r * 1.3 + c * 2.1));
        ctx.fillStyle = "rgba(180,225,245," + (0.08 + 0.26 * lit).toFixed(2) + ")";
        ctx.fillRect(x - w / 2 + 1.4 * s + c * (w / 5), y - hh * s + r * (hh / rows) * s + 1.1 * s, (w / 5) - 2.2 * s, (hh / rows) * s - 1.4 * s);
      }
    }
    // 멀리언
    ctx.strokeStyle = "rgba(226,244,252,.35)"; ctx.lineWidth = 0.5;
    for (let c = 1; c < 5; c++) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + c * (w / 5), y - hh * s);
      ctx.lineTo(x - w / 2 + c * (w / 5), y);
      ctx.stroke();
    }
    // 반사 하이라이트
    ctx.fillStyle = "rgba(235,250,255,.28)";
    poly(ctx, [[x - w / 2 + 2 * s, y], [x - w / 2 + 6.5 * s, y], [x + 1.5 * s, y - hh * s], [x - 2.5 * s, y - hh * s]]);
    // 옥상
    ctx.fillStyle = "#d3dee6";
    ctx.fillRect(x - w / 2 - 1 * s, y - hh * s - 3 * s, w + 2 * s, 3 * s);
    ctx.fillStyle = "#8fa2b0";
    ctx.fillRect(x - 2 * s, y - hh * s - 8 * s, 4 * s, 5 * s);
    if (Math.sin(t / 700) > 0) glow(ctx, x, y - hh * s - 9 * s, 7 * s, "#ff5a4a", 0.7);
  };

  ART.ecoTower = function (ctx, x, y, s, t, pal, p) {
    const hh = (p && p.h) || 66;
    shadow(ctx, x, y + 2, 16 * s, 5 * s);
    // 기단 정원
    block(ctx, x, y, 24 * s, 4 * s, 1.0, "#8fa88f");
    // 원통 타워
    ctx.fillStyle = grad(ctx, x - 11 * s, 0, x + 11 * s, 0, "#eaf2e6", "#a4bda8");
    ctx.fillRect(x - 10.5 * s, y - 4 * s - hh * s, 21 * s, hh * s);
    ctx.beginPath(); ctx.ellipse(x, y - 4 * s - hh * s, 10.5 * s, 3.6 * s, 0, 0, 7);
    ctx.fillStyle = "#ddeada"; ctx.fill();
    // 수직 정원 밴드
    for (let i = 0; i < 5; i++) {
      const yy = y - 10 * s - i * 12 * s;
      for (let k = -3; k <= 3; k++) {
        const r = 1.7 * s + Math.abs(Math.sin(t / 1600 + i + k)) * 0.6 * s;
        ctx.beginPath();
        ctx.arc(x + k * 2.8 * s, yy + Math.sin(k + i) * 1.2 * s, r, 0, 7);
        ctx.fillStyle = (i + k) % 2 ? "rgba(86,168,96,.9)" : "rgba(112,196,116,.85)";
        ctx.fill();
      }
    }
    // 창 밴드
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "rgba(180,225,240,.55)";
      ctx.fillRect(x - 8 * s, y - 20 * s - i * 12 * s, 16 * s, 2.4 * s);
    }
    // 옥상 터빈
    const rot = t / 420;
    ctx.save();
    ctx.translate(x, y - 4 * s - hh * s - 9 * s);
    ctx.strokeStyle = "#9aa8a2"; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.moveTo(0, 9 * s); ctx.lineTo(0, 0); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.rotate(rot + i * Math.PI * 2 / 3);
      ctx.fillStyle = "#f4f8f5";
      ctx.fillRect(-0.8 * s, -11 * s, 1.6 * s, 11 * s);
      ctx.restore();
    }
    ctx.restore();
    // 태양광 지붕
    ctx.fillStyle = "rgba(38,72,116,.9)";
    ctx.fillRect(x - 7.5 * s, y - 4 * s - hh * s - 2.4 * s, 15 * s, 2.6 * s);
    ctx.strokeStyle = "rgba(150,200,240,.5)"; ctx.lineWidth = 0.5;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 7.5 * s + i * 5 * s, y - 4 * s - hh * s - 2.4 * s);
      ctx.lineTo(x - 7.5 * s + i * 5 * s, y - 4 * s - hh * s + 0.2 * s);
      ctx.stroke();
    }
  };

  ART.orbitalElevator = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 2, 17 * s, 5 * s);
    // 기단(계단식)
    block(ctx, x, y, 30 * s, 6 * s, 1.15, "#5a6a80");
    block(ctx, x, y - 6 * s, 18 * s, 4 * s, 1.1, "#6a7c94");
    const H = 300 * s;
    // 궤도 기둥
    const g = ctx.createLinearGradient(x - 3 * s, 0, x + 3 * s, 0);
    g.addColorStop(0, "#e6eef8"); g.addColorStop(0.5, "#9db4cc"); g.addColorStop(1, "#5d7288");
    ctx.fillStyle = g;
    ctx.fillRect(x - 2.2 * s, y - 10 * s - H, 4.4 * s, H);
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.fillRect(x - 1.9 * s, y - 10 * s - H, 0.7 * s, H);
    // 상승 캡슐
    for (let i = 0; i < 3; i++) {
      const ph = ((t / 5200) + i * 0.33) % 1;
      const cy = y - 10 * s - ph * H;
      glow(ctx, x, cy, 12 * s, "#7fd4ff", 0.55);
      ctx.fillStyle = "#e6f8ff";
      ctx.fillRect(x - 4.2 * s, cy - 3.2 * s, 8.4 * s, 6.4 * s);
      ctx.fillStyle = "rgba(80,170,220,.9)";
      ctx.fillRect(x - 2.6 * s, cy - 1.8 * s, 5.2 * s, 3.6 * s);
    }
    // 링
    for (let i = 0; i < 4; i++) {
      const yy = y - 46 * s - i * 68 * s;
      ctx.strokeStyle = "rgba(150,220,255,.32)"; ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.ellipse(x, yy, 17 * s, 4.4 * s, 0, 0, 7); ctx.stroke();
    }
    // 기단 조명
    glow(ctx, x, y - 11 * s, 32 * s, "#7fd4ff", 0.22);
    ctx.fillStyle = "#8fe0ff";
    ctx.fillRect(x - 14 * s, y - 11 * s, 28 * s, 1.6 * s);
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = "rgba(180,240,255,.85)";
      ctx.fillRect(x + i * 4 * s, y - 9 * s, 1.6 * s, 1.2 * s);
    }
  };

  ART.dome = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 2, 21 * s, 6 * s);
    block(ctx, x, y, 30 * s, 7 * s, 1.15, "#66748a");
    // 에어록
    ctx.fillStyle = "#8a98ac";
    ctx.fillRect(x - 4 * s, y - 10 * s, 8 * s, 4 * s);
    glow(ctx, x, y - 9 * s, 8 * s, "#7fd4ff", 0.4);
    const r = 14 * s;
    ctx.beginPath();
    ctx.ellipse(x, y - 7 * s, r, r * 0.74, 0, Math.PI, 0);
    ctx.closePath();
    const g = ctx.createRadialGradient(x - r * 0.3, y - 7 * s - r * 0.5, 2, x, y - 7 * s, r);
    g.addColorStop(0, "rgba(216,248,255,.9)");
    g.addColorStop(1, "rgba(84,146,196,.6)");
    ctx.fillStyle = g; ctx.fill();
    // 돔 리브
    ctx.strokeStyle = "rgba(226,246,255,.55)"; ctx.lineWidth = 0.8;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y - 7 * s, Math.abs(i) * r * 0.24 + 1, r * 0.74, 0, Math.PI, 0);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(x, y - 7 * s, r, r * 0.74, 0, Math.PI, 0); ctx.stroke();
    // 내부 불빛
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + (i + 0.5) / 6 * Math.PI;
      ctx.fillStyle = "rgba(190,255,225,.75)";
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.55, y - 7 * s + Math.sin(a) * r * 0.36, 1.4 * s, 0, 7); ctx.fill();
    }
  };

  ART.rocketPad = function (ctx, x, y, s, t, pal, p) {
    const cycle = (t % 9000) / 9000;
    const launching = cycle < 0.42;
    const lift = launching ? Math.pow(cycle / 0.42, 2) * 74 : 0;
    shadow(ctx, x, y + 2, 17 * s, 5 * s);
    block(ctx, x, y, 24 * s, 5 * s, 1.15, "#5b6473");
    ctx.strokeStyle = "rgba(140,220,255,.45)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x - 2 * s, y - 5 * s, 9 * s, 3 * s, 0, 0, 7); ctx.stroke();
    // 발사대 타워
    ctx.strokeStyle = "#7b8494"; ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(x + 9 * s, y - 5 * s); ctx.lineTo(x + 9 * s, y - 44 * s);
    ctx.moveTo(x + 5 * s, y - 5 * s); ctx.lineTo(x + 5 * s, y - 44 * s);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 5 * s, y - 10 * s - i * 7.5 * s);
      ctx.lineTo(x + 9 * s, y - 14 * s - i * 7.5 * s);
      ctx.stroke();
    }
    // 로켓
    const rx = x - 3 * s, ry = y - 6 * s - lift * s;
    ctx.fillStyle = "#eef1f4";
    ctx.fillRect(rx - 3.2 * s, ry - 27 * s, 6.4 * s, 27 * s);
    ctx.fillStyle = "rgba(200,210,220,.75)";
    ctx.fillRect(rx + 0.6 * s, ry - 27 * s, 2.6 * s, 27 * s);
    poly(ctx, [[rx - 3.2 * s, ry - 27 * s], [rx + 3.2 * s, ry - 27 * s], [rx, ry - 35 * s]], "#d84b3a");
    poly(ctx, [[rx - 3.2 * s, ry - 27 * s], [rx, ry - 27 * s], [rx, ry - 35 * s]], "#ef6a56");
    // 창
    ctx.fillStyle = "rgba(120,200,240,.9)";
    ctx.beginPath(); ctx.arc(rx, ry - 22 * s, 1.2 * s, 0, 7); ctx.fill();
    // 핀
    poly(ctx, [[rx - 3.2 * s, ry - 7 * s], [rx - 6.8 * s, ry], [rx - 3.2 * s, ry]], "#c2c8d0");
    poly(ctx, [[rx + 3.2 * s, ry - 7 * s], [rx + 6.8 * s, ry], [rx + 3.2 * s, ry]], "#aab2bc");
    // 밴드
    ctx.fillStyle = "#8d99a8";
    ctx.fillRect(rx - 3.2 * s, ry - 18 * s, 6.4 * s, 1.4 * s);
    ctx.fillStyle = "#d84b3a";
    ctx.fillRect(rx - 3.2 * s, ry - 12 * s, 6.4 * s, 1 * s);
    if (launching) {
      const fl = 12 + Math.random() * 8;
      glow(ctx, rx, ry + 2 * s, 24 * s, "#ffb347", 0.75);
      poly(ctx, [[rx - 2.4 * s, ry], [rx + 2.4 * s, ry], [rx + 1.2 * s, ry + fl * s], [rx - 1.2 * s, ry + fl * s]], "#ffd27a");
      poly(ctx, [[rx - 1.3 * s, ry], [rx + 1.3 * s, ry], [rx, ry + fl * 0.7 * s]], "#fff3c4");
      smoke(ctx, rx, ry + 4 * s, t * 1.6, 0.4, s * 1.5, "200,205,215", 1.4);
    } else {
      glow(ctx, rx, ry, 12 * s, "#7fd4ff", 0.22);
    }
  };

  ART.lunarDome = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 2, 23 * s, 6 * s);
    block(ctx, x, y, 36 * s, 4 * s, 1.2, "#8d939c", { stone: true });
    for (const [dx, r] of [[-10, 9.5], [8, 11.5]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, y - 4 * s, r * s, r * 0.7 * s, 0, Math.PI, 0);
      ctx.closePath();
      const g = ctx.createRadialGradient(x + dx * s - 3 * s, y - 4 * s - r * 0.6 * s, 1, x + dx * s, y - 4 * s, r * s);
      g.addColorStop(0, "rgba(236,244,255,.96)");
      g.addColorStop(1, "rgba(146,162,190,.75)");
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(210,226,255,.5)"; ctx.lineWidth = 0.8; ctx.stroke();
      // 리브
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(x + dx * s, y - 4 * s, Math.abs(i) * r * 0.2 * s + 1, r * 0.7 * s, 0, Math.PI, 0);
        ctx.stroke();
      }
      // 창
      for (let i = 0; i < 3; i++) {
        const a = Math.PI + (i + 1) / 4 * Math.PI;
        ctx.fillStyle = "rgba(255,220,150," + (0.55 + 0.3 * Math.abs(Math.sin(t / 1200 + i))).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(x + dx * s + Math.cos(a) * r * 0.55 * s, y - 4 * s + Math.sin(a) * r * 0.4 * s, 1.3 * s, 0, 7);
        ctx.fill();
      }
    }
    // 연결 통로
    ctx.fillStyle = "#9aa0aa";
    ctx.fillRect(x - 6 * s, y - 9 * s, 13 * s, 4.4 * s);
    ctx.fillStyle = "rgba(255,214,150,.6)";
    ctx.fillRect(x - 5 * s, y - 7.6 * s, 11 * s, 1.2 * s);
    // 태양광 패널
    ctx.fillStyle = "#2c4a78";
    poly(ctx, [[x - 20 * s, y - 6 * s], [x - 12 * s, y - 8 * s], [x - 12 * s, y - 6 * s], [x - 20 * s, y - 4 * s]]);
    // 안테나
    ctx.strokeStyle = "#c8d0dc"; ctx.lineWidth = 1 * s;
    ctx.beginPath(); ctx.moveTo(x + 9 * s, y - 13 * s); ctx.lineTo(x + 9 * s, y - 27 * s); ctx.stroke();
    if (Math.sin(t / 600) > 0) glow(ctx, x + 9 * s, y - 27 * s, 6 * s, "#ff6a5a", 0.8);
  };

  ART.starport = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 3, 36 * s, 10 * s);
    // 착륙 링
    ctx.beginPath(); ctx.ellipse(x, y - 4 * s, 32 * s, 10.5 * s, 0, 0, 7);
    ctx.fillStyle = "#2b3450"; ctx.fill();
    ctx.strokeStyle = rgba(pal.accent, 0.8); ctx.lineWidth = 1.8 * s; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y - 6 * s, 22 * s, 7 * s, 0, 0, 7);
    ctx.strokeStyle = "rgba(150,200,255,.45)"; ctx.lineWidth = 1 * s; ctx.stroke();
    // 조명
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const px = x + Math.cos(a) * 28 * s, py = y - 4 * s + Math.sin(a) * 9.2 * s;
      const on = (Math.sin(t / 500 + i) > 0);
      ctx.fillStyle = on ? "#bfe6ff" : "rgba(120,160,220,.35)";
      ctx.beginPath(); ctx.arc(px, py, 1.3 * s, 0, 7); ctx.fill();
    }
    // 중앙 타워
    block(ctx, x, y - 10 * s, 11 * s, 28 * s, 1.1, "#3f4a68");
    block(ctx, x, y - 38 * s, 7 * s, 6 * s, 1.0, "#55628a");
    glow(ctx, x, y - 46 * s, 18 * s, pal.accent, 0.45 + 0.2 * Math.sin(t / 800));
    // 정박 우주선
    for (let i = 0; i < 2; i++) {
      const ang = t / 2600 + i * Math.PI;
      const px = x + Math.cos(ang) * 23 * s, py = y - 13 * s + Math.sin(ang) * 7 * s;
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = "#cfd8ea";
      poly(ctx, [[-6.5 * s, 0], [6.5 * s, 0], [0, -4.2 * s]]);
      ctx.fillStyle = "#8fa3c4";
      poly(ctx, [[-6.5 * s, 0], [6.5 * s, 0], [0, 2.6 * s]]);
      ctx.fillStyle = "rgba(170,220,255,.9)";
      ctx.beginPath(); ctx.ellipse(1 * s, -1.2 * s, 1.6 * s, 1 * s, 0, 0, 7); ctx.fill();
      glow(ctx, 0, 1.4 * s, 7 * s, "#7fd4ff", 0.55);
      ctx.restore();
    }
  };

  /* =========================================================
     8. 소품
     ========================================================= */
  ART.field = function (ctx, x, y, s, t, pal, p) {
    for (let i = -4; i <= 4; i++) {
      const yy = y - 6 * s + i * 2.2 * s;
      const sway = Math.sin(t / 1400 + i) * 1.2 * s;
      ctx.strokeStyle = i % 2 ? "rgba(214,178,80,.9)" : "rgba(190,152,62,.85)";
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(x - 16 * s + Math.abs(i) * 2 * s, yy);
      ctx.quadraticCurveTo(x + sway, yy - 1.4 * s, x + 16 * s - Math.abs(i) * 2 * s, yy);
      ctx.stroke();
    }
  };

  ART.market = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 1, 13 * s, 4 * s);
    // 좌판
    ctx.fillStyle = "#8a6a45";
    ctx.fillRect(x - 9.5 * s, y - 10 * s, 19 * s, 10 * s);
    ctx.strokeStyle = "rgba(60,44,28,.4)"; ctx.lineWidth = 0.6;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 3 * s, y - 10 * s); ctx.lineTo(x + i * 3 * s, y); ctx.stroke();
    }
    // 줄무늬 차양
    for (let i = 0; i < 5; i++) {
      poly(ctx, [[x - 11 * s + i * 4.4 * s, y - 10 * s], [x - 11 * s + (i + 1) * 4.4 * s, y - 10 * s],
        [x - 8.6 * s + (i + 1) * 4.4 * s, y - 16 * s], [x - 8.6 * s + i * 4.4 * s, y - 16 * s]], i % 2 ? "#efe5d6" : "#c25b48");
    }
    ctx.strokeStyle = "rgba(70,50,34,.4)"; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(x - 11 * s, y - 10 * s); ctx.lineTo(x + 11 * s, y - 10 * s); ctx.stroke();
    // 상품
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ["#d8a13f", "#c8583f", "#7fa050", "#b8823a"][i];
      ctx.beginPath(); ctx.arc(x - 6 * s + i * 4 * s, y - 3.4 * s, 1.3 * s, 0, 7); ctx.fill();
    }
  };

  ART.obelisk = function (ctx, x, y, s, t, pal, p) {
    shadow(ctx, x, y + 1, 9 * s, 3 * s);
    block(ctx, x, y, 13 * s, 4 * s, 1.0, "#c9c2a8", { stone: true });
    poly(ctx, [[x - 2.7 * s, y - 4 * s], [x + 2.7 * s, y - 4 * s], [x + 1.7 * s, y - 31 * s], [x - 1.7 * s, y - 31 * s]], "#e0d9bf");
    poly(ctx, [[x + 0.4 * s, y - 4 * s], [x + 2.7 * s, y - 4 * s], [x + 1.7 * s, y - 31 * s], [x + 0.4 * s, y - 31 * s]], "#b8b096");
    poly(ctx, [[x - 1.7 * s, y - 31 * s], [x + 1.7 * s, y - 31 * s], [x, y - 36 * s]], "#f2ebd1");
    // 상형문자
    ctx.strokeStyle = "rgba(120,108,80,.4)"; ctx.lineWidth = 0.5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 1.2 * s, y - 8 * s - i * 4.4 * s);
      ctx.lineTo(x + 1.2 * s, y - 8 * s - i * 4.4 * s);
      ctx.stroke();
    }
  };

  ART.ruin = function (ctx, x, y, s, t, pal, p) {
    ctx.save();
    ctx.fillStyle = "#b8b09a";
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, y);
    ctx.lineTo(x - 8 * s, y - 10 * s);
    ctx.lineTo(x - 5 * s, y - 12 * s);
    ctx.lineTo(x - 2 * s, y - 9 * s);
    ctx.lineTo(x - 2 * s, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a39b86";
    ctx.fillRect(x + 1 * s, y - 6 * s, 3 * s, 6 * s);
    ctx.fillStyle = "#c9c1aa";
    ctx.fillRect(x - 10 * s, y - 3 * s, 4 * s, 1.6 * s);
    ctx.restore();
  };

  ART.bridge = function (ctx, x, y, s, t, pal, p) {
    // 난간
    ctx.fillStyle = "rgba(120,96,68,.95)";
    ctx.fillRect(x - 21 * s, y - 6 * s, 42 * s, 5.6 * s);
    ctx.fillStyle = "rgba(90,70,48,.95)";
    ctx.fillRect(x - 21 * s, y - 1.4 * s, 42 * s, 2 * s);
    ctx.strokeStyle = "rgba(150,124,86,.95)"; ctx.lineWidth = 1 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 8.4 * s, y - 6 * s); ctx.lineTo(x + i * 8.4 * s, y); ctx.stroke();
    }
    // 난간 기둥
    ctx.fillStyle = "rgba(140,116,80,.9)";
    ctx.fillRect(x - 21 * s, y - 9 * s, 42 * s, 1.4 * s);
    for (let i = -4; i <= 4; i++) {
      ctx.fillRect(x + i * 5 * s, y - 9 * s, 1.2 * s, 3.2 * s);
    }
  };

  /* =========================================================
     동물 · 탈것
     ========================================================= */
  function quadruped(ctx, x, y, s, t, phase, colors, opts) {
    opts = opts || {};
    const walking = opts.walk !== false;
    const dir = opts.dir || 1;
    const sp = opts.speed || 1;
    const leg = walking ? Math.sin(t / 160 * sp + phase) : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    // 그림자
    ctx.fillStyle = "rgba(20,30,20,.18)";
    ellipse(ctx, 0, 0.5, 7 * s, 2.2 * s);
    const [bodyC, darkC] = colors;
    // 다리
    ctx.strokeStyle = darkC; ctx.lineWidth = 1.3 * s;
    for (const [lx, ph] of [[-4.2, 0], [-3.2, 1.6], [3.4, 3.1], [4.4, 1.2]]) {
      const a = Math.sin(leg + ph) * 0.5;
      ctx.beginPath();
      ctx.moveTo(lx * s, -5.4 * s);
      ctx.lineTo(lx * s + Math.sin(a) * 2.6 * s, -0.4 * s);
      ctx.stroke();
    }
    // 몸통
    ctx.fillStyle = bodyC;
    ctx.beginPath(); ctx.ellipse(0, -6.4 * s, 6 * s, 3.4 * s, 0, 0, 7); ctx.fill();
    // 목/머리
    ctx.beginPath();
    ctx.moveTo(4 * s, -7.6 * s);
    ctx.lineTo(8.4 * s, -11.4 * s);
    ctx.lineTo(10.2 * s, -10.2 * s);
    ctx.lineTo(6 * s, -5.4 * s);
    ctx.closePath();
    ctx.fillStyle = bodyC; ctx.fill();
    ellipse(ctx, 9.6 * s, -11.6 * s, 2.3 * s, 1.7 * s, bodyC);
    ctx.fillStyle = darkC;
    ellipse(ctx, 11 * s, -11.4 * s, 0.9 * s, 0.7 * s);
    if (opts.antler) {
      ctx.strokeStyle = "#6b5334"; ctx.lineWidth = 0.9 * s;
      for (const dx of [-1.2, 1.4]) {
        ctx.beginPath();
        ctx.moveTo(9 * s + dx * s, -13 * s);
        ctx.lineTo(9.6 * s + dx * 1.6 * s, -17 * s);
        ctx.moveTo(9.4 * s + dx * 1.2 * s, -15 * s);
        ctx.lineTo(11 * s + dx * 1.6 * s, -15.6 * s);
        ctx.stroke();
      }
    }
    if (opts.tail) {
      ctx.strokeStyle = bodyC; ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(-6 * s, -6.8 * s);
      ctx.lineTo(-8.4 * s, -8.4 * s - Math.sin(t / 260 + phase) * 1.2 * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  ART.deer = function (ctx, x, y, s, t, pal, p) {
    quadruped(ctx, x, y, s * 0.95, t, (p && p.phase) || 0, ["#a97c4e", "#7a5530"], { antler: true, tail: true, dir: (p && p.dir) || 1, speed: 0.8 });
  };
  ART.wolf = function (ctx, x, y, s, t, pal, p) {
    quadruped(ctx, x, y, s * 0.8, t, (p && p.phase) || 0, ["#6f6a63", "#4a463f"], { tail: true, dir: (p && p.dir) || 1, speed: 1.5 });
  };
  ART.horse = function (ctx, x, y, s, t, pal, p) {
    quadruped(ctx, x, y, s * 1.05, t, (p && p.phase) || 0, ["#7a5636", "#4e3520"], { tail: true, dir: (p && p.dir) || 1, speed: 1.2 });
  };
  ART.cow = function (ctx, x, y, s, t, pal, p) {
    quadruped(ctx, x, y, s * 0.95, t, (p && p.phase) || 0, ["#e6dfd2", "#4a4038"], { dir: (p && p.dir) || 1, speed: 0.6 });
  };
  ART.sheep = function (ctx, x, y, s, t, pal, p) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(20,30,20,.16)";
    ellipse(ctx, 0, 0.5, 5 * s, 1.8 * s);
    ctx.fillStyle = "#efeae0";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(-2.6 * s + i * 1.8 * s, -4.4 * s - (i % 2) * 0.8 * s, 2.4 * s, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "#3c3a34";
    ellipse(ctx, 4.4 * s, -5.2 * s, 1.6 * s, 1.3 * s);
    ctx.restore();
  };

  ART.birds = function (ctx, x, y, s, t, pal, p) {
    const n = (p && p.n) || 5;
    const spread = (p && p.spread) || 26;
    for (let i = 0; i < n; i++) {
      const ph = t / 2400 + i * 0.9 + ((p && p.phase) || 0);
      const bx = x + Math.cos(ph * 0.7) * spread * s + (i - n / 2) * 4 * s;
      const by = y - 30 * s + Math.sin(ph * 0.9) * 8 * s + (i % 2) * 5 * s;
      const flap = Math.sin(t / 160 + i * 1.2);
      ctx.strokeStyle = "rgba(48,52,58,.85)";
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(bx - 3.4 * s, by + flap * 1.6 * s);
      ctx.quadraticCurveTo(bx, by - 2.2 * s, bx + 3.4 * s, by + flap * 1.6 * s);
      ctx.stroke();
    }
  };

  ART.gulls = function (ctx, x, y, s, t, pal, p) {
    const n = (p && p.n) || 4;
    for (let i = 0; i < n; i++) {
      const ph = t / 1900 + i * 1.3;
      const bx = x + Math.sin(ph) * 30 * s;
      const by = y - 34 * s + Math.cos(ph * 0.8) * 10 * s;
      const flap = Math.sin(t / 130 + i);
      ctx.strokeStyle = "rgba(250,250,248,.9)";
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(bx - 4 * s, by);
      ctx.quadraticCurveTo(bx - 1.6 * s, by - 2.6 * s - flap * 1.4 * s, bx, by);
      ctx.quadraticCurveTo(bx + 1.6 * s, by - 2.6 * s - flap * 1.4 * s, bx + 4 * s, by);
      ctx.stroke();
    }
  };

  ART.train = function (ctx, x, y, s, t, pal, p) {
    // 화면을 가로질러 달리는 증기기관차
    const period = 15000;
    const ph = ((t + ((p && p.delay) || 0) * 1000) % period) / period;
    const startX = -70 * s, endX = 700 * s;
    const px = startX + ph * (endX - startX);
    const py = y + Math.sin(ph * 6) * 0.6 * s;
    const dir = 1;
    ctx.save();
    ctx.translate(px, py);
    // 연기
    for (let i = 0; i < 5; i++) {
      const sp = (((t / 900) + i * 0.2) % 1 + 1) % 1;
      ctx.fillStyle = "rgba(220,218,210," + (0.5 * (1 - sp)).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(-20 * s - sp * 12 * s, -14 * s - sp * 20 * s, (2 + sp * 6) * s, 0, 7);
      ctx.fill();
    }
    // 차체
    ctx.fillStyle = "#3f4a4e";
    ctx.fillRect(-26 * s, -10 * s, 34 * s, 8 * s);
    ctx.fillStyle = "#20262a";
    ctx.fillRect(-8 * s, -22 * s, 14 * s, 13 * s);
    ctx.fillStyle = "#6b6f70";
    ctx.fillRect(-8 * s, -24 * s, 3 * s, 4 * s);
    // 보일러
    ctx.fillStyle = "#5a4a44";
    ctx.fillRect(-26 * s, -13 * s, 12 * s, 3 * s);
    // 바퀴
    for (const wx of [-22, -14, 2]) {
      ctx.beginPath();
      ctx.arc(wx * s, -1 * s, 3 * s, 0, 7);
      ctx.fillStyle = "#22282c"; ctx.fill();
      ctx.strokeStyle = "#8a8f90"; ctx.lineWidth = 0.8 * s;
      const a = t / 120;
      ctx.beginPath();
      ctx.moveTo(wx * s + Math.cos(a) * 2 * s, -1 * s + Math.sin(a) * 2 * s);
      ctx.lineTo(wx * s - Math.cos(a) * 2 * s, -1 * s - Math.sin(a) * 2 * s);
      ctx.stroke();
    }
    // 열차 칸
    ctx.fillStyle = "#6b5a44";
    ctx.fillRect(10 * s, -12 * s, 22 * s, 9 * s);
    ctx.fillStyle = "rgba(255,214,140,.7)";
    for (let i = 0; i < 4; i++) ctx.fillRect(12 * s + i * 5 * s, -10 * s, 3 * s, 3 * s);
    ctx.restore();
    // 레일
    ctx.strokeStyle = "rgba(70,66,60,.55)"; ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(-40 * s, y + 1.5 * s);
    ctx.lineTo(700 * s, y + 1.5 * s);
    ctx.stroke();
  };

  ART.car = function (ctx, x, y, s, t, pal, p) {
    const period = 9000;
    const ph = ((t + ((p && p.delay) || 0) * 1000) % period) / period;
    const px = -50 * s + ph * 760 * s;
    const py = y;
    const col = (p && p.tint) || ["#c34a3a", "#3a6ec3", "#d8c05a", "#e8e6e0"][Math.floor(((p && p.delay) || 0) * 3) % 4];
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = "rgba(20,26,30,.22)";
    ellipse(ctx, 0, 0.6, 9 * s, 2 * s);
    ctx.fillStyle = col;
    poly(ctx, [[-8 * s, -2.4 * s], [8 * s, -2.4 * s], [6.6 * s, -6.4 * s], [-6.4 * s, -6.4 * s]]);
    ctx.fillStyle = "rgba(180,220,240,.75)";
    poly(ctx, [[-4.6 * s, -4 * s], [4.6 * s, -4 * s], [4 * s, -6 * s], [-4 * s, -6 * s]]);
    for (const wx of [-5, 5]) {
      ctx.beginPath(); ctx.arc(wx * s, -1.4 * s, 1.7 * s, 0, 7);
      ctx.fillStyle = "#22262a"; ctx.fill();
    }
    // 헤드라이트
    ctx.fillStyle = "rgba(255,240,190,.9)";
    ctx.fillRect(7.4 * s, -4.4 * s, 1.4 * s, 1.2 * s);
    ctx.restore();
  };

  ART.plane = function (ctx, x, y, s, t, pal, p) {
    const period = 22000;
    const ph = ((t + ((p && p.delay) || 0) * 3000) % period) / period;
    const px = -80 * s + ph * 820 * s;
    const py = y - Math.sin(ph * Math.PI) * 14 * s;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.06);
    // 항적
    const tg = ctx.createLinearGradient(-40 * s, 0, 0, 0);
    tg.addColorStop(0, "rgba(255,255,255,0)");
    tg.addColorStop(1, "rgba(255,255,255,.35)");
    ctx.fillStyle = tg;
    ctx.fillRect(-40 * s, -0.8 * s, 40 * s, 1.6 * s);
    // 동체
    ctx.fillStyle = "#eef2f5";
    poly(ctx, [[-9 * s, 0], [9 * s, -1 * s], [10 * s, 0.8 * s], [-8 * s, 2 * s]]);
    // 날개
    ctx.fillStyle = "#cfd8de";
    poly(ctx, [[-1 * s, 0], [4 * s, -6 * s], [7 * s, -5.6 * s], [3 * s, 0.4 * s]]);
    poly(ctx, [[-1 * s, 1 * s], [3 * s, 5 * s], [6 * s, 4.6 * s], [3 * s, 1.6 * s]]);
    // 꼬리
    ctx.fillStyle = "#d84b3a";
    poly(ctx, [[-9 * s, 0], [-13 * s, -3 * s], [-12 * s, -2.4 * s], [-8 * s, 1 * s]]);
    ctx.restore();
  };

  ART.zeppelin = function (ctx, x, y, s, t, pal, p) {
    const px = x + Math.sin(t / 5000) * 24 * s;
    ctx.save();
    ctx.translate(px, y);
    ctx.fillStyle = "rgba(230,235,240,.9)";
    ctx.beginPath(); ctx.ellipse(0, 0, 24 * s, 7 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(190,200,210,.9)";
    ctx.beginPath(); ctx.ellipse(0, 2 * s, 24 * s, 5 * s, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#5a6470";
    ctx.fillRect(-6 * s, 6 * s, 12 * s, 3 * s);
    ctx.fillStyle = "#3a424a";
    poly(ctx, [[-24 * s, 0], [-31 * s, -5 * s], [-30 * s, 5 * s]]);
    // 프로펠러
    const a = t / 90;
    ctx.strokeStyle = "rgba(120,130,140,.7)"; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-24 * s - Math.cos(a) * 3 * s, Math.sin(a) * 3 * s);
    ctx.lineTo(-24 * s + Math.cos(a) * 3 * s, -Math.sin(a) * 3 * s);
    ctx.stroke();
    ctx.restore();
  };

  ART.drone = function (ctx, x, y, s, t, pal, p) {
    const ph = t / 1400 + ((p && p.phase) || 0);
    const bx = x + Math.sin(ph) * 18 * s;
    const by = y - 34 * s + Math.cos(ph * 1.3) * 8 * s;
    ctx.save();
    ctx.translate(bx, by);
    ctx.strokeStyle = "#586a78"; ctx.lineWidth = 1.2 * s;
    for (const [dx, dy] of [[-5, -2], [5, -2], [-5, 2], [5, 2]]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * s, dy * s); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(dx * s, dy * s, 3.4 * s, 0.9 * s, 0, 0, 7);
      ctx.strokeStyle = "rgba(120,140,155,.6)"; ctx.stroke();
      ctx.strokeStyle = "#586a78";
    }
    ctx.fillStyle = "#3d4a56";
    ctx.beginPath(); ctx.ellipse(0, 0, 3 * s, 1.8 * s, 0, 0, 7); ctx.fill();
    if (Math.sin(t / 400) > 0) glow(ctx, 0, 1.4 * s, 5 * s, "#6ad8ff", 0.7);
    ctx.restore();
  };

  ART.rover = function (ctx, x, y, s, t, pal, p) {
    const ph = (t / 6000 + ((p && p.phase) || 0)) % 1;
    const bx = x + Math.sin(ph * Math.PI * 2) * 16 * s;
    const dir = Math.cos(ph * Math.PI * 2) > 0 ? 1 : -1;
    ctx.save();
    ctx.translate(bx, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ellipse(ctx, 0, 0.5, 8 * s, 2 * s);
    // 바퀴
    ctx.fillStyle = "#3d4450";
    for (const wx of [-5, 0, 5]) {
      ctx.beginPath(); ctx.arc(wx * s, -1.6 * s, 2.2 * s, 0, 7); ctx.fill();
    }
    // 차체
    ctx.fillStyle = "#d8dde6";
    ctx.fillRect(-7 * s, -7 * s, 14 * s, 5 * s);
    // 태양판
    ctx.fillStyle = "#2a4a80";
    ctx.fillRect(-10 * s, -9 * s, 20 * s, 2.4 * s);
    // 안테나
    ctx.strokeStyle = "#aab4c4"; ctx.lineWidth = 0.9 * s;
    ctx.beginPath(); ctx.moveTo(5 * s, -7 * s); ctx.lineTo(7 * s, -13 * s); ctx.stroke();
    glow(ctx, 7 * s, -13 * s, 4 * s, "#8fb8ff", 0.8);
    ctx.restore();
  };

  ART.satellite = function (ctx, x, y, s, t, pal, p) {
    const ph = t / 6000 + ((p && p.phase) || 0);
    const bx = x + Math.cos(ph) * 40 * s;
    const by = y - 40 * s + Math.sin(ph) * 12 * s;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = "#c8d2e0";
    ctx.fillRect(-4 * s, -2 * s, 8 * s, 4 * s);
    ctx.fillStyle = "#3a5a9a";
    ctx.fillRect(-12 * s, -1.4 * s, 8 * s, 2.8 * s);
    ctx.fillRect(4 * s, -1.4 * s, 8 * s, 2.8 * s);
    glow(ctx, 0, 0, 5 * s, "#8fb8ff", 0.6);
    ctx.restore();
  };

  ART.spaceship = function (ctx, x, y, s, t, pal, p) {
    const period = 9000;
    const ph = ((t + ((p && p.delay) || 0) * 2000) % period) / period;
    const px = -60 * s + ph * 780 * s;
    const py = y - 60 * s - Math.sin(ph * Math.PI) * 20 * s;
    ctx.save();
    ctx.translate(px, py);
    if (ph > 0.5) ctx.scale(-1, 1);
    glow(ctx, -10 * s, 0, 16 * s, pal.accent, 0.5);
    ctx.fillStyle = "#dfe6f2";
    poly(ctx, [[-10 * s, 0], [8 * s, -3.4 * s], [12 * s, 0], [8 * s, 3.4 * s]]);
    ctx.fillStyle = "#8fa3c4";
    poly(ctx, [[-2 * s, -2.4 * s], [2 * s, -8 * s], [5 * s, -2.6 * s]]);
    ctx.fillStyle = "rgba(160,220,255,.8)";
    ctx.beginPath(); ctx.ellipse(2 * s, 0, 2.4 * s, 1.6 * s, 0, 0, 7); ctx.fill();
    ctx.restore();
  };

  ART.walker = function (ctx, x, y, s, t, pal, p) {
    const ph = t / 5000 + ((p && p.phase) || 0);
    const bx = x + Math.sin(ph) * 14 * s;
    const leg = Math.sin(t / 240);
    ctx.save();
    ctx.translate(bx, y);
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ellipse(ctx, 0, 0.4, 4 * s, 1.4 * s);
    ctx.strokeStyle = "#cdd6e4"; ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(-1.4 * s, -8 * s); ctx.lineTo(-1.4 * s + leg * 1.6 * s, 0);
    ctx.moveTo(1.4 * s, -8 * s); ctx.lineTo(1.4 * s - leg * 1.6 * s, 0);
    ctx.stroke();
    ctx.fillStyle = "#e6ecf6";
    ctx.beginPath(); ctx.arc(0, -10 * s, 2.2 * s, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(150,215,255,.9)";
    ctx.beginPath(); ctx.arc(0.6 * s, -10.3 * s, 0.9 * s, 0, 7); ctx.fill();
    ctx.restore();
  };

  ART.fireSmoke = function (ctx, x, y, s, t, pal, p) {
    smoke(ctx, x, y, t, (p && p.seed) || 0.2, s, "200,204,200", 0.8);
  };
  ART.flagpole = function (ctx, x, y, s, t, pal, p) {
    flag(ctx, x, y, s, t, (p && p.color) || "#c0442f", (p && p.phase) || 0);
  };
  ART.wheat = function (ctx, x, y, s, t, pal, p) {
    for (let i = -5; i <= 5; i++) {
      const sway = Math.sin(t / 1200 + i * 0.7) * 2 * s;
      ctx.strokeStyle = "rgba(206,170,70,.9)"; ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(x + i * 2.8 * s, y);
      ctx.lineTo(x + i * 2.8 * s + sway, y - 7 * s - (i % 2) * 2 * s);
      ctx.stroke();
    }
  };
})();
