"use strict";
const $ = (id) => document.getElementById(id);
const field = $("field"),
  ctx = field.getContext("2d"),
  ground = new Image();
ground.src = "ground.png";
ctx.imageSmoothingEnabled = false;
function makeLogo() {
  const dest = $("logo"),
    w = 280,
    h = 78;
  dest.width = w;
  dest.height = h;
  const g = dest.getContext("2d"),
    mask = tile(w, h),
    p = mask.getContext("2d", { willReadFrequently: true });
  p.font = '900 48px "Microsoft YaHei",sans-serif';
  p.textAlign = "center";
  p.textBaseline = "middle";
  [..."蘑菇大暴走"].forEach((a, i) => {
    p.save();
    p.translate(36 + i * 52, [36, 32, 34, 31, 35][i]);
    p.rotate([-0.08, -0.045, -0.025, 0.045, 0.08][i]);
    p.scale(1, 1.09);
    p.fillText(a, 0, 0);
    p.restore();
  });
  const data = p.getImageData(0, 0, w, h).data;
  const filled = (x, y) => data[(y * w + x) * 4 + 3] >= 112;
  function paint(dx, dy, r, color) {
    g.fillStyle = color;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (filled(x, y)) g.fillRect(x + dx - r, y + dy - r, 2 * r + 1, 2 * r + 1);
  }
  paint(0, 6, 4, "#0a1818");
  paint(0, 3, 4, "#0a1818");
  paint(0, 0, 4, "#0a1818");
  paint(0, 5, 2, "#672312");
  paint(0, 3, 2, "#a93b13");
  paint(0, 0, 2, "#441e15");
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (filled(x, y)) {
        g.fillStyle = !filled(x, y - 1)
          ? "#fffedf"
          : !filled(x, y + 1)
            ? "#f39b2c"
            : y < 28
              ? "#fff9d8"
              : y < 37
                ? "#ffec96"
                : y < 47
                  ? "#ffda55"
                  : "#ffc036";
        g.fillRect(x, y, 1, 1);
      }
  function block(x, y, a, b, c) {
    g.fillStyle = c;
    g.fillRect(x, y, a, b);
  }
  for (const [x, y] of [
    [5, 24],
    [60, 5],
    [214, 6],
    [274, 49],
    [108, 64],
  ]) {
    block(x - 1, y - 4, 2, 9, "#ffe556");
    block(x - 4, y, 8, 1, "#ffe556");
    block(x - 2, y - 1, 4, 3, "#fffbc2");
  }
}
const dust = Array.from({ length: 74 }, () => [
  Math.random() * 640,
  Math.random() * 360,
  Math.random() * 6.28,
]);
function homeFrame(t) {
  const g = $("lights").getContext("2d");
  g.clearRect(0, 0, 640, 360);
  for (const [x, y, a] of dust) {
    g.globalAlpha = 0.45 + 0.4 * Math.sin(a + t * 1.7);
    g.fillStyle = "#fff782";
    let sx = Math.floor(x + Math.sin(t * 0.5 + a) * 9),
      sy = Math.floor((y + 360 - ((t * (3 + a)) % 360)) % 360);
    g.fillRect(sx, sy, 2, 2);
    if (a > 5.6) {
      g.fillRect(sx - 2, sy, 6, 1);
      g.fillRect(sx, sy - 2, 1, 6);
    }
  }
}
function imageAt(id, x, y, size, frame = 0, flashOn = false) {
  ctx.drawImage(
    flashOn ? flash(id, frame) : sprite(id, frame),
    Math.round(x - size / 2),
    Math.round(y - size / 2),
    Math.round(size),
    Math.round(size),
  );
}
function circle(p, r, color, width = 0) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, TAU);
  if (width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}
