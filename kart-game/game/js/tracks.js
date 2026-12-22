/* Roda Copot — 24 trek: 6 pasar malam Indonesia x 4 layout.
   Tiap layout adalah poligon titik kendali yang benar-benar beda bentuk
   (oval, S, hairpin, jepit), dihaluskan Catmull-Rom, lalu divariasikan
   per tempat (cermin, skala, jitter deterministik) supaya tidak ada
   dua trek yang sama persis. Seluruh trek muat di kanvas 1280x900. */
(function () {
  'use strict';
  var RC = window.RC = window.RC || {};
  var U = RC.Util;
  var CX = 640, CY = 478, RX = 478, RY = 318;

  var VENUES = [
    { id: 'melati',   name: 'Pasar Malam Melati',   city: 'Tangerang',
      palette: { ground: '#173d2c', asphalt: '#3b3f46', edge: '#f2c14e', accent: '#e4572e' },
      shortcut: 'Gang Sempit Melati' },
    { id: 'sekaten',  name: 'Sekaten',              city: 'Yogyakarta',
      palette: { ground: '#2c2118', asphalt: '#45403a', edge: '#f6e3b4', accent: '#c0392b' },
      shortcut: 'Lorong Alun-Alun' },
    { id: 'kodam',    name: 'Pasar Malam Kodam',    city: 'Surabaya',
      palette: { ground: '#14333a', asphalt: '#3a4149', edge: '#ffd166', accent: '#ef476f' },
      shortcut: 'Jalan Tikus Kodam' },
    { id: 'gasibu',   name: 'Gasibu Malam',         city: 'Bandung',
      palette: { ground: '#1d3320', asphalt: '#3f4440', edge: '#fefae0', accent: '#f4a261' },
      shortcut: 'Sela Tenda Gasibu' },
    { id: 'cinde',    name: 'Pasar Cinde',          city: 'Palembang',
      palette: { ground: '#33241a', asphalt: '#474139', edge: '#ffe8a3', accent: '#2a9d8f' },
      shortcut: 'Dermaga Kecil Cinde' },
    { id: 'merdeka',  name: 'Lapangan Merdeka',     city: 'Medan',
      palette: { ground: '#1c2b33', asphalt: '#3d434b', edge: '#f2c14e', accent: '#e76f51' },
      shortcut: 'Pintu Belakang Merdeka' }
  ];

  /* Titik kendali ternormalisasi (-1..1). Urutan = arah balapan.
     y positif ke bawah (koordinat kanvas). */
  var LAYOUTS = [
    { id: 'oval', name: 'Oval Lampion', width: 122, points: [
      [0, 0.88], [0.62, 0.78], [0.94, 0.32], [0.94, -0.32], [0.55, -0.82],
      [0, -0.90], [-0.55, -0.82], [-0.94, -0.32], [-0.94, 0.32], [-0.62, 0.78]] },
    { id: 's', name: 'Tikungan S', width: 112, points: [
      [-0.55, 0.85], [0.25, 0.90], [0.85, 0.62], [0.95, 0.08], [0.68, -0.38],
      [0.22, -0.14], [-0.18, -0.58], [-0.62, -0.86], [-0.95, -0.40],
      [-0.90, 0.28], [-0.92, 0.62]] },
    { id: 'hairpin', name: 'Hairpin Gerobak', width: 106, points: [
      [-0.72, 0.76], [0.35, 0.86], [0.88, 0.56], [0.93, 0.06], [0.60, -0.10],
      [0.80, -0.46], [0.44, -0.86], [-0.36, -0.89], [-0.88, -0.54],
      [-0.96, 0.10], [-0.90, 0.54]] },
    { id: 'jepit', name: 'Jepit Bianglala', width: 116, points: [
      [-0.15, 0.88], [0.65, 0.80], [0.95, 0.34], [0.54, -0.04], [0.76, -0.56],
      [0.34, -0.90], [-0.32, -0.85], [-0.70, -0.50], [-0.44, -0.02],
      [-0.91, 0.30], [-0.70, 0.75]] }
  ];

  function catmull(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }

  function buildPoints(venueIdx, layoutIdx) {
    var layout = LAYOUTS[layoutIdx];
    var rand = U.rng(1000 + venueIdx * 131 + layoutIdx * 17);
    var flip = (venueIdx % 2 === 1) ? -1 : 1;
    var sx = 0.94 + rand() * 0.06;
    var sy = 0.92 + rand() * 0.08;
    var rot = (rand() - 0.5) * 0.07;
    var ctrl = layout.points.map(function (p) {
      var x = p[0] * flip * sx + (rand() - 0.5) * 0.055;
      var y = p[1] * sy + (rand() - 0.5) * 0.055;
      var rx = x * Math.cos(rot) - y * Math.sin(rot);
      var ry = x * Math.sin(rot) + y * Math.cos(rot);
      return [rx, ry];
    });
    /* Cermin juga membalik arah putaran trek: separuh tempat berputar
       searah jarum jam, separuh berlawanan — jadi miring kiri dan
       miring kanan sama-sama punya trek andalannya. */

    var pts = [], per = 8, n = ctrl.length, i, j;
    for (i = 0; i < n; i++) {
      var p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i],
          p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
      for (j = 0; j < per; j++) {
        var q = catmull(p0, p1, p2, p3, j / per);
        pts.push([
          Math.round(U.clamp(CX + q[0] * RX, 148, 1132)),
          Math.round(U.clamp(CY + q[1] * RY, 148, 812))
        ]);
      }
    }
    return pts;
  }

  function measure(pts) {
    var cum = [0], total = 0, i;
    for (i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      total += U.dist(a[0], a[1], b[0], b[1]);
      cum.push(total);
    }
    return { cum: cum, length: total };
  }

  /* Titik + arah singgung pada fraksi progress 0..1 di sepanjang trek. */
  function pointAt(track, frac) {
    var f = ((frac % 1) + 1) % 1;
    var target = f * track.length, pts = track.points, cum = track.cum;
    var i = 0;
    while (i < pts.length - 1 && cum[i + 1] < target) i++;
    var a = pts[i], b = pts[(i + 1) % pts.length];
    var seg = Math.max(1, cum[i + 1] - cum[i]);
    var t = U.clamp((target - cum[i]) / seg, 0, 1);
    return {
      x: U.lerp(a[0], b[0], t), y: U.lerp(a[1], b[1], t),
      angle: Math.atan2(b[1] - a[1], b[0] - a[0])
    };
  }

  function offsetPoint(track, frac, lane) {
    var p = pointAt(track, frac);
    /* Kanan arah jalan = singgung diputar +90 derajat (y ke bawah). */
    return [Math.round(p.x - Math.sin(p.angle) * lane),
            Math.round(p.y + Math.cos(p.angle) * lane)];
  }

  var tracks = [];
  VENUES.forEach(function (venue, vi) {
    LAYOUTS.forEach(function (layout, li) {
      var pts = buildPoints(vi, li);
      var m = measure(pts);
      var track = {
        id: venue.id + '-' + layout.id,
        name: venue.name + ' — ' + layout.name,
        venue: venue.name + ', ' + venue.city,
        layout: layout.name,
        points: pts,
        width: layout.width + ((vi * 3 + li) % 3) * 4 - 4,
        laps: RC.Config.LAPS,
        palette: venue.palette,
        length: Math.round(m.length),
        cum: m.cum
      };
      /* Shortcut: memotong satu tikungan lewat infield. Lebih pendek,
         lebih sempit, dan kerb-nya melonggarkan roda. */
      var entryF = [0.13, 0.30, 0.52, 0.70][li];
      var exitF = entryF + 0.17;
      var a = pointAt(track, entryF), b = pointAt(track, exitF);
      function inward(p, t, pull) {
        var x = U.lerp(a.x, b.x, t), y = U.lerp(a.y, b.y, t);
        return [Math.round(U.lerp(x, CX, pull)), Math.round(U.lerp(y, CY, pull))];
      }
      track.shortcut = {
        name: venue.shortcut,
        entry: entryF, exit: exitF % 1,
        points: [[Math.round(a.x), Math.round(a.y)],
                 inward(a, 0.33, 0.16), inward(a, 0.66, 0.16),
                 [Math.round(b.x), Math.round(b.y)]]
      };
      var lanes = [-26, 24, 0, -24, 26, 0, -18];
      track.itemSpots = [0.07, 0.21, 0.37, 0.51, 0.67, 0.83, 0.95].map(function (f, i) {
        return offsetPoint(track, f, lanes[i]);
      });
      track.boostPads = [0.17, 0.46, 0.78].map(function (f) {
        var p = pointAt(track, f);
        return [Math.round(p.x), Math.round(p.y), Math.round(p.angle * 1000) / 1000];
      });
      /* Pit di sisi dalam garis start: berhenti di sini, roda dipasang
         ulang, tapi lawan terus melaju. */
      var start = pointAt(track, 0);
      var toCentre = Math.atan2(CY - start.y, CX - start.x);
      var pitCx = U.clamp(start.x + Math.cos(toCentre) * (track.width / 2 + 58), 170, 1110);
      var pitCy = U.clamp(start.y + Math.sin(toCentre) * (track.width / 2 + 58), 170, 790);
      track.pit = { x: Math.round(pitCx - 84), y: Math.round(pitCy - 36), w: 168, h: 72 };
      track.startAngle = start.angle;
      tracks.push(track);
    });
  });
  RC.TRACKS = tracks;

  var CUP_NAMES = [
    ['Piala Lampion', 'Empat trek pembuka di bawah lampu gantung.'],
    ['Piala Gerobak', 'Gerobak bakso di tiap tikungan. Jangan senggol.'],
    ['Piala Bianglala', 'Miring seperti bianglala, cepat seperti bianglala jatuh.'],
    ['Piala Kembang Api', 'Percikan roda bersaing dengan kembang api.'],
    ['Piala Sate Madura', 'Asap sate menutupi racing line.'],
    ['Piala Odong-Odong', 'Musik keras, roda longgar, tetap gas.'],
    ['Piala Pasar Kaget', 'Trek muncul entah dari mana, seperti pasar kaget.'],
    ['Piala Kerupuk', 'Renyah di luar, miring di dalam.'],
    ['Piala Es Teh', 'Dingin di gelas, panas di aspal.'],
    ['Piala Tukang Parkir', 'Priiit. Mundur terus. Miring terus.'],
    ['Piala Layangan', 'Angin kencang menarik kart miringmu.'],
    ['Piala Roda Copot', 'Piala terakhir. Roda boleh copot, semangat jangan.']
  ];
  RC.CUPS = CUP_NAMES.map(function (c, i) {
    var ids = [0, 2, 4, 1].map(function (vOff, k) {
      var venue = (i + vOff) % 6;
      var layout = (i + k) % 4;
      return tracks[venue * 4 + layout].id;
    });
    return {
      id: 'cup-' + (i + 1), name: c[0], desc: c[1], trackIds: ids,
      weather: RC.Config.WEATHERS[i % 4].id
    };
  });

  /* Karier: 24 trek x 4 cuaca = 96 balapan. */
  RC.CAREER = [];
  tracks.forEach(function (track) {
    RC.Config.WEATHERS.forEach(function (w) {
      var cup = null;
      RC.CUPS.forEach(function (c) { if (!cup && c.trackIds.indexOf(track.id) >= 0) cup = c.id; });
      RC.CAREER.push({
        id: 'career-' + (RC.CAREER.length + 1),
        trackId: track.id, weather: w.id, cupId: cup,
        name: track.name + ' · ' + w.name
      });
    });
  });

  RC.trackById = function (id) {
    for (var i = 0; i < tracks.length; i++) if (tracks[i].id === id) return tracks[i];
    return tracks[0];
  };
  RC.cupById = function (id) {
    for (var i = 0; i < RC.CUPS.length; i++) if (RC.CUPS[i].id === id) return RC.CUPS[i];
    return RC.CUPS[0];
  };
  RC.weatherById = function (id) {
    var list = RC.Config.WEATHERS;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  };
  RC.pointAt = pointAt;
})();
