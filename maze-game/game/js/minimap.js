/* Pasar Malam — minimap: only explored cells, filled by lantern light. */
(function () {
  'use strict';
  var PM = (window.PM = window.PM || {});

  var MW = 320, MH = 188;
  var LM_COLORS = {
    oil: '#ff9d2e', coin: '#ffd94d', key: '#ffe45e',
    gate: '#4d9a5f', coffee: '#d9a066', clock: '#aed8e6'
  };

  function key(x, y) { return x + ',' + y; }

  PM.Minimap = {
    draw: function (ctx, state, full) {
      if (!ctx || !state || !state.grid) return;
      var now = Date.now();
      var w = state.w, h = state.h;
      var pad = full ? 14 : 8;
      var topPad = full ? 30 : pad;
      var cs = Math.max(2, Math.floor(Math.min((MW - pad * 2) / w, (MH - topPad - pad) / h)));
      var ox = Math.round((MW - cs * w) / 2);
      var oy = topPad + Math.round((MH - topPad - pad - cs * h) / 2);

      /* panel background + fine grid */
      ctx.fillStyle = '#120b06';
      ctx.fillRect(0, 0, MW, MH);
      ctx.strokeStyle = 'rgba(107,68,35,0.16)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx <= MW; gx += 16) {
        ctx.beginPath(); ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, MH); ctx.stroke();
      }
      for (var gy = 0; gy <= MH; gy += 16) {
        ctx.beginPath(); ctx.moveTo(0, gy + 0.5); ctx.lineTo(MW, gy + 0.5); ctx.stroke();
      }

      if (full) {
        var info = state.info && state.info.level ? state.info.level : {};
        ctx.font = '700 14px Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffd98a';
        var title = 'Peta Gang';
        if (info.district) title += ' — ' + info.district;
        if (info.name) title += ' · ' + info.name;
        ctx.fillText(title, MW / 2, 15);
      }

      /* explored cells only */
      var exploredCount = 0;
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          if (!(state.explored && state.explored.has(key(x, y)))) continue;
          exploredCount++;
          var px = ox + x * cs, py = oy + y * cs;
          if (state.grid[y][x] === 1) {
            ctx.fillStyle = '#5a3d22';
            ctx.fillRect(px, py, cs, cs);
            ctx.fillStyle = 'rgba(166,58,42,0.85)';
            ctx.fillRect(px, py, cs, Math.max(1, cs * 0.3));
          } else {
            ctx.fillStyle = '#e8cfa3';
            ctx.fillRect(px, py, cs, cs);
          }
        }
      }

      /* compass guide line on the map while the compass is active */
      if (state.compassUntil && now < state.compassUntil && state.landmarks) {
        state.landmarks.forEach(function (lm) {
          if (lm.type !== 'gate') return;
          ctx.strokeStyle = 'rgba(255,179,71,0.8)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(ox + (state.player.x + 0.5) * cs, oy + (state.player.y + 0.5) * cs);
          ctx.lineTo(ox + (lm.x + 0.5) * cs, oy + (lm.y + 0.5) * cs);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      }

      /* chalk dots */
      if (state.chalk) {
        ctx.fillStyle = '#fff3d9';
        state.chalk.forEach(function (k) {
          var p = k.split(','), cx = +p[0], cy = +p[1];
          ctx.beginPath();
          ctx.arc(ox + (cx + 0.5) * cs, oy + (cy + 0.5) * cs, Math.max(1.4, cs * 0.22), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      /* rope-opened cells */
      if (state.ropeOpened) {
        ctx.fillStyle = '#8a5a2b';
        state.ropeOpened.forEach(function (k) {
          var p = k.split(','), cx = +p[0], cy = +p[1];
          ctx.fillRect(ox + cx * cs, oy + (cy + 0.42) * cs, cs, Math.max(1.5, cs * 0.18));
        });
      }

      /* landmarks: explored ones in colour; gate always as a small beacon */
      if (state.landmarks) {
        state.landmarks.forEach(function (lm) {
          if (lm.taken) return;
          var seen = state.explored && state.explored.has(key(lm.x, lm.y));
          var cx = ox + (lm.x + 0.5) * cs, cy = oy + (lm.y + 0.5) * cs;
          if (lm.type === 'gate') {
            var pulse = 0.5 + 0.5 * Math.sin(now / 420);
            ctx.fillStyle = 'rgba(77,154,95,' + (0.25 + pulse * 0.3).toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(cx, cy, Math.max(5, cs * 0.85), 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#7ed492';
            ctx.strokeStyle = '#173d24'; ctx.lineWidth = 1;
            var r = Math.max(3.5, cs * 0.42);
            ctx.beginPath();
            for (var i = 0; i < 10; i++) {
              var ang = -Math.PI / 2 + (i * Math.PI) / 5;
              var rr = i % 2 === 0 ? r : r * 0.45;
              var sx = cx + Math.cos(ang) * rr, sy = cy + Math.sin(ang) * rr;
              if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            return;
          }
          if (!seen) return;
          ctx.fillStyle = LM_COLORS[lm.type] || '#ffb347';
          ctx.strokeStyle = 'rgba(23,16,11,0.8)'; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(2, cs * 0.3), 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        });
      }

      /* player: pulsing amber dot with facing tick */
      var pcx = ox + (state.player.x + 0.5) * cs;
      var pcy = oy + (state.player.y + 0.5) * cs;
      var pp = 0.5 + 0.5 * Math.sin(now / 300);
      ctx.fillStyle = 'rgba(255,179,71,' + (0.3 + pp * 0.35).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(pcx, pcy, Math.max(5, cs * 0.8), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.strokeStyle = '#5a2d10'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(pcx, pcy, Math.max(3, cs * 0.38), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      var dir = state.player.dir || 'down';
      var dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
      var dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
      ctx.strokeStyle = '#fff3d9'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pcx, pcy);
      ctx.lineTo(pcx + dx * cs * 0.55, pcy + dy * cs * 0.55);
      ctx.stroke();
      ctx.lineCap = 'butt';

      /* frame + explored percentage */
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox - 3.5, oy - 3.5, cs * w + 7, cs * h + 7);
      var pct = Math.round((exploredCount / Math.max(1, w * h)) * 100);
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(255,217,138,0.9)';
      ctx.fillText('terjelajah ' + pct + '%', MW - 7, MH - 5);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(191,162,124,0.9)';
      ctx.fillText(full ? 'M: tutup peta' : '★ gerbang', 7, MH - 5);
    }
  };
})();