function line(a, x, y, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(x, y);
  ctx.stroke();
}
function shadow(p, r) {
  ctx.fillStyle = "#06161673";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + r * 0.77, r, 0.36 * r, 0, 0, TAU);
  ctx.fill();
}
function drawHeroAura(r) {
  const h = heroes[r.hero],
    g = ctx,
    radius = r.hero === 2 ? 66 : heroRadius(r);
  const n = r.hero === 4 ? 8 : 6,
    spin = r.t * (r.hero === 1 ? 2.6 : 0.7);
  circle(r, radius, h.color + "12");
  circle(r, radius, h.color + "99", 2);
  g.save();
  g.translate(r.x, r.y);
  g.rotate(spin);
  for (let i = 0; i < n; i++) {
    g.rotate(TAU / n);
    g.beginPath();
    g.arc(0, 0, radius - 7, 0.1, TAU / n - 0.1);
    g.strokeStyle = h.color + "aa";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = h.color;
    g.fillRect(radius - 11, -4, 8, 8);
    if (r.hero === 4) g.fillRect(radius - 19, -14, 3, 28);
    else if (r.hero === 2) g.fillRect(radius - 8, -10, 2, 20);
    else if (r.hero !== 3) imageAt(h.art, radius - 20, 27, 22);
  }
  g.restore();
}
function render(run) {
  const g = ctx,
    cam = run.camera,
    t = run.t,
    s = display.clear ? 0 : run.shake;
  g.save();
  g.translate(
    -cam.x + Math.round((Math.random() - 0.5) * s),
    -cam.y + Math.round((Math.random() - 0.5) * s),
  );
  g.fillStyle = "#19432c";
  g.fillRect(0, 0, W, H);
  drawGround(run);
  const visible = (p) =>
    p.x > cam.x - 90 && p.x < cam.x + 1370 && p.y > cam.y - 90 && p.y < cam.y + 810;
  if (run.mode === "nightmare" || run.round >= 2) {
    g.fillStyle = "#50052d38";
    g.fillRect(cam.x, cam.y, 1280, 720);
  }
  if (run.net) drawColony(run, cam);
  drawSites(run, visible);
  if (run.curse) {
    const p = run.curse;
    circle(p, p.r, "#ed113441");
    circle(p, p.r, "#ff5164", 4);
    circle(p, p.r * clamp((p.at - run.tick) / 90, 0, 1), "#ffbac4", 3);
    imageAt("skull", p.x, p.y, 34);
  }
  if (run.shrine) {
    const p = run.shrine;
    circle(p, p.r, "#ffcf3733");
    circle(p, p.r, "#ffd25f", 3);
    circle(p, p.r - 8, "#fff7b7aa", 1);
    for (let n = 0; n < 12; n++) {
      const a = t * 0.75 + (n * TAU) / 12;
      g.fillStyle = n * 15 < p.progress ? "#fffbd6" : "#ffcb48";
      g.fillRect(
        Math.round(p.x + p.r * Math.cos(a)) - 4,
        Math.round(p.y + p.r * Math.sin(a)) - 4,
        8,
        8,
      );
    }
    g.beginPath();
    g.arc(p.x, p.y, p.r - 5, -Math.PI / 2, -Math.PI / 2 + (TAU * p.progress) / 180);
    g.lineWidth = 7;
    g.strokeStyle = "#faffae";
    g.stroke();
    imageAt("crystal", p.x, p.y - 16 + 5 * Math.cos(t * 4), 46);
    if (!visible(p)) {
      const x = clamp(p.x, cam.x + 50, cam.x + 1230),
        y = clamp(p.y, cam.y + 90, cam.y + 630);
      circle({ x, y }, 22, "#ffda52a0");
      imageAt("crystal", x, y, 32);
    }
  }
  for (const p of run.fog)
    if (visible(p)) {
      circle(p, p.r, "#ae50ed30");
      circle(p, p.r, "#d297ff70", 2);
      for (let i = 0; i < 6; i++)
        circle(
          {
            x: p.x + Math.sin(p.x + i * 2.31 + t) * p.r * 0.65,
            y: p.y + Math.cos(p.y + i * 2.7 - t) * p.r * 0.65,
          },
          5,
          "#efa8ff73",
        );
    }
  for (const p of run.loot)
    if (visible(p)) {
      const xp = p.id === "xp";
      if (!xp) circle(p, 24, "#fff89859");
      else {
        g.fillStyle = "#51fff931";
        g.fillRect(p.x - 8, p.y - 8, 16, 16);
      }
      imageAt(p.id, p.x, p.y + Math.sin(p.x + t * 4) * 2, xp ? (p.n > 1 ? 20 : 14) : 38);
    }
  for (const m of run.meteors) {
    const a = (m.at - t) * 5;
    if (a <= 1) {
      circle(m, m.r * 0.6, "#ffb44199", 2);
      imageAt("fire", m.x + 36 * a, m.y - a * 150, 53);
    }
  }
  for (const h of run.hazards) drawDanger(run, h);
  for (const e of run.enemies) if (e.cast === "needles" || e.cast === "seeds") drawAim(e);
  for (const e of run.enemies)
    if (e.boss && !visible(e)) {
      const x = clamp(e.x, cam.x + 44, cam.x + 1236),
        y = clamp(e.y, cam.y + 90, cam.y + 639);
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(e.y - y, e.x - x));
      circle({ x: 0, y: 0 }, 20, "#36111cde");
      imageAt("play", 0, 0, 28);
      g.restore();
    }
  for (const e of run.enemies)
    if (visible(e)) {
      const bounce = Math.sin(t * 9 + e.uid),
        r = e.r;
      shadow(e, r);
      if (e.wind > 0) {
        g.setLineDash([12, 8]);
        line(e, e.x + 300 * e.ax, e.y + 300 * e.ay, "#ff9585", 6);
        g.setLineDash([]);
      }
      if (e.elite || e.boss) circle(e, r * 1.08, e.boss ? "#ff675e" : affixes[e.affix].tone, 3);
      if (e.phase === 3)
        for (let j = 0; j < 10; j++) {
          const a = (j * TAU) / 10 + run.t;
          g.fillStyle = j % 2 ? "#ff603f" : "#ffcc55";
          g.fillRect(e.x + Math.cos(a) * r * 1.2 - 3, e.y + Math.sin(a) * r * 1.2 - 3, 6, 6);
        }
      if (e.landing) g.globalAlpha = 0.55;
      imageAt(
        e.id,
        e.x,
        e.y + bounce * 2 - 4,
        r * 2.55,
        Number(bounce > 0) + (e.boss ? 2 * (e.phase - 1) : 0),
        !display.clear && e.flash > 0,
      );
      g.globalAlpha = 1;
      if (e.elite) drawAffix(e);
      if (e.slow > 0) circle(e, e.r, "#82f4ff48");
      if (e.elite || e.boss) {
        g.fillStyle = "#250f25";
        g.fillRect(e.x - r, e.y - r - 18, r * 2, 7);
        g.fillStyle = "#ff7253";
        g.fillRect(e.x - r, e.y - r - 18, (2 * r * e.hp) / e.max, 5);
      }
    }
  if (run.heroState.left) drawHeroAura(run);
  for (let i = 0; i < run.leaves; i++) {
    const p = run.orbit(i);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(t * 7 + i);
    imageAt("leaf", 0, 0, 40 * run.size);
    g.restore();
  }
  for (let i = 0; i < run.allies; i++) {
    let p = run.orbit(i, true);
    imageAt(i < run.swarm ? "honey" : "hero", p.x, p.y, 28);
  }
  shadow(run, 20);
  if (run.webUntil > run.tick) circle(run, 28, "#f2a4ff", 3);
  if (run.inv > 0.8 || run.shield) {
    circle(run, 34, "#89fff639");
    circle(run, 35, "#87faff", 3);
  }
  g.save();
  g.translate(run.x, run.y);
  g.scale(-run.dir, 1);
  imageAt(
    heroes[run.hero].icon,
    0,
    -7 + (run.walk ? 3 * Math.sin(t * 20) : Math.sin(t * 4)),
    54,
    Number(run.walk && Math.sin(t * 20) > 0),
    !display.clear && run.hurt > 0.14,
  );
  g.restore();
  if (run.t < 8) {
    g.fillStyle = "#fff59d";
    const y = run.y - 52 + Math.sin(t * 6) * 3;
    for (let i = 0; i < 4; i++) g.fillRect(run.x - 8 + i * 2, y + i * 2, 16 - i * 4, 2);
  }
  for (const b of run.shots)
    if (visible(b)) {
      if (b.type === "enemy") {
        circle(b, b.r + 3, "#641433");
        circle(b, b.r, "#ff355d");
        circle(b, 3, "#fff1bb");
      } else {
        line(b, b.x - b.vx * 0.035, b.y - b.vy * 0.035, "#ffcf5890", b.r);
        imageAt(b.ember ? "fire" : "spore", b.x, b.y, b.r * (b.ember ? 4 : 2.6));
      }
    }
  for (const f of run.effects)
    if (visible(f) || f.type === "arc") {
      if (display.clear && (f.type === "bit" || f.type === "num" || f.type === "ring")) continue;
      const a = f.life / f.total;
      g.globalAlpha = Math.min(1, a * 2);
      switch (f.type) {
        case "impact":
          circle(f, f.r, f.color, 4 + a * 5);
          if (f.vx) circle(f, f.vx, f.color, 5);
          if (f.text === "roots" || f.text === "pit")
            for (const dx of [-24, 0, 24]) imageAt("thorn", f.x + dx, f.y - 28 * (1 - a), 54);
          if (f.text === "stormbolt") line(f, f.x + 15, f.y - 250, "#eafaff", 6);
          break;
        case "bit":
          g.fillStyle = f.color;
          g.fillRect(f.x, f.y, f.r, f.r);
          break;
        case "num":
          g.font = "900 " + f.r + "px Consolas, monospace";
          g.lineWidth = 3;
          g.strokeStyle = "#171828";
          g.fillStyle = f.color;
          g.strokeText(f.text, f.x - 10, f.y - 17);
          g.fillText(f.text, f.x - 10, f.y - 17);
          break;
        case "arc": {
          if (display.clear) {
            line(f, f.vx, f.vy, "#a8edff91", 2);
            break;
          }
          let prev = f;
          for (let i = 1; i <= 6; i++) {
            let x = f.x + ((f.vx - f.x) * i) / 6 + (i === 6 ? 0 : Math.sin(f.y + i * 4) * 15),
              y = f.y + ((f.vy - f.y) * i) / 6 + (i === 6 ? 0 : Math.cos(f.x + i * 4) * 15);
            line(prev, x, y, "#46baff9c", 7);
            line(prev, x, y, "#edffff", 2);
            prev = { x, y };
          }
          break;
        }
        case "ring":
          circle(f, f.r * (1 - a * 0.72), f.color + "25");
          circle(f, f.r * (1 - a * 0.72), f.color, 4 * a + 1);
          break;

        case "thorn":
          imageAt("thorn", f.x, f.y - 10, 52);
          break;
      }
    }
  // Redraw danger boundaries above damage text and swarms when the player is inside.
  g.globalAlpha = 1;
  drawFooting(run);
  g.restore();
  if (!display.clear && run.hurt > 0) {
    g.fillStyle = "rgba(255,45,52," + run.hurt * 0.64 + ")";
    g.fillRect(0, 0, 1280, 720);
  }
}

