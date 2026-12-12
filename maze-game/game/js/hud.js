/* Pasar Malam — HUD updater with DOM write caching. */
(function () {
  'use strict';
  var PM = (window.PM = window.PM || {});

  var els = null;
  var cache = {};
  var toolRows = null;

  function grab() {
    if (els) return els;
    els = {
      level: document.getElementById('hud-level'),
      time: document.getElementById('hud-time'),
      steps: document.getElementById('hud-steps'),
      coins: document.getElementById('hud-coins'),
      oilBar: document.getElementById('hud-oil-bar'),
      oilNum: document.getElementById('hud-oil-num'),
      tools: document.getElementById('hud-tools'),
      msg: document.getElementById('hud-msg')
    };
    return els;
  }

  function setText(el, cacheKey, text) {
    if (!el) return;
    if (cache[cacheKey] === text) return;
    cache[cacheKey] = text;
    el.textContent = text;
  }

  function buildTools(state) {
    var e = grab();
    if (!e.tools) return;
    var defs = PM.TOOL_DEFS || [];
    e.tools.innerHTML = '';
    toolRows = [];
    defs.forEach(function (def, i) {
      var row = document.createElement('div');
      row.className = 'tool';
      var k = document.createElement('span');
      k.className = 'k';
      k.textContent = def.key || String(i + 1);
      var nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = def.name || def.id;
      nm.title = def.desc || '';
      var ch = document.createElement('span');
      ch.className = 'ch';
      ch.textContent = '×0';
      row.appendChild(k);
      row.appendChild(nm);
      row.appendChild(ch);
      if (def.desc) row.title = def.desc;
      e.tools.appendChild(row);
      toolRows.push({ row: row, ch: ch, last: null, empty: null });
    });
  }

  PM.HUD = {
    fmtTime: function (ms) {
      if (!isFinite(ms) || ms < 0) ms = 0;
      var totalTenths = Math.floor(ms / 100);
      var tenths = totalTenths % 10;
      var totalSec = Math.floor(totalTenths / 10);
      var sec = totalSec % 60;
      var min = Math.floor(totalSec / 60);
      return min + ':' + (sec < 10 ? '0' : '') + sec + '.' + tenths;
    },

    update: function (state) {
      if (!state) return;
      var e = grab();
      var now = Date.now();
      var info = state.info || {};
      var lvl = info.level || {};

      /* level line: district · level n/12 · name · shortest path */
      var parts = [];
      if (lvl.district) parts.push(lvl.district);
      var n = (typeof lvl.n === 'number') ? lvl.n : (state.levelIdx + 1);
      parts.push('Level ' + n + '/12');
      if (lvl.name) parts.push(lvl.name);
      var line = parts.join(' · ');
      if (info.shortest) line += ' · jalur ' + info.shortest;
      if (state.locked) line += state.hasKey ? ' · 🔑 kunci di tangan' : ' · 🔒 gerbang terkunci';
      setText(e.level, 'level', line);

      setText(e.time, 'time', PM.HUD.fmtTime(state.elapsedMs));
      setText(e.steps, 'steps', String(state.steps || 0));
      setText(e.coins, 'coins', (state.coins || 0) + '/' + (state.coinsTotal || 0));

      /* oil bar + seconds */
      var frac = state.oilMaxMs > 0 ? Math.max(0, Math.min(1, state.oilMs / state.oilMaxMs)) : 0;
      var pct = Math.round(frac * 100);
      if (e.oilBar && cache.oilPct !== pct) {
        cache.oilPct = pct;
        e.oilBar.style.width = pct + '%';
        if (frac < 0.15) {
          e.oilBar.style.background = 'repeating-linear-gradient(45deg, #d94f30 0 10px, #b03a20 10px 20px)';
        } else if (frac < 0.3) {
          e.oilBar.style.background = 'repeating-linear-gradient(45deg, #ff8a3d 0 10px, #e56f1e 10px 20px)';
        } else {
          e.oilBar.style.background = 'repeating-linear-gradient(45deg, #ffb347 0 10px, #ff9d2e 10px 20px)';
        }
      }
      var oilSec = Math.ceil(Math.max(0, state.oilMs) / 1000);
      setText(e.oilNum, 'oilNum', oilSec + ' dtk');
      if (e.oilNum && cache.oilLow !== (frac < 0.25)) {
        cache.oilLow = frac < 0.25;
        e.oilNum.style.color = cache.oilLow ? '#ff7a5c' : '#ffd98a';
      }

      /* tools with charges */
      var defs = PM.TOOL_DEFS || [];
      if (!toolRows || toolRows.length !== defs.length) buildTools(state);
      if (toolRows) {
        for (var i = 0; i < toolRows.length; i++) {
          var charge = (state.charges && typeof state.charges[i] === 'number') ? state.charges[i] : 0;
          var tr = toolRows[i];
          if (tr.last !== charge) {
            tr.last = charge;
            tr.ch.textContent = '×' + charge;
          }
          var empty = charge <= 0;
          if (tr.empty !== empty) {
            tr.empty = empty;
            tr.row.className = empty ? 'tool empty' : 'tool';
          }
        }
      }

      /* status badges appended to the message line when no toast is up:
         frozen clock / compass / sprint indicators */
      var badges = [];
      if (state.frozenUntil && now < state.frozenUntil) {
        badges.push('◷ waktu beku ' + Math.ceil((state.frozenUntil - now) / 1000) + ' dtk');
      }
      if (state.compassUntil && now < state.compassUntil) {
        badges.push('🧭 kompas aktif ' + Math.ceil((state.compassUntil - now) / 1000) + ' dtk');
      }
      if (state.sprint && state.status === 'playing') badges.push('🏃 lari — minyak boros');
      if (state.status === 'won') badges.push('🎉 sampai gerbang!');
      if (state.status === 'dark') badges.push('🌑 lentera padam…');

      /* toast message */
      var showMsg = state.msg && state.msgUntil && now < state.msgUntil;
      setText(e.msg, 'msg', showMsg ? state.msg : badges.join(' · '));
      if (e.msg && cache.msgVis !== !!showMsg) {
        cache.msgVis = !!showMsg;
        e.msg.style.opacity = showMsg ? '1' : '0.35';
      }
    }
  };
})();
