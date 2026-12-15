/* vr.html?path=N : «ورشة بَنّاء 3D» — A-Frame version of the path-1 game.
   Same levels as project.json paths[].activity.levels (choose / sort / order), same questions and feedback.
   Input: mouse/touch click, gaze (VR headset, fuse), or a hand controller laser (all fire the "click" event).
   Text is drawn on canvas textures so Arabic is shaped correctly; nothing here changes the learning content. */
(function () {
  "use strict";
  var U = window.UI, S = U.data, $ = U.$, ID = S.identity || {};
  var EMO = ID.emoji || "👷";
  var n = parseInt(U.param("path"), 10);
  var paths = S.paths || [];
  var P = paths.filter(function (p) { return p.n === n && p.activity && p.activity.levels; })[0]
       || (isNaN(n) ? paths.filter(function (p) { return p.activity && p.activity.levels; })[0] : null);
  U.muteButton($("mute"));
  if (!P) { $("intro").querySelector(".vr-card").innerHTML = '<h1 class="h1">لا توجد ورشة لهذا المسار</h1><p>افتح الرابط من الكتاب كما هو.</p>'; return; }
  var A = P.activity, LV = A.levels, total = LV.length;
  var KIND = { choose: "اختر", sort: "صنّف", order: "رتّب" };
  var FONT = '"Tajawal","IBM Plex Sans Arabic",sans-serif';
  var INK = "#0F2A5C", BLUE = "#2563EB", GOLD = "#FFB020";
  var FAST = U.reduced();
  var state = { lv: 0, stars: [], miss: 0, done: 0, need: 1, sel: null, busy: false };
  window.GAME = state; // for testing in the browser console

  document.title = A.title + " · " + (ID.book_title || "");
  $("i-kicker").textContent = U.pathLabel(P) + " · " + P.name;
  $("i-title").textContent = "ورشة بَنّاء 3D";
  $("i-lead").textContent = U.ar(total) + " مراحل داخل ورشة ثلاثية الأبعاد، وفي كل مرحلة ثلاث نجوم.";
  ["انظر حولك بتحريك الشاشة أو الفأرة.", "انقر على البطاقة المناسبة، وفي التصنيف انقر البطاقة ثم الصندوق.", "إذا أخطأت جرّب مرة أخرى، وأنهِ المراحل كلها لتجمع النجوم."]
    .forEach(function (t) { $("i-how").appendChild(U.el("li", "", t)); });


  /* ---------- drawn shapes (replace emoji so each picture is exactly the shape it names) ---------- */
  function poly(ctx, pts, cx, cy, R, fill, stroke) {
    ctx.beginPath();
    pts.forEach(function (p, i) { var x = cx + p[0] * R, y = cy + p[1] * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = R * 0.06; ctx.lineJoin = "round"; ctx.strokeStyle = stroke || "#0F2A5C"; ctx.stroke();
  }
  function hexPts(k) { var a = []; for (var i = 0; i < 6; i++) { var t = Math.PI / 3 * i + Math.PI / 6; a.push([Math.cos(t) * k, Math.sin(t) * k]); } return a; }
  function disc(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); }
  function rect(ctx, cx, cy, R, w, h, fill, rad) {
    var x = cx - w * R, y = cy - h * R; rr(ctx, x, y, w * 2 * R, h * 2 * R, rad || 0);
    ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = R * 0.06; ctx.strokeStyle = "#0F2A5C"; ctx.stroke();
  }
  var ICONS = {
    "مثلث": function (c, x, y, R) { poly(c, [[0, -0.9], [1, 0.8], [-1, 0.8]], x, y, R, "#2563EB"); },
    "مربع": function (c, x, y, R) { poly(c, [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]], x, y, R, "#F59E0B"); },
    "مستطيل": function (c, x, y, R) { poly(c, [[-1.1, -0.65], [1.1, -0.65], [1.1, 0.65], [-1.1, 0.65]], x, y, R, "#15803D"); },
    "شبه منحرف": function (c, x, y, R) { poly(c, [[-0.5, -0.65], [0.5, -0.65], [1.1, 0.65], [-1.1, 0.65]], x, y, R, "#B45309"); },
    "شكل سداسي": function (c, x, y, R) { poly(c, hexPts(1), x, y, R, "#6D28D9"); },
    "متوازي أضلاع": function (c, x, y, R) { poly(c, [[-0.5, -0.65], [1.2, -0.65], [0.5, 0.65], [-1.2, 0.65]], x, y, R, "#0E7490"); },
    "شراع القارب": function (c, x, y, R) {
      poly(c, [[-0.1, -0.95], [0.85, 0.5], [-0.1, 0.5]], x, y, R, "#F8FAFC");
      poly(c, [[-0.2, -0.45], [-0.2, 0.5], [-0.85, 0.5]], x, y, R, "#93C5FD");
      rect(c, x - 0.15 * R, y - 0.2 * R, R, 0.03, 0.8, "#78350F");
      poly(c, [[-1.0, 0.62], [1.0, 0.62], [0.7, 0.95], [-0.7, 0.95]], x, y, R, "#B45309");
    },
    "قطعة بيتزا": function (c, x, y, R) {
      poly(c, [[-0.9, -0.75], [0.9, -0.75], [0, 0.95]], x, y, R, "#FBBF24");
      rect(c, x, y - 0.8 * R, R, 0.98, 0.12, "#C2410C", R * 0.08);
      disc(c, x - 0.3 * R, y - 0.3 * R, R * 0.14, "#DC2626"); disc(c, x + 0.3 * R, y - 0.3 * R, R * 0.14, "#DC2626"); disc(c, x, y + 0.2 * R, R * 0.14, "#DC2626");
    },
    "باب": function (c, x, y, R) {
      rect(c, x, y, R, 0.6, 1, "#A16207"); rect(c, x, y - 0.45 * R, R, 0.38, 0.35, "#CA8A04"); rect(c, x, y + 0.4 * R, R, 0.38, 0.35, "#CA8A04"); disc(c, x + 0.38 * R, y, R * 0.07, "#FDE68A");
    },
    "خيمة": function (c, x, y, R) {
      poly(c, [[0, -0.9], [1.1, 0.8], [-1.1, 0.8]], x, y, R, "#F97316");
      poly(c, [[0, -0.1], [0.4, 0.8], [-0.4, 0.8]], x, y, R, "#7C2D12");
    },
    "وجه النرد": function (c, x, y, R) {
      rect(c, x, y, R, 0.85, 0.85, "#fff", R * 0.2);
      [[-0.45, -0.45], [0.45, -0.45], [0, 0], [-0.45, 0.45], [0.45, 0.45]].forEach(function (d) { disc(c, x + d[0] * R, y + d[1] * R, R * 0.12, "#0F2A5C"); });
    },
    "تلفاز": function (c, x, y, R) {
      rect(c, x, y - 0.1 * R, R, 1.1, 0.75, "#334155", R * 0.1); rect(c, x - 0.05 * R, y - 0.1 * R, R, 0.88, 0.58, "#7DD3FC", R * 0.06);
      rect(c, x, y + 0.8 * R, R, 0.4, 0.07, "#334155");
    },
    "خلية نحل": function (c, x, y, R) { poly(c, hexPts(1), x, y, R, "#FBBF24"); poly(c, hexPts(0.55), x, y, R, "#F59E0B"); },
    "كتاب": function (c, x, y, R) {
      rect(c, x, y, R, 0.8, 1, "#2563EB", R * 0.08); rect(c, x + 0.06 * R, y, R, 0.68, 0.88, "#fff"); rect(c, x - 0.74 * R, y, R, 0.06, 1, "#1E3A8A");
      c.fillStyle = "#94A3B8"; [-0.4, -0.1, 0.2].forEach(function (d) { c.fillRect(x - 0.4 * R, y + d * R, R * 0.9, R * 0.08); });
    },
    "كرة": function (c, x, y, R) {
      disc(c, x, y, R * 0.95, "#fff"); c.lineWidth = R * 0.06; c.strokeStyle = "#0F2A5C"; c.stroke();
      poly(c, [[0, -0.3], [0.29, -0.1], [0.18, 0.24], [-0.18, 0.24], [-0.29, -0.1]], x, y, R, "#0F2A5C");
      [[0, -0.62], [0.62, -0.2], [0.38, 0.55], [-0.38, 0.55], [-0.62, -0.2]].forEach(function (d) { disc(c, x + d[0] * R, y + d[1] * R, R * 0.13, "#0F2A5C"); });
    }
  };
  function iconKey(label) { return String(label || "").split(":")[0].trim(); }

  /* ---------- canvas label component ---------- */
  var labels = [];
  AFRAME.registerComponent("canvas-tex", {
    schema: { w: { default: 512 }, h: { default: 512 } },
    init: function () {
      var d = this.data, c = this.canvas = document.createElement("canvas");
      c.width = d.w; c.height = d.h; this.ctx = c.getContext("2d");
      this.tex = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) this.tex.colorSpace = THREE.SRGBColorSpace;
      this.tex.anisotropy = 4;
      this.spec = null;
      var self = this;
      function hook() {
        var m = self.el.getObject3D("mesh");
        if (!m) return;
        m.material.map = self.tex; m.material.transparent = true; m.material.needsUpdate = true;
        if (self.spec) self.draw(self.spec);
      }
      if (this.el.getObject3D("mesh")) hook(); else this.el.addEventListener("object3dset", hook, { once: true });
      labels.push(this);
    },
    draw: function (s) {
      this.spec = s;
      var ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
      ctx.clearRect(0, 0, W, H);
      if (s.bg !== null) {
        rr(ctx, 6, 6, W - 12, H - 12, s.r === undefined ? 40 : s.r);
        ctx.fillStyle = s.bg || "#fff"; ctx.fill();
        ctx.lineWidth = s.bw || 10; ctx.strokeStyle = s.border || BLUE; ctx.stroke();
      }
      ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var y = H / 2;
      var ik = s.icon && ICONS[iconKey(s.icon)];
      if (ik) {
        ik(ctx, W / 2, H * (s.text ? 0.37 : 0.5), H * (s.text ? 0.22 : 0.34)); y = H * 0.8;
      } else if (s.emoji) {
        ctx.font = Math.round(H * (s.text ? 0.46 : 0.7)) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
        ctx.fillStyle = "#000";
        ctx.fillText(s.emoji, W / 2, s.text ? H * 0.36 : H / 2);
        y = H * 0.76;
      }
      if (s.text) {
        var fs = s.size || Math.round(H * ((s.emoji || ik) ? 0.15 : 0.2));
        ctx.font = "700 " + fs + "px " + FONT; ctx.fillStyle = s.color || INK;
        var lines = wrap(ctx, s.text, W - 60);
        var lh = fs * 1.35, y0 = ((s.emoji || ik) ? y : H / 2) - (lines.length - 1) * lh / 2;
        lines.forEach(function (ln, i) { ctx.fillText(ln, W / 2, y0 + i * lh); });
      }
      this.tex.needsUpdate = true;
    }
  });
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrap(ctx, text, max) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) {
      var t = cur ? cur + " " + w : w;
      if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t;
    });
    if (cur) lines.push(cur);
    return lines;
  }
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load("700 40px Tajawal"), document.fonts.load("700 40px 'IBM Plex Sans Arabic'")]).catch(function () {}).then(function () {
      labels.forEach(function (l) { if (l.spec) l.draw(l.spec); });
    });
  }

  /* ---------- tiny scene helpers ---------- */
  function ent(tag, attrs, parent) {
    var e = document.createElement(tag || "a-entity");
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function card(w, h, spec, attrs, parent) {
    var a = { width: w, height: h, material: "shader: flat; transparent: true; side: double; alphaTest: 0.02" };
    Object.keys(attrs || {}).forEach(function (k) { a[k] = attrs[k]; });
    var e = ent("a-plane", a, parent);
    e.setAttribute("canvas-tex", "w: " + Math.round(w * 600) + "; h: " + Math.round(h * 600));
    function go() { var c = e.components["canvas-tex"]; if (c && c.canvas) c.draw(spec); else setTimeout(go, 30); }
    if (e.hasLoaded) go(); else e.addEventListener("loaded", go, { once: true });
    e.redraw = function (s2) { spec = s2; go(); };
    return e;
  }
  function anim(e, name, props) {
    if (FAST) props.dur = 1;
    var o = ["property: " + props.property, "to: " + props.to, "dur: " + (props.dur === undefined ? 400 : props.dur), "easing: " + (props.easing || "easeOutQuad")];
    if (props.from) o.push("from: " + props.from);
    if (props.loop) o.push("loop: " + props.loop);
    if (props.dir) o.push("dir: " + props.dir);
    e.setAttribute("animation__" + name, o.join("; "));
  }
  function pos(r, deg, y) { var t = deg * Math.PI / 180; return { x: +(r * Math.sin(t)).toFixed(3), y: y, z: +(-r * Math.cos(t)).toFixed(3) }; }
  function v(p) { return p.x + " " + p.y + " " + p.z; }
  function say(msg, cls) {
    sayEl.redraw({ text: msg || " ", bg: cls === "bad" ? "#FDECEC" : cls === "good" ? "#E8F7EE" : "#fff", border: cls === "bad" ? "#B42318" : cls === "good" ? "#15803D" : BLUE, size: 110 });
    $("sr-say").textContent = msg || "";
  }

  /* ---------- the workshop ---------- */
  var world = $("world"), play = ent("a-entity", { id: "play" }), modal = ent("a-entity", { id: "modal" });
  var sayEl, hudEl, banna, bannaBody, armL, armR, head, eyes, bubble, door, tower = [];
  var bubbleTimer = null;
  function bannaSay(msg, ms) {
    if (!bubble) return;
    bubble.redraw({ text: msg, bg: "#fff", border: GOLD, size: 100 });
    bubble.setAttribute("visible", true);
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(function () { bubble.setAttribute("visible", false); }, ms || 1800);
  }
  function bannaJump() { anim(banna, "jump", { property: "position", from: "-1.0 0 -1.6", to: "-1.0 0.3 -1.6", dur: 240, loop: "1", dir: "alternate", easing: "easeOutQuad" }); setTimeout(function () { banna.setAttribute("position", "-1.0 0 -1.6"); }, 560); }
  function bannaShake() { anim(head, "shake", { property: "rotation", from: "0 -25 0", to: "0 25 0", dur: 110, loop: "5", dir: "alternate", easing: "linear" }); setTimeout(function () { head.setAttribute("rotation", "0 0 0"); }, 700); }
  function bannaWave() { anim(armR, "wave", { property: "rotation", from: "0 0 150", to: "0 0 175", dur: 220, loop: "6", dir: "alternate", easing: "easeInOutSine" }); setTimeout(function () { armR.setAttribute("rotation", "0 0 0"); }, 1500); }
  function buildWorld() {
    ent("a-entity", { light: "type: ambient; color: #ffffff; intensity: 0.9" }, world);
    ent("a-entity", { light: "type: directional; color: #fff6dc; intensity: 0.8", position: "-2 6 3" }, world);
    ent("a-circle", { radius: 14, rotation: "-90 0 0", color: "#E9D9B2" }, world);
    
    ent("a-cylinder", { radius: 12, height: 9, "open-ended": true, side: "back", color: "#F5E8C8", position: "0 4.5 0", material: "side: double; color: #F5E8C8" }, world);
    // wall shapes: the lesson's shapes as big decoration
    var deco = [
      ["a-cone", { "radius-bottom": 1, "radius-top": 0.001, height: 1.6, segments: 3 }, "#2563EB", 0],
      ["a-box", { width: 1.5, height: 1.5, depth: 0.1 }, "#B45309", 40],
      ["a-cylinder", { radius: 0.95, height: 0.1, segments: 6 }, "#6D28D9", 80],
      ["a-box", { width: 2, height: 1.2, depth: 0.1 }, "#15803D", 120],
      ["a-cone", { "radius-bottom": 1, "radius-top": 0.001, height: 1.6, segments: 3 }, "#FFB020", 160],
      ["a-cylinder", { radius: 0.95, height: 0.1, segments: 6 }, "#2563EB", 200],
      ["a-box", { width: 1.5, height: 1.5, depth: 0.1 }, "#6D28D9", 240],
      ["a-box", { width: 2, height: 1.2, depth: 0.1 }, "#B45309", 280],
      ["a-cylinder", { radius: 0.95, height: 0.1, segments: 6 }, "#15803D", 320]
    ];
    deco.forEach(function (d) {
      var p = pos(11.4, d[3] + 20, 4.2), e = ent(d[0], d[1], world);
      e.setAttribute("color", d[2]); e.setAttribute("position", v(p)); e.setAttribute("rotation", "0 " + (-(d[3] + 20)) + " 0");
      if (d[0] === "a-cylinder") e.setAttribute("rotation", "90 " + (-(d[3] + 20)) + " 0");
    });
    // work table
    ent("a-box", { width: 8, height: 0.5, depth: 1.6, color: "#C28B4A", position: "0 0.25 -3.0" }, world);
    ent("a-box", { width: 8.2, height: 0.06, depth: 1.8, color: "#8A5A24", position: "0 0.53 -3.0" }, world);
    // پ title banner
    card(5, 0.9, { text: "ورشة بَنّاء", bg: BLUE, border: "#fff", color: "#fff", size: 120 }, { position: "0 5.6 -9" }, world);
    // banna the builder: built from simple parts so he can wave, blink, jump and look at you
    banna = ent("a-entity", { position: "-1.0 0 -1.6", rotation: "0 25 0", scale: "0.6 0.6 0.6", class: "clickable" }, world);
    var hit = ent("a-box", { width: 1.0, height: 2.2, depth: 0.8, position: "0 1.1 0", material: "visible: false" }, banna);
    hit.classList.add("clickable");
    var body = ent("a-entity", { position: "0 0 0" }, banna); bannaBody = body;
    ent("a-cylinder", { radius: 0.11, height: 0.55, color: "#1E3A8A", position: "-0.14 0.33 0" }, body);
    ent("a-cylinder", { radius: 0.11, height: 0.55, color: "#1E3A8A", position: "0.14 0.33 0" }, body);
    ent("a-box", { width: 0.2, height: 0.1, depth: 0.3, color: "#4B2E14", position: "-0.14 0.05 0.05" }, body);
    ent("a-box", { width: 0.2, height: 0.1, depth: 0.3, color: "#4B2E14", position: "0.14 0.05 0.05" }, body);
    ent("a-cylinder", { radius: 0.27, height: 0.66, color: "#F97316", position: "0 0.95 0" }, body);       // vest
    ent("a-cylinder", { radius: 0.275, height: 0.07, color: "#FDE68A", position: "0 0.86 0", material: "shader: flat; color: #FDE68A" }, body); // reflective stripe
    ent("a-cylinder", { radius: 0.275, height: 0.07, color: "#FDE68A", position: "0 1.08 0", material: "shader: flat; color: #FDE68A" }, body);
    ent("a-box", { width: 0.58, height: 0.07, depth: 0.36, color: "#4B2E14", position: "0 0.66 0" }, body); // tool belt
    ent("a-box", { width: 0.12, height: 0.14, depth: 0.08, color: "#9CA3AF", position: "0.2 0.58 0.2" }, body);
    armL = ent("a-entity", { position: "-0.33 1.22 0" }, body); armR = ent("a-entity", { position: "0.33 1.22 0" }, body);
    [armL, armR].forEach(function (a, i) {
      ent("a-cylinder", { radius: 0.07, height: 0.5, color: "#F97316", position: "0 -0.22 0" }, a);
      ent("a-sphere", { radius: 0.085, color: "#FFD9B0", position: "0 -0.5 0" }, a);
    });
    // hammer in the right hand
    ent("a-cylinder", { radius: 0.025, height: 0.4, color: "#8A5A24", position: "0.02 -0.62 0.06", rotation: "90 0 0" }, armR);
    ent("a-box", { width: 0.2, height: 0.1, depth: 0.1, color: "#6B7280", position: "0.02 -0.62 0.26" }, armR);
    head = ent("a-entity", { position: "0 1.55 0" }, body);
    ent("a-sphere", { radius: 0.3, color: "#FFD9B0" }, head);
    ent("a-sphere", { radius: 0.05, color: "#FFD9B0", position: "-0.3 0 0" }, head); ent("a-sphere", { radius: 0.05, color: "#FFD9B0", position: "0.3 0 0" }, head);
    ent("a-sphere", { radius: 0.325, color: "#FFB020", "theta-length": 95, position: "0 0.04 0" }, head);      // hard hat
    ent("a-cylinder", { radius: 0.38, height: 0.04, color: "#E89A00", position: "0 0.06 0.02" }, head);        // brim
    ent("a-box", { width: 0.07, height: 0.3, depth: 0.5, color: "#FFC93C", position: "0 0.2 0" }, head);       // ridge
    ent("a-sphere", { radius: 0.045, color: "#fff", position: "-0.11 -0.02 0.26", scale: "1 1.15 0.6" }, head);
    ent("a-sphere", { radius: 0.045, color: "#fff", position: "0.11 -0.02 0.26", scale: "1 1.15 0.6" }, head);
    eyes = [ent("a-sphere", { radius: 0.024, color: "#111", position: "-0.11 -0.02 0.285" }, head), ent("a-sphere", { radius: 0.024, color: "#111", position: "0.11 -0.02 0.285" }, head)];
    ent("a-torus", { radius: 0.09, "radius-tubular": 0.011, arc: 180, color: "#7C2D12", position: "0 -0.09 0.27", rotation: "0 0 180" }, head);   // smile
    ent("a-sphere", { radius: 0.04, color: "#FCA5A5", position: "-0.19 -0.08 0.22", scale: "1 0.6 0.4" }, head); ent("a-sphere", { radius: 0.04, color: "#FCA5A5", position: "0.19 -0.08 0.22", scale: "1 0.6 0.4" }, head);
    bubble = card(1.5, 0.5, { text: "هيا نبني!", bg: "#fff", border: GOLD, size: 105 }, { position: "0.5 2.35 0", "look-at": "#cam" }, banna);
    function idle() {
      anim(armL, "wv", { property: "rotation", from: "0 0 8", to: "0 0 -8", dur: 1200, loop: "true", dir: "alternate", easing: "easeInOutSine" });
      anim(body, "bob", { property: "position", from: "0 0 0", to: "0 0.04 0", dur: 900, loop: "true", dir: "alternate", easing: "easeInOutSine" });
    }
    idle();
    setInterval(function () { eyes.forEach(function (e) { e.object3D.scale.y = 0.1; }); setTimeout(function () { eyes.forEach(function (e) { e.object3D.scale.y = 1; }); }, 140); }, 3200);
    head.setAttribute("look-at", "#cam");
    var tips = 0;
    banna.addEventListener("click", function () {
      var L = LV[state.lv]; if (!L || state.busy) return;
      var t = L.type === "order" ? ["ابدأ بالشكل الأقل أضلاعاً.", "عُدّ الأضلاع ثم رتّب."] : ["عُدّ أضلاع الشكل قبل أن تختار.", "المثلث ٣ أضلاع، والمربع ٤.", "انظر إلى زوايا الشكل."];
      var m = t[tips++ % t.length]; say("بَنّاء: " + m); bannaSay("أنا هنا!", 1400); bannaWave(); U.sfx.drop();
    });
    // workshop door: slides up when the last level is done
    door = ent("a-box", { width: 3, height: 3.4, depth: 0.15, color: "#8A5A24", position: "0 1.7 -8.8" }, world);
    ent("a-box", { width: 2.5, height: 1.3, depth: 0.05, color: "#A9712F", position: "0 0.9 0.08" }, door);
    ent("a-box", { width: 2.5, height: 1.3, depth: 0.05, color: "#A9712F", position: "0 -0.8 0.08" }, door);
    ent("a-sphere", { radius: 0.11, color: "#FFB020", position: "1.1 0 0.12" }, door);
    ent("a-box", { width: 3.4, height: 3.8, depth: 0.1, color: "#3B2A14", position: "0 1.9 -8.95" }, world);
    ent("a-plane", { width: 2.8, height: 3.2, position: "0 1.6 -8.9", material: "shader: flat; color: #FFF3C4" }, world);
    // HUD panels (in front, above the table)
    hudEl = card(5.9, 1.4, { text: " ", bg: "#fff" }, { position: "0 4.5 -5.2" }, world);
    sayEl = card(5.9, 0.8, { text: " ", bg: "#fff", size: 110 }, { position: "0 3.45 -5.2" }, world);
    // progress tower
    for (var k = 0; k < total; k++) {
      var b = ent("a-box", { width: 0.9, height: 0.5, depth: 0.9, color: "#cfd6e4", position: "3.6 " + (0.25 + 0.5 * k) + " -1.6", rotation: "0 -35 0" }, world);
      tower.push(b);
    }
    world.appendChild(play); world.appendChild(modal);
  }

  function hud() {
    var sum = state.stars.reduce(function (a, b) { return a + b; }, 0);
    var L = LV[Math.min(state.lv, total - 1)];
    hudEl.redraw({ text: "المرحلة " + U.ar(state.lv + 1) + " من " + U.ar(total) + " · ⭐ " + U.ar(sum) + " — " + (KIND[L.type] || "") + ": " + L.prompt, bg: "#fff", size: 120 });
  }

  /* ---------- cards, zones ---------- */
  var cards = [], zones = [];
  function clearPlay() { while (play.firstChild) play.removeChild(play.firstChild); cards = []; zones = []; state.sel = null; }
  function zone(name, deg, r, w, color, labelText, cols) {
    var p = pos(r, deg, 0.55 + 0.15);
    var g = ent("a-entity", { position: v(p), rotation: "0 " + (-deg) + " 0" }, play);
    ent("a-box", { width: w, height: 0.3, depth: 0.9, color: color, position: "0 0 0" }, g);
    var ring = ent("a-plane", { width: w + 0.1, height: 1.0, rotation: "-90 0 0", position: "0 0.16 0", material: "color: #fff; opacity: 0.35; transparent: true; shader: flat" }, g);
    var lab = labelText ? card(Math.min(w, 1.4), 0.42, { text: labelText, bg: "#fff", border: color, size: 90, bw: 12 }, { position: "0 0.42 0.45", rotation: "-35 0 0" }, g) : null;
    var z = { g: g, box: g.firstChild, hit: ring, lab: lab, deg: deg, r: r, w: w, count: 0, cols: cols || 3, name: name };
    [z.box, ring, lab].forEach(function (e) { if (e) { e.classList.add("clickable"); e.__zone = z; } });
    zones.push(z); return z;
  }
  function slotPos(z, i, sc) {
    var col = i % z.cols, row = Math.floor(i / z.cols), step = 0.46 * sc / 0.5;
    var x = (col - (Math.min(z.cols, z.total || z.cols) - 1) / 2) * step;
    return { x: x, y: 0.15 + 0.3 * sc + row * 0.5 * sc, z: -row * 0.0 };
  }
  function makeCard(item, i, p, deg) {
    var e = ent("a-plane", { width: 0.85, height: 0.85, position: v(p), rotation: "0 " + (-deg) + " 0", class: "clickable",
      material: "shader: flat; transparent: true; side: double; alphaTest: 0.02" }, play);
    e.setAttribute("canvas-tex", "w: 512; h: 512");
    var spec = { emoji: item.emoji, icon: item.label, text: item.label, bg: "#fff", border: BLUE };
    function go() { var c = e.components["canvas-tex"]; if (c && c.canvas) c.draw(spec); else setTimeout(go, 30); }
    if (e.hasLoaded) go(); else e.addEventListener("loaded", go, { once: true });
    e.__item = item; e.__i = i; e.__spec = spec; e.__go = go; e.__home = p; e.__deg = deg;
    e.addEventListener("mouseenter", function () { if (!e.__placed) { e.object3D.scale.set(1.1, 1.1, 1.1); U.sfx.drop(); } });
    e.addEventListener("mouseleave", function () { if (!e.__placed && state.sel !== e) e.object3D.scale.set(1, 1, 1); });
    e.addEventListener("click", function () { if (!e.__placed && !state.busy) onCard(e); });
    cards.push(e);
    return e;
  }
  function border(e, color) { e.__spec.border = color; e.__go(); }
  function flash(e, color) { border(e, color); setTimeout(function () { border(e, state.sel === e ? GOLD : BLUE); }, 520); }
  function select(e) {
    if (state.sel) { border(state.sel, BLUE); state.sel.object3D.scale.set(1, 1, 1); }
    state.sel = e && e !== state.sel ? e : null;
    if (state.sel) { border(state.sel, GOLD); state.sel.object3D.scale.set(1.15, 1.15, 1.15); }
    zones.forEach(function (z) { z.hit.setAttribute("material", "opacity", state.sel ? 0.75 : 0.35); });
  }
  function nope(e, msg) {
    state.miss += 1; U.sfx.wrong(); say(msg, "bad"); flash(e, "#B42318"); bannaShake(); bannaSay(["جرّب مرة أخرى", "قريب! عُدّ الأضلاع", "لا بأس!"][state.miss % 3], 1500); if (state.miss >= 2) hint();
    var h = e.__home;
    anim(e, "no", { property: "position", from: (h.x + 0.08) + " " + h.y + " " + h.z, to: v(h), dur: 90, loop: "4", dir: "alternate", easing: "linear" });
    setTimeout(function () { e.setAttribute("position", v(h)); }, 520);
  }
  function hint() {
    var L = cur.L, t = null;
    if (L.type === "choose") t = cards.filter(function (c) { return !c.__placed && c.__item.ok; })[0];
    else if (L.type === "order") t = cards.filter(function (c) { return !c.__placed && c.__i === state.done; })[0];
    else t = state.sel || cards.filter(function (c) { return !c.__placed; })[0];
    if (!t) return;
    anim(t, "hint", { property: "scale", from: "1 1 1", to: "1.25 1.25 1.25", dur: 420, loop: "4", dir: "alternate", easing: "easeInOutSine" });
    setTimeout(function () { if (!t.__placed && state.sel !== t) t.object3D.scale.set(1, 1, 1); }, 1900);
    bannaSay("انظر هنا 👀", 1800);
  }
  function placed(e, z) {
    select(null); e.__placed = true; e.classList.remove("clickable"); U.sfx.right();
    var idx = z.count++, sc = z.small || 0.5, sp = slotPos(z, idx, sc), g = z.g.object3D.position;
    e.object3D.scale.set(sc / 0.85 * 0.85, sc / 0.85 * 0.85, sc / 0.85 * 0.85);
    var t = z.g.object3D.localToWorld(new THREE.Vector3(sp.x, sp.y + 0.15, 0.1));
    anim(e, "fly", { property: "position", to: t.x.toFixed(3) + " " + t.y.toFixed(3) + " " + t.z.toFixed(3), dur: 550, easing: "easeInOutQuad" });
    anim(e, "turn", { property: "rotation", to: "0 " + (-z.deg) + " 0", dur: 300 });
    burst(t.x.toFixed(2) + " " + (t.y + 0.1).toFixed(2) + " " + t.z.toFixed(2), 10);
    bannaJump(); bannaSay(["أحسنت!", "ممتاز!", "شاطر!", "رائع!"][state.done % 4], 1300);
    state.done += 1;
    if (state.done >= state.need) { state.busy = true; setTimeout(levelDone, 900); }
  }

  /* ---------- levels ---------- */
  var cur = {};
  function begin(k) {
    state.lv = k; state.miss = 0; state.done = 0; state.busy = false;
    clearPlay(); play.setAttribute("visible", true); while (modal.firstChild) modal.removeChild(modal.firstChild);
    var L = LV[k], items = L.items.map(function (it, i) { return { it: it, i: i }; }), m = items.length;
    var span = Math.min(110, 20 * m), step = m > 1 ? span / (m - 1) : 0;
    cur = { L: L };
    if (L.type === "choose") {
      var tz = zone("target", 0, 3.1, 2.6, "#2563EB", "الصندوق: اختر هنا", 5); tz.small = 0.5; cur.zone = tz;
      state.need = L.items.filter(function (x) { return x.ok; }).length; tz.total = state.need;
    } else if (L.type === "sort") {
      cur.bins = L.bins.map(function (name, bi) {
        var z = zone(name, (bi - (L.bins.length - 1) / 2) * 24, 3.2, 1.5, ["#B45309", "#6D28D9", "#15803D", "#2563EB"][bi % 4], name, 3);
        z.small = 0.4; z.bi = bi; z.total = 3; return z;
      });
      state.need = m;
    } else {
      cur.slots = L.items.map(function (_, si) {
        var z = zone("slot" + si, (si - (m - 1) / 2) * 20, 3.2, 1.0, "#6D28D9", U.ar(si + 1), 1);
        z.small = 0.7; z.si = si; z.total = 1; return z;
      });
      state.need = m;
    }
    var order = U.shuffle(items);
    if (L.type === "order" && m > 1 && order.every(function (o, j) { return o.i === j; })) order.reverse();
    order.forEach(function (o, j) {
      var deg = (j - (m - 1) / 2) * step;
      makeCard(o.it, o.i, pos(4.3, deg, 2.15), deg);
    });
    say(L.type === "sort" ? "انقر البطاقة ثم الصندوق المناسب." : L.type === "order" ? "انقر البطاقات بالترتيب الصحيح." : "انقر البطاقات المناسبة.");
    hud();
    zones.forEach(function (z) {
      [z.box, z.hit, z.lab].forEach(function (e) { if (e) e.addEventListener("click", function () { onZone(z); }); });
    });
  }
  function onCard(e) {
    var L = cur.L, it = e.__item;
    if (L.type === "choose") {
      if (it.ok) { placed(e, cur.zone); say("نعم! «" + it.label + "» صحيح.", "good"); }
      else nope(e, "«" + it.label + "» ليس منها. جرّب غيره.");
    } else if (L.type === "sort") {
      select(e); if (state.sel) say("الآن انقر الصندوق المناسب.");
    } else {
      if (e.__i === state.done) { placed(e, cur.slots[state.done]); say(state.done + 1 < state.need ? "صحيح! ماذا يأتي بعده؟" : "رتّبتها كلها!", "good"); }
      else nope(e, state.done === 0 ? "ليس هذا أولاً. ما الذي يأتي في البداية؟" : "ليس بعدُ. ما الذي يأتي الآن؟");
    }
  }
  function onZone(z) {
    if (state.busy) return;
    var L = cur.L;
    if (L.type !== "sort") return;
    if (!state.sel) { say("اختر بطاقة أولاً، ثم انقر الصندوق."); return; }
    var e = state.sel, it = e.__item;
    if (z.bi === it.bin) { placed(e, z); say("أحسنت! «" + it.label + "» في «" + L.bins[it.bin] + "».", "good"); }
    else { select(null); nope(e, "«" + it.label + "» ليس في «" + L.bins[z.bi] + "». جرّب الصندوق الآخر."); }
  }

  function burst(c, cnt) {
    if (FAST) return;
    var N = cnt || 24, base = c.split(" ").map(Number);
    for (var k = 0; k < N; k++) {
      var s = ent("a-sphere", { radius: 0.05, color: ["#FFB020", "#2563EB", "#15803D", "#6D28D9"][k % 4], position: c, material: "shader: flat; color: " + ["#FFB020", "#2563EB", "#15803D", "#6D28D9"][k % 4] }, world);
      var a = k / N * Math.PI * 2, d = (cnt ? 0.4 : 1) + (k % 3) * (cnt ? 0.15 : 0.4);
      anim(s, "go", { property: "position", to: (base[0] + Math.sin(a) * d) + " " + (base[1] + Math.cos(a) * d * 0.6 + 0.4) + " " + (base[2] + Math.cos(a) * 0.3), dur: 900 });
      (function (el) { setTimeout(function () { el.remove(); }, 1000); })(s);
    }
  }
  function panel(title, body, extra, buttons) {
    var g = ent("a-entity", { position: "0 2.0 -2.7", scale: "0.85 0.85 0.85" }, modal);
    card(2.7, 2.5, { bg: "#fff", border: GOLD, bw: 14 }, { position: "0 -0.05 0" }, g);
    card(2.4, 0.5, { text: extra, bg: null, size: 120 }, { position: "0 0.85 0.01" }, g);
    card(2.4, 0.45, { text: title, bg: null, size: 70, color: BLUE }, { position: "0 0.42 0.01" }, g);
    card(2.4, 0.6, { text: body, bg: null, size: 62 }, { position: "0 0.0 0.01" }, g);
    buttons.forEach(function (b, i) {
      var y = -0.5 - i * 0.5;
      var e = card(2.0, 0.42, { text: b[0], bg: i ? "#fff" : BLUE, border: BLUE, color: i ? BLUE : "#fff", size: 60, r: 80 }, { position: "0 " + y + " 0.02", class: "clickable" }, g);
      e.addEventListener("click", b[1]);
      e.addEventListener("mouseenter", function () { e.object3D.scale.set(1.06, 1.06, 1.06); });
      e.addEventListener("mouseleave", function () { e.object3D.scale.set(1, 1, 1); });
    });
    return g;
  }
  function levelDone() {
    var L = LV[state.lv], st = state.miss === 0 ? 3 : state.miss <= 2 ? 2 : 1;
    state.stars[state.lv] = st;
    cards.forEach(function (c) { c.classList.remove("clickable"); if (!c.__placed) c.setAttribute("visible", false); });
    zones.forEach(function (z) { [z.box, z.hit, z.lab].forEach(function (e) { if (e) e.classList.remove("clickable"); }); });
    var tb = tower[state.lv]; if (tb) { tb.setAttribute("color", ["#2563EB", "#B45309", "#6D28D9", "#15803D"][state.lv % 4]); anim(tb, "pop", { property: "scale", from: "1 0.2 1", to: "1 1 1", dur: 500, easing: "easeOutBack" }); }
    play.setAttribute("visible", false);
    hud(); U.sfx.win(); burst("0 1.5 -2.2"); bannaWave(); bannaJump(); bannaSay(st === 3 ? "٣ نجوم! 🌟" : "أحسنت!", 2000);
    say(L.win || "أحسنت!", "good");
    var last = state.lv === total - 1;
    if (last) return finish();
    var stars = ""; for (var k = 0; k < 3; k++) stars += k < st ? "⭐" : "☆";
    panel("أنهيتَ المرحلة " + U.ar(state.lv + 1), L.win || "أحسنت!", stars, [["المرحلة التالية ←", function () { begin(state.lv + 1); }]]);
  }
  function finish() {
    var sum = state.stars.reduce(function (a, b) { return a + b; }, 0);
    state.lv = total - 1; hud(); anim(door, "open", { property: "position", to: "0 5.2 -8.8", dur: 1800, easing: "easeInOutQuad" }); bannaSay("فتحنا باب الورشة!", 3000);
    $("sr-say").textContent = "أكملت الورشة! " + sum + " نجمة من " + total * 3;
    panel("أكملت «ورشة بَنّاء»!", (LV[total - 1].win || "") + "  ⭐ " + U.ar(sum) + " من " + U.ar(total * 3), "🏗️", [
      ["ارجع إلى الكتاب", function () { U.backToBook(P.page); }],
      ["العب مرة أخرى", function () { state.stars = []; tower.forEach(function (b) { b.setAttribute("color", "#cfd6e4"); }); begin(0); }]
    ]);
    U.confetti(2400);
  }

  /* ---------- start ---------- */
  function start() {
    buildWorld();
    var sc = $("scene");
    sc.addEventListener("enter-vr", function () {
      $("gaze").setAttribute("visible", true); $("gaze").setAttribute("raycaster", "enabled", true);
      $("mute").style.display = "none";
    });
    sc.addEventListener("exit-vr", function () {
      $("gaze").setAttribute("visible", false); $("gaze").setAttribute("raycaster", "enabled", false);
      $("mute").style.display = "";
    });
    begin(0);
  }
  $("go").addEventListener("click", function () { $("intro").hidden = true; U.sfx.drop(); });
  var sceneEl = $("scene");
  if (sceneEl.hasLoaded) start(); else sceneEl.addEventListener("loaded", start);
})();