function drawFooting(r) {
  const g = ctx;
  let danger = false;
  const warn = (p, outer, inner, at) => {
    if (at <= r.tick) return;
    const d2 = distance2(p, r);
    if (d2 < inner * inner || d2 > outer * outer) return;
    danger = true;
    const urgent = at - r.tick <= 30 * r.clockRate;
    circle(p, outer, "#42182ddd", 7);
    g.setLineDash([12, 6]);
    circle(p, outer, urgent ? "#fff59b" : "#ffba93", 4);
    g.setLineDash([]);
    if (inner) circle(p, inner, "#85ffbb", 4);
  };
  for (const h of r.hazards) warn(h, h.radius, h.inner, h.at);
  if (r.curse) warn(r.curse, r.curse.r, 0, r.curse.at);
  if (r.trip.region === "forge" && r.tick % 480 >= 375) {
    const forge = inField(r);
    if (forge) warn(forge, FIELD_RADIUS, 0, r.tick + 480 - r.tick % 480);
  }
  if (!danger && !display.clear && r.hp > r.maxHP / 4) return;
  const color = danger ? "#ffde61" : r.hp <= r.maxHP / 4 ? "#ff9078" : "#b7ffde";
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
    const x = Math.round(r.x) + dx * 30, y = Math.round(r.y) - 5 + dy * 30;
    g.fillStyle = "#071322";
    g.fillRect(x + dx * 2, y + dy * 2, -dx * 15, -dy * 7);
    g.fillRect(x + dx * 2, y + dy * 2, -dx * 7, -dy * 15);
    g.fillStyle = color;
    g.fillRect(x, y, -dx * 11, -dy * 3);
    g.fillRect(x, y, -dx * 3, -dy * 11);
  }
}

