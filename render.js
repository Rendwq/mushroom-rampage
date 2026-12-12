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
function render(run) {
  const g = ctx,
    cam = run.camera,
    t = run.t,
    s = run.shake;
  g.save();
  g.translate(
    -cam.x + Math.round((Math.random() - 0.5) * s),
    -cam.y + Math.round((Math.random() - 0.5) * s),
  );
  g.fillStyle = "#19432c";
  g.fillRect(0, 0, W, H);
  if (ground.naturalWidth) g.drawImage(ground, 0, 0, W, H);
  const visible = (p) => p.x > cam.x - 90 && p.x < cam.x + 1370 && p.y > cam.y - 90 && p.y < cam.y + 810;
  if (run.mode === "nightmare" || run.round >= 2) {
    g.fillStyle = "#50052d38";
    g.fillRect(cam.x, cam.y, 1280, 720);
  }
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
      g.fillRect(Math.round(p.x + p.r * Math.cos(a)) - 4, Math.round(p.y + p.r * Math.sin(a)) - 4, 8, 8);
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
      if (e.elite || e.boss) circle(e, r * 1.08, e.boss ? "#ff675e" : "#ffd854", 3);
      imageAt(e.id, e.x, e.y + bounce * 2 - 4, r * 2.55, Number(bounce > 0), e.flash > 0);
      if (e.slow > 0) circle(e, e.r, "#82f4ff48");
      if (e.elite || e.boss) {
        g.fillStyle = "#250f25";
        g.fillRect(e.x - r, e.y - r - 18, r * 2, 7);
        g.fillStyle = "#ff7253";
        g.fillRect(e.x - r, e.y - r - 18, (2 * r * e.hp) / e.max, 5);
      }
    }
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
    imageAt("hero", p.x, p.y, 28);
  }
  shadow(run, 20);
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
    run.hurt > 0.14,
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
        imageAt("spore", b.x, b.y, b.r * 2.6);
      }
    }
  for (const f of run.effects)
    if (visible(f) || f.type === "arc") {
      const a = f.life / f.total;
      g.globalAlpha = Math.min(1, a * 2);
      switch (f.type) {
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
  g.restore();
  if (run.hurt > 0) {
    g.fillStyle = "rgba(255,45,52," + run.hurt * 0.64 + ")";
    g.fillRect(0, 0, 1280, 720);
  }
}
