"use strict";
// Paint the two new environments once at 1/4 resolution. All slow detail is cached.
const terrainCache = {};
function terrain(region) {
  if (region === "forest") return ground;
  if (terrainCache[region]) return terrainCache[region];
  const c = document.createElement("canvas"),
    g = c.getContext("2d");
  c.width = 800;
  c.height = 450;
  const hot = region === "forge",
    rand = tripRandom(hot ? 702 : 613);
  const rnd = (n) => Math.floor(rand() * n);
  const rect = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const glow = (x, y, r, color) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.slice(0, 7) + "00");
    rect(x - r, y - r, r * 2, r * 2, grad);
  };
  const groundColors = hot
    ? ["#251829", "#301e2d", "#382332", "#3a2734", "#442935"]
    : ["#101732", "#131c3c", "#142348", "#182a50", "#192f55"];
  rect(0, 0, 800, 450, groundColors[0]);
  for (let y = 0; y < 450; y += 2)
    for (let x = 0; x < 800; x += 2) {
      const v =
        Math.sin(x / 42 + Math.cos(y / 23)) + Math.sin(y / 18 + x / 39) + Math.cos(x / 16 - y / 11);
      rect(x, y, 2, 2, groundColors[clamp(Math.floor(2 + v * 0.63 + rand()), 0, 4)]);
    }
  if (hot) {
    for (let y = 0; y < 450; y += 13)
      for (let x = -(y % 2) * 12; x < 800; x += 24) {
        if (rand() < 0.12) continue;
        rect(x, y, 23, 12, "#6b424623");
        rect(x, y, 24, 1, "#160f2390");
        rect(x, y, 1, 13, "#170f2190");
        rect(x + 1, y + 1, 22, 1, "#c9866b26");
        if (rand() < 0.17) rect(x + 2, y + 2, 2, 1, "#c0846040");
      }
  }
  for (let i = 0; i < 21000; i++) {
    const x = rnd(800),
      y = rnd(450);
    rect(x, y, 1 + rnd(4), 1 + rnd(2), rand() < 0.6 ? "#03082228" : hot ? "#cc72551a" : "#6883d91c");
  }
  for (let i = 0; i < 36; i++) {
    let x = rnd(800),
      y = rnd(450),
      a = rand() * TAU;
    for (let j = 0; j < 22; j++) {
      const n = rnd(6) + 3;
      for (let k = 0; k < n; k++) {
        x += Math.cos(a);
        y += Math.sin(a);
        rect(x - 2, y - 2, 5, 5, hot ? "#8f342d30" : "#2856a821");
        rect(x - 1, y - 1, 3, 3, hot ? "#6e252e" : "#133568");
        rect(x, y, 1, 1, hot ? "#d35632" : "#308899");
      }
      a += rand() * 1.5 - 0.75;
    }
  }
  for (let i = 0; i < 320; i++) {
    const x = rnd(800),
      y = rnd(450);
    for (let j = 0; j < 4; j++) {
      const u = x + rnd(20),
        v = y + rnd(11),
        w = rnd(6) + 2;
      rect(u, v, w, 3, "#0b0e22aa");
      rect(u + 1, v - 1, w - 1, 3, hot ? "#482d39" : "#232b51");
      rect(u + 1, v - 1, w - 2, 1, hot ? "#714441" : "#344573");
    }
  }
  for (let i = 0; i < 54; i++) {
    const x = rnd(795),
      y = rnd(449),
      large = i < 16;
    if (hot) {
      const h = large ? 16 : 6;
      rect(x - 9, y + 2, 20, 4, "#100f1bc0");
      rect(x - 8, y, 16, 4, "#482933");
      rect(x - 8, y, 16, 1, "#895243");
      rect(x - 5, y - h, 10, h + 1, "#271728");
      rect(x - 5, y - h, 2, h + 1, "#70403b");
      rect(x - 2, y - h, 1, h, "#573132");
      rect(x - 7, y - h - 1, 14, 4, "#492635");
      rect(x - 7, y - h - 1, 14, 1, "#986043");
      rect(x - 5, y - h - 2, 10, 2, "#1e1422");
      if (large) {
        glow(x, y - h, 21, "#fc552b77");
        for (let k = 0; k < 6; k++) rect(x - 4 + rnd(7), y - h - 1 - rnd(4), 2, 3 + rnd(2), "#fa6a30");
        rect(x - 2, y - h - 3, 4, 2, "#ffca53");
        rect(x, y - h - 7, 1, 2, "#ffae52");
        rect(x - 1, y - h + 5, 2, 7, "#e06738");
        rect(x - 3, y - h + 7, 6, 2, "#e06738");
      }
    } else {
      glow(x, y - 4, large ? 28 : 15, i % 2 ? "#2acbf84a" : "#a475ff5c");
      for (let j = -1; j <= 1; j++) {
        const h = (large ? 13 : 6) + rnd(5) - Math.abs(j) * 4;
        const pal = i % 2 ? ["#254f9f", "#2a9ccc", "#7fdceb"] : ["#46338e", "#7354c9", "#bf90f9"];
        for (let k = 0; k < h; k++) {
          const w = Math.max(1, Math.min(large ? 3 : 2, h - k)),
            u = x + j * (4 + Math.floor(k * 0.28));
          rect(u - w, y - k, w * 2, 1, pal[0]);
          rect(u - w, y - k, w, 1, pal[1]);
          rect(u - w, y - k, 1, 1, pal[2]);
        }
        rect(x + j * (4 + Math.floor(h * 0.28)) - 1, y - h, 2, 2, "#aeeeff");
      }
    }
  }
  for (let i = 0; i < 520; i++) {
    const x = rnd(800),
      y = rnd(450);
    glow(x, y, 5, hot ? "#ff75372e" : "#60d2ff35");
    rect(x, y, 1, 1, hot ? "#d17a46" : "#658ebd");
  }
  return (terrainCache[region] = c);
}
function drawGround(r) {
  const key = r.trip.region,
    bg = terrain(key);
  if (bg.width) ctx.drawImage(bg, 0, 0, W, H);
  if (key === "forest") return;
  const hot = key === "forge";
  for (let i = 0; i < 110; i++) {
    const x = ((i * 739) % W) + Math.cos(i + r.t) * 9,
      y = (((i * 439 - r.t * (hot ? 21 : 9)) % H) + H) % H;
    ctx.fillStyle = hot ? "#ffaa5690" : "#80edff81";
    ctx.fillRect(x, y, 3, hot ? 6 : 3);
  }
  for (const f of r.trip.fields) {
    if (distance2(r, f) > 1550 ** 2) continue;
    const ready = f.ready <= r.tick,
      remain = hot ? 480 - (r.tick % 480) : f.ready - r.tick;
    const danger = hot && remain <= 105;
    const tone = hot ? (danger ? "#ff5744" : "#ffb249") : ready ? "#6df6ff" : "#807ec0";
    const p = FIELD_RADIUS;
    circle(f, p, tone + (danger ? "59" : "22"));
    circle(f, p, tone, 3);
    circle(f, p - 10, tone + "78", 1.8);
    for (let j = 0; j < 12; j++) {
      const a = (j * TAU) / 12 + r.t * 0.21;
      ctx.fillStyle = tone;
      ctx.fillRect(f.x + Math.cos(a) * (p - 5) - 3, f.y + Math.sin(a) * (p - 5) - 3, 6, 6);
    }
    if (danger) circle(f, (p * remain) / 105, "#fff5b8", 3);
    ctx.save();
    ctx.globalAlpha = hot || ready ? 0.88 : 0.37;
    imageAt(hot ? "furnace" : "geode", f.x, f.y - 4 + Math.sin(r.t * 3) * 3, 59);
    ctx.restore();
    if (danger || (!hot && !ready)) worldLabel(f, (remain / 60 / r.clockRate).toFixed(1) + " 秒", tone, 44);
  }
}
function worldLabel(p, label, color, dy) {
  ctx.save();
  ctx.font = "bold 17px Microsoft YaHei";
  ctx.textAlign = "center";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#0b1420";
  ctx.strokeText(label, p.x, p.y + dy);
  ctx.fillStyle = color;
  ctx.fillText(label, p.x, p.y + dy);
  ctx.restore();
}
function drawSites(r, visible) {
  const t = r.trip;
  for (const [i, n] of t.nodes.entries()) {
    if (!visible(n)) continue;
    const c = landmarks[n.kind];
    if (!n.seen) {
      circle(n, 24, "#231e39af");
      circle(n, 24, "#ccbbed", 2);
      worldLabel(n, "?", "#faf3ff", 6);
      continue;
    }
    ctx.save();
    if (n.done) ctx.globalAlpha = 0.33;
    else {
      const range = distance2(r, n) <= 100 ** 2;
      const radius = range ? 99 : 42;
      circle(n, radius, c.color + "17");
      circle(n, radius, c.color, 2);
      circle(n, 34, c.color + "3c");
    }
    imageAt(c.icon, n.x, n.y - 9 + Math.sin(i + r.t * 3) * 3, n.kind === "trader" ? 82 : 65);
    if (!n.done)
      worldLabel(
        n,
        n.kind === "gate" && t.gateReady > r.tick
          ? "回充 " + Math.ceil((t.gateReady - r.tick) / 60 / r.clockRate) + " 秒"
          : siteTitle(n),
        c.color,
        -59,
      );
    ctx.restore();
  }
  const target = t.nodes[t.tracking];
  if (target && !target.done && distance2(r, target) > 100 ** 2) {
    const angle = Math.atan2(target.y - r.y, target.x - r.x);
    const x = r.x + Math.cos(angle) * 78,
      y = r.y + Math.sin(angle) * 78;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    circle({ x: 0, y: 0 }, 15, "#08252ccf");
    imageAt("play", 0, 0, 22);
    ctx.restore();
  }
}