// Draw just the patch under the camera. Each occupied tile retains its first parent.
function drawColony(r, cam, g = ctx) {
  const n = r.net,
    cells = n.cells;
  const palette = [];
  if (r.l.fire) palette.push("#ff9654");
  if (r.l.bolt) palette.push("#73d9ff");
  if (r.l.gas) palette.push("#c6fb68");
  if (!palette.length) palette.push("#57f5c6");
  const minX = Math.max(0, Math.floor(cam.x / ROOT_SIZE) - 2),
    maxX = Math.min(ROOT_COLS - 1, cam.full ? ROOT_COLS - 1 : minX + 30);
  const minY = Math.max(0, Math.floor(cam.y / ROOT_SIZE) - 2),
    maxY = Math.min(H / ROOT_SIZE - 1, cam.full ? H / ROOT_SIZE - 1 : minY + 19);
  let density = 0;
  if (!cam.full)
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) if (cells[y * ROOT_COLS + x]?.bloom) density++;
  const fade = clamp((density - 30) / 135, 0, 1);
  g.save();
  g.lineJoin = "round";
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const k = y * ROOT_COLS + x,
        c = cells[k];
      if (!c) continue;
      const p = cells[c.parent],
        age = r.tick - c.at,
        pulse = Math.sin(k * 2 + r.t * 3);
      const color = palette[(x + y) % palette.length];
      g.globalAlpha = ((age < 90 && !c.bloom ? 0.67 : 0.89) + pulse * 0.09) * (1 - 0.46 * fade);
      if (p) {
        const a = (p.x + c.x) / 2 + Math.sin(k) * 9,
          b = (p.y + c.y) / 2 + Math.cos(k * 3) * 9;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(a, b);
        g.lineTo(c.x, c.y);
        g.moveTo(a, b);
        g.lineTo(a + Math.sin(k * 17) * 17, b + Math.cos(k * 17) * 17);
        g.lineTo(a + Math.sin(k * 17) * 22 + 5, b + Math.cos(k * 17) * 22 - 4);
        g.lineWidth = 7;
        g.strokeStyle = "#133a36";
        g.stroke();
        g.lineWidth = 3;
        g.strokeStyle = color;
        g.stroke();
        const t = ((r.tick + k * 5) % 68) / 68;
        g.fillStyle = "#fffde1";
        g.fillRect(p.x + (c.x - p.x) * t - 1, p.y + (c.y - p.y) * t - 1, 3, 3);
        if (pulse > 0.45) {
          g.fillStyle = "#fffcca";
          g.fillRect(a - 1, b - 1, 3, 3);
        }
      }
      g.beginPath();
      g.arc(c.x, c.y, c.bloom ? 24 : 12, 0, TAU);
      g.fillStyle = color + "36";
      g.fill();
      g.fillStyle = color;
      g.fillRect(c.x - 3, c.y - 3, 6, 6);
      g.fillStyle = "#eeffd9";
      g.fillRect(c.x - 1, c.y - 2, 3, 3);
      if (c.bloom) {
        g.globalAlpha = r.tick - c.bloom < 90 ? 0.98 : 0.95 - 0.32 * fade;
        const scale =
          clamp((r.tick - c.bloom + 4) / 24, 0.3, 1) * (1 - fade * (0.28 + 0.1 * Math.sin(k * 3)));
        g.drawImage(
          sprite("colony"),
          c.x - 18 * scale,
          c.y - 26 * scale + pulse,
          36 * scale,
          36 * scale,
        );
        g.fillStyle = color;
        g.fillRect(c.x + 8 * pulse, c.y - 12 - ((r.tick + k) % 60) * 0.48, 3, 3);
      }
    }
  g.restore();
}

