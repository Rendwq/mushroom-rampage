"use strict";
function regionCard(key, i) {
  const zone = regions[key];
  return `<button class="district ${key === regionChoice ? "current" : ""}" data-action="region${i}" style="--tone:${zone.tone}" aria-pressed="${key === regionChoice}">
    <canvas width="384" height="128"></canvas><div>${icon(zone.icon)}<strong>${zone.name}</strong></div>
    <small>${zone.desc}</small><b>${key === regionChoice ? "◆" : "◇"}</b></button>`;
}
function drawRegions() {
  modal.querySelectorAll(".district canvas").forEach((canvas, i) => {
    const g = canvas.getContext("2d"),
      bg = terrain(regionIds[i]);
    g.imageSmoothingEnabled = false;
    const paint = () =>
      g.drawImage(
        bg,
        bg.width * 0.25,
        bg.height * 0.35,
        bg.width * 0.48,
        bg.height * 0.284,
        0,
        0,
        384,
        128,
      );
    if (bg.width) paint();
    else bg.addEventListener("load", paint, { once: true });
  });
}
const siteTitle = (n) =>
  n.seen ? (n.kind === "story" ? stories[n.story][0] : landmarks[n.kind].name) : "未知地点";
function drawMap(canvas, r, big) {
  const g = canvas.getContext("2d"),
    t = r.trip,
    region = t.region;
  const scale = canvas.width / W;
  const bg = terrain(region);
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#092125";
  g.fillRect(0, 0, canvas.width, canvas.height);
  if (bg.width) g.drawImage(bg, 0, 0, canvas.width, canvas.height);
  g.fillStyle = big ? "#03122264" : "#04161fa6";
  g.fillRect(0, 0, canvas.width, canvas.height);
  const dot = (p, radius, color, stroke = 0) => {
    g.beginPath();
    g.arc(p.x * scale, p.y * scale, radius, 0, TAU);
    if (stroke) {
      g.strokeStyle = color;
      g.lineWidth = stroke;
      g.stroke();
    } else {
      g.fillStyle = color;
      g.fill();
    }
  };
  for (const f of t.fields) {
    const color = region === "forge" ? "#ffa650" : f.ready > r.tick ? "#7767a3" : "#6af4ff";
    dot(f, FIELD_RADIUS * scale, color + "50");
    dot(f, FIELD_RADIUS * scale, color, 2);
  }
  if (r.net && big) {
    g.fillStyle = "#7de6bc78";
    for (const c of r.net.cells) if (c) g.fillRect(c.x * scale - 4, c.y * scale - 4, 9, 9);
  }
  if (r.shrine) dot(r.shrine, 8, "#ffb723", 4);
  g.strokeStyle = "#f0f8e790";
  g.lineWidth = 1.7;
  g.strokeRect(r.camera.x * scale, r.camera.y * scale, 1280 * scale, 720 * scale);
  const target = t.nodes[big ? atlasIndex : t.tracking];
  if (target) {
    g.beginPath();
    g.setLineDash([6, 5]);
    g.moveTo(r.x * scale, r.y * scale);
    g.lineTo(target.x * scale, target.y * scale);
    g.strokeStyle = "#ffe489";
    g.lineWidth = 2;
    g.stroke();
    g.setLineDash([]);
  }
  if (!big)
    for (const n of t.nodes) {
      if (n.done) continue;
      const tone = n.seen ? landmarks[n.kind].color : "#e0dce1";
      dot(n, 9, "#101428");
      if (n === target) dot(n, 12, "#ffe790", 2);
      if (n.seen)
        g.drawImage(sprite(landmarks[n.kind].icon), n.x * scale - 10, n.y * scale - 10, 20, 20);
      else {
        g.fillStyle = tone;
        g.font = "bold 15px Consolas";
        g.fillText("?", n.x * scale - 4, n.y * scale + 5);
      }
    }
  for (const e of r.enemies)
    if (e.boss || e.elite) {
      dot(e, big ? 8 : 5, "#4b0c27");
      dot(e, big ? 6 : 4, e.boss ? "#ff5271" : "#ff9849");
    }
  dot(r, big ? 10 : 7, "#162334");
  dot(r, big ? 8 : 6, "#fff6a2");
  if (big) g.drawImage(sprite(heroes[r.hero].icon), r.x * scale - 17, r.y * scale - 22, 34, 34);
}
function drawRadar(r) {
  const t = r.trip,
    n = t.nodes[nearbyNode(r)],
    field = inField(r);
  drawMap($("radar").firstElementChild, r, false);
  const label = $("radar").lastElementChild;
  const marker = t.region + ":" + t.sand;
  if (label.dataset.marker !== marker) {
    label.dataset.marker = marker;
    label.innerHTML = "<kbd>V</kbd>" + regions[t.region].name + icon("sand") + t.sand;
  }
  $("interact").hidden = !n || (n.kind === "gate" && t.gateReady > r.tick);
  if (n)
    $("interact").innerHTML =
      "<kbd>E</kbd>" + icon(landmarks[n.kind].icon) + (n.kind === "gate" ? "穿过传送门" : siteTitle(n));
  const notice = $("terrainNote");
  notice.hidden = !field;
  if (field) {
    const hot = t.region === "forge",
      time = 480 - (r.tick % 480);
    notice.classList.toggle("warn", hot && time <= 105);
    notice.textContent = hot
      ? "熔炉 · 伤害 +35%　" + (time / 60).toFixed(1) + " 秒后喷发"
      : r.inv > 0
        ? "晶泉 · 无敌 " + (r.inv / r.clockRate).toFixed(1) + " 秒"
        : "晶泉回充 " + Math.max(0, (field.ready - r.tick) / 60 / r.clockRate).toFixed(1) + " 秒";
  }
}
let atlasFrom = "",
  atlasIndex = 0;