// Compose a local postcard. In a multi-file file:// build the terrain bitmap can
// taint the field, so use the procedural overview alone in that case.
function colonyPhoto(r) {
  const out = document.createElement("canvas");
  out.width = 1280;
  out.height = 900;
  const g = out.getContext("2d");
  const overview = (x, y, w) => {
    g.save();
    g.translate(x, y);
    g.scale(w / W, w / W);
    g.fillStyle = "#0b302b";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#245046";
    g.lineWidth = 3;
    for (let i = 0; i < W; i += 200) for (let j = 0; j < H; j += 200) g.strokeRect(i, j, 200, 200);
    drawColony(r, { x: 0, y: 0, full: true }, g);
    g.strokeStyle = "#f6dc84";
    g.lineWidth = 9;
    g.strokeRect(r.camera.x, r.camera.y, 1280, 720);
    g.fillStyle = "#ff7952";
    g.beginPath();
    g.arc(r.x, r.y, 28, 0, TAU);
    g.fill();
    g.restore();
  };
  try {
    ctx.getImageData(0, 0, 1, 1);
    g.drawImage(field, 0, 0, 1280, 720);
  } catch {
    overview(0, 0, 1280);
  }
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#0b2224";
  g.fillRect(0, 720, 1280, 180);
  g.fillStyle = "#99d2a6";
  g.fillRect(0, 720, 1280, 4);
  overview(982, 735, 272);
  g.drawImage(sprite(heroes[r.hero].icon), 24, 755, 100, 100);
  g.font = "bold 32px Microsoft YaHei";
  g.fillStyle = "#ffe495";
  g.fillText("蘑菇大暴走　·　" + regions[r.trip.region].name + "　·　菌落手记", 150, 779);
  g.font = "bold 22px Microsoft YaHei";
  g.fillStyle = "#ebf6dc";
  g.fillText(
    (r.sandbox ? "沙盒 · " : "") +
      modeLabel(r) +
      "　" +
      fmt(r.t) +
      "　等级 " +
      r.level +
      "　击败 " +
      r.kills +
      "　" +
      (reactions[r.focus]?.name || ""),
    150,
    821,
  );
  g.fillStyle = "#85efb9";
  g.fillText(
    "菌丝覆盖 " +
      pct(r.net.count / ROOT_COUNT) +
      "　小菇 " +
      r.net.sprouts +
      "　菌丝伤害 " +
      scoreText(r.damageLog.mycelium || 0),
    150,
    862,
  );
  const link = document.createElement("a");
  link.download = "蘑菇大暴走-菌落-" + r.tick + ".png";
  link.href = out.toDataURL("image/png");
  link.click();
}

function drawDanger(r, h) {
  const g = ctx,
    c = hazardColors[h.kind],
    p = clamp((r.tick - h.start) / (h.at - h.start), 0, 1);
  g.save();
  if (r.tick >= h.at) {
    circle(h, h.radius, "#b674d52b");
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8;
      line(h, h.x + Math.cos(a) * h.radius, h.y + Math.sin(a) * h.radius, "#fac8ff71", 2);
    }
    for (const k of [0.35, 0.67, 1]) circle(h, h.radius * k, "#eaa8ff98", 1.6);
  } else {
    const w = h.radius - h.inner;
    circle(h, (h.radius + h.inner) / 2, c + (p > 0.8 ? "78" : "45"), w);
    circle(h, h.radius, "#41152cc7", 6);
    circle(h, h.radius, c, 3);
    if (h.inner) circle(h, h.inner, "#a2ffc6", 4);
    circle(h, h.radius - w * p, "#fff6c8", 3);
    g.strokeStyle = "#fff9c9";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(h.x, h.y, h.radius, -Math.PI / 2, -Math.PI / 2 + TAU * p);
    g.stroke();
    if (h.inner) {
      g.font = "bold 16px Microsoft YaHei";
      g.textAlign = "center";
      g.lineWidth = 4;
      g.strokeStyle = "#162e25";
      g.strokeText("环内免震", h.x, h.y - 54);
      g.fillStyle = "#a5ffd7";
      g.fillText("环内免震", h.x, h.y - 54);
    } else {
      const glyph = {
        brood: "spider",
        stormbolt: "bolt",
        burst: "fire",
        pollen: "bloom",
        pit: "mole",
        web: "queen",
        roots: "thorn",
      }[h.kind];
      imageAt(glyph, h.x, h.y - h.radius * 0.63, 28);
    }
  }
  g.restore();
}
function drawAim(e) {
  const angles = volleyAngles(e);
  ctx.save();
  ctx.setLineDash([13, 8]);
  for (const a of angles) line(e, e.x + Math.cos(a) * 740, e.y + Math.sin(a) * 740, "#ffaf8ed6", 3);
  ctx.restore();
}
function drawAffix(e) {
  const c = affixes[e.affix],
    g = ctx;
  if (e.affix === "shell" && e.hp > e.max / 2) circle(e, e.r + 7, "#8bd7ff", 3);
  g.save();
  g.font = "bold 16px Microsoft YaHei";
  g.textAlign = "center";
  g.fillStyle = c.tone;
  g.strokeStyle = "#170f1a";
  g.lineWidth = 4;
  const name = e.affix === "shell" && e.hp <= e.max / 2 ? "破甲" : c.name;
  g.strokeText(name, e.x, e.y - e.r - 24);
  g.fillText(name, e.x, e.y - e.r - 24);
  g.restore();
}