function mapArrow(k) {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 5, ArrowUp: -5 }[k];
  let slot = atlasIndex + (atlasIndex >= 7 ? 1 : 0);
  do {
    slot = (slot + 15 + step) % 15;
  } while (slot === 7);
  atlasPanel(slot - (slot > 7 ? 1 : 0));
}
function atlasPanel(index) {
  const r = run,
    t = r.trip;
  if (screen !== "atlas") {
    atlasFrom = screen;
    keys.clear();
    writeSlot();
    index =
      t.tracking >= 0
        ? t.tracking
        : t.nodes.reduce(
            (best, n, i) =>
              n.done ? best : best < 0 || distance2(n, r) < distance2(t.nodes[best], r) ? i : best,
            -1,
          );
  }
  atlasIndex = (index + t.nodes.length) % t.nodes.length;
  const chosen = t.nodes[atlasIndex],
    meta = regions[t.region],
    active = t.tracking === atlasIndex;
  const stockLeft = chosen.sold?.filter((s) => !s).length;
  const side = chosen.done
    ? "这里的探索已完成。"
    : chosen.seen
      ? chosen.kind === "trader"
        ? "剩余 " +
          stockLeft +
          " 件 · " +
          chosen.stock
            .filter((_, i) => !chosen.sold[i])
            .map((id) => wares[id][0])
            .join("、")
        : landmarks[chosen.kind].hint
      : "靠近地点，揭开这里的秘密。";
  panel(
    "atlas",
    meta.name,
    `
   <div class="atlasGrid"><div class="mapBoard"><canvas width="800" height="450"></canvas>
   ${t.nodes.map((n, i) => `<button aria-label="${siteTitle(n)}" class="mapPin ${i === atlasIndex ? "pinFocus" : ""} ${n.done ? "finished" : ""}" data-action="trip-pin${i}" style="left:${pct(n.x / W)};top:${pct(n.y / H)};--tone:${n.seen ? landmarks[n.kind].color : "#dad2ff"}">${n.done ? "✓" : n.seen ? icon(landmarks[n.kind].icon) : "?"}</button>`).join("")}
   </div>
   <section class="mapSide"><strong style="color:${meta.tone}">${icon(meta.icon)}${meta.tag}</strong>
    <p>${meta.desc}</p><div class="mapLegend">${Object.values(landmarks)
      .map(
        (c) =>
          "<span>" + icon(c.icon) + (c.icon === "portal" ? "传送门" : c.name.slice(-2)) + "</span>",
      )
      .join("")}</div>
    <small>已发现 ${t.nodes.filter((n) => n.seen).length} / 14　·　星砂 ${t.sand}</small>
    <h3>${siteTitle(chosen)}　<small>${Math.round(Math.sqrt(distance2(r, chosen)) / 10)} 米</small></h3>
    <p>${side}</p>
    ${button(active ? "取消追踪" : "追踪地点　Enter", "trip-track", "primary", chosen.done)}
    ${r.sandbox ? '<div class="trialMap">' + button("传送 T", "trip-travel") + button("星砂 +30", "trip-sand") + "</div>" : ""}</section></div>
    <p class="help">方向键或点击选择地点　·　靠近后按 E 互动　·　红点为首领，橙点为精英　·　V / Esc 返回</p>`,
    "trip-back",
  );
  drawMap(modal.querySelector("canvas"), r, true);
}
function leaveAtlas() {
  if (atlasFrom === "lab") return labPanel();
  if (atlasFrom === "pause") {
    screen = "play";
    return pause();
  }
  resume();
}
function visitPanel() {
  const r = run,
    t = r.trip,
    n = t.nodes[t.visiting],
    shop = n.kind === "trader";
  writeSlot();
  panel(
    "visit",
    siteTitle(n),
    `
    <div class="host">${icon(landmarks[n.kind].icon)}<div>${shop ? "「都是路上收来的好东西，看看有没有合用的？」" : stories[n.story][1]}<small>${icon("sand")}星砂 ${t.sand}　${icon("heart")}生命 ${Math.ceil(r.hp)} / ${r.maxHP}</small></div></div>
    <div class="dealList">${visitChoices(r)
      .map((c, i) => {
        const blocked = blockedChoice(r, c),
          fee = c.price ? "星砂 " + c.price : c.blood ? "献出 " + c.blood + " 生命" : "无代价";
        return `<button class="deal ${c.sold ? "sold" : ""}" data-action="trip-buy${i}" ${blocked ? "disabled" : ""}><kbd>${i + 1}</kbd>
       <div class="dealArt">${icon(c.icon)}</div><strong>${c.name}</strong><p>${c.text}</p>
       <b class="${c.blood ? "blood" : ""}">${fee}${blocked ? " · " + blocked : ""}</b></button>`;
      })
      .join("")}</div>
    <div class="row">${button("离开　Esc", "trip-exit")}${r.sandbox ? "" : button("保存并退出", "saveExit")}</div>
    <p class="help">${shop ? "按 1 / 2 / 3 购买　·　每件限购一次　·　星砂仅本局有效" : "按 1 / 2 选择　·　选择后无法更改，直接离开可稍后再来"}</p>`,
  );
}
function tripAction(cmd) {
  if (cmd === "use" && screen === "play") {
    openNode(run);
    if (run.state === "visit") keys.clear();
  } else if (screen === "atlas") {
    const t = run.trip;
    if (cmd === "back") return leaveAtlas();
    if (cmd.startsWith("pin")) return atlasPanel(Number(cmd.slice(3)));
    if (cmd === "track" && !t.nodes[atlasIndex].done) {
      t.tracking = t.tracking === atlasIndex ? -1 : atlasIndex;
      writeSlot();
      return leaveAtlas();
    }
    if (cmd === "sand" && run.sandbox) {
      t.sand += 30;
      drawRadar(run);
      return atlasPanel(atlasIndex);
    }
    if (cmd === "travel" && run.sandbox) {
      const n = t.nodes[atlasIndex];
      travelTo(run, n);
    } else return;
  } else if (screen === "visit") {
    if (cmd === "exit") closeNode(run);
    else if (cmd.startsWith("buy")) takeVisit(run, Number(cmd.slice(3)));
  } else return;
  drawHUD();
  render(run);
  if (run.state === "visit") return visitPanel();
  resume();
  writeSlot();
}