// A region-specific keepsake for the adventure results.
function drawPodium(r) {
  const g = $("podium").getContext("2d"),
    bg = terrain(r.trip.region);
  const won = r.state === "win";
  g.imageSmoothingEnabled = false;
  if (bg.width)
    g.drawImage(
      bg,
      bg.width * 0.27,
      bg.height * 0.35,
      bg.width * 0.26,
      bg.height * 0.29,
      0,
      0,
      300,
      188,
    );
  const shade = g.createRadialGradient(150, 90, 20, 150, 90, 157);
  shade.addColorStop(0, won ? "#ffdf7390" : "#95efdd6e");
  shade.addColorStop(1, "#061823bd");
  g.fillStyle = shade;
  g.fillRect(0, 0, 300, 188);
  if (won) {
    g.fillStyle = "#fff38c25";
    for (let j = 0; j < 16; j++) {
      const a = (TAU * j) / 16;
      g.beginPath();
      g.moveTo(150, 93);
      for (const b of [a, a + 0.16]) g.lineTo(150 + 200 * Math.cos(b), 93 + 200 * Math.sin(b));
      g.fill();
    }
    for (let i = 0; i < 50; i++) {
      g.fillStyle = ["#ffe777", "#ff896a", "#94ffba", "#98eafa"][i % 4];
      g.fillRect((i * 103 + 13) % 300, (i * i * 23 + i * 17 + 7) % 188, 4, i % 2 ? 6 : 3);
    }
  }
  const draw = (name, x, y, w) => g.drawImage(sprite(name), x - w / 2, y - w / 2, w, w);
  g.fillStyle = "#081a24a1";
  g.fillRect(90, 143, 120, 14);
  draw(heroes[r.hero].icon, 150, 99, 116);
  draw(won ? "crown" : regions[r.trip.region].icon, 150, 26, 42);
  draw(won ? "cup" : "chest", 54, 120, 54);
  draw(r.net ? "colony" : "crystal", 248, 125, 46);
}
