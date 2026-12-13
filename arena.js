"use strict";
let arenaSpec, arenaDays;
function trialLabel(r) {
  const t = r.trial;
  if (t.id === "daily") return "每日 · " + t.day.slice(5);
  if (t.id === "rush") return "首领连战 · " + r.bosses + "/4";
  return trialRules[t.id].name + (t.id === "speed" ? " ×2" : "");
}
function rankTime(tick, id) {
  const ms = Math.round((tick * 1000) / (60 * trialSpeed(id)));
  return fmt(ms / 1000) + "." + String(ms % 1000).padStart(3, "0");
}
function trialBanner(s) {
  const canvas = $("trialScene"),
    ctx = canvas.getContext("2d"),
    map = terrain(s.region);
  const paint = () => {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      map,
      map.width * 0.35,
      map.height * 0.4,
      map.width * 0.28,
      map.height * 0.13,
      0,
      0,
      420,
      110,
    );
    const shade = ctx.createLinearGradient(0, 0, 0, 110);
    shade.addColorStop(0, "#041d23aa");
    shade.addColorStop(0.5, "#041d2310");
    shade.addColorStop(1, "#041d23bb");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 420, 110);
    const draw = (id, x, size, flip = false) => {
      ctx.fillStyle = "#08151c88";
      ctx.fillRect(x - size * 0.33, 87 - size * 0.05, size * 0.66, size * 0.09);
      ctx.save();
      ctx.translate(x, 96);
      ctx.scale(flip ? -1 : 1, 1);
      ctx.drawImage(sprite(id), -size / 2, -size, size, size);
      ctx.restore();
    };
    draw(heroes[s.hero].icon, 79, 70, true);
    draw("king", 343, 87);
    draw(s.id === "rush" ? "queen" : "slime", 258, s.id === "rush" ? 67 : 41);
    for (let i = 0; i < 3; i++) draw("spore", 142 + i * 34, 19 - i * 3);
  };
  if (map.width) paint();
  else map.addEventListener("load", paint, { once: true });
}
function rankTable(s, board) {
  if (!board) return '<div class="emptyRanks">本地榜单不可用，请检查浏览器存储。</div>';
  const head =
    '<div class="rankLine rankHead"><span>名次</span><span>战果</span><span>用时</span><span>首领</span><span>击败</span></div>';
  return (
    head +
    (board.rows.length
      ? board.rows
          .map(
            (a, i) =>
              `<div class="rankLine"><b>${i + 1}</b><strong class="${a.win ? "cleared" : ""}">${a.win ? "通关" : "倒下"}</strong><time>${rankTime(a.tick, s.id)}</time><span>${a.bosses}</span><span>${a.kills}</span></div>`,
          )
          .join("")
      : `<div class="emptyRanks">${icon("cup")}<strong>尚无成绩</strong><span>通关或倒下后，成绩自动入榜</span></div>`)
  );
}
function openArena(id = "daily", day = trialDay()) {
  const today = trialDay();
  const s = (arenaSpec = trialSpec(id, day)),
    rule = trialRules[id],
    zone = regions[s.region];
  const pending = readSlot(trialSlotKey),
    saved = pending?.trial;
  const archive = !!s.day && s.day !== today;
  arenaDays = [today];
  let board;
  try {
    board = readBoard(s);
    if (s.day) {
      const prefix = boardPrefix + "daily.";
      const past = Object.keys(localStorage)
        .filter((k) => k.startsWith(prefix))
        .map((k) => k.slice(prefix.length))
        .filter((d) => validDay(d) && d !== today);
      arenaDays.push(...past.sort().reverse());
    }
  } catch {
    board = null;
  }
  const which = arenaDays.indexOf(s.day);
  const title = s.day ? (archive ? "往期" : "今日") + " · " + s.day : "常驻试炼";
  const prev = s.day && arenaDays.length > 1;
  panel(
    "arena",
    "无尽试炼",
    `<div class="arenaTabs">${trialIds.map((key, i) => button("<kbd>" + (i + 1) + "</kbd>" + icon(trialRules[key].icon) + trialRules[key].name, "arena-" + key, id === key ? "selected" : "")).join("")}</div>
    <div class="arenaGrid">
      <section class="contract" style="--zone:${zone.tone}">
        <div class="arenaHeading"><strong>${title}</strong><small>#${s.seed.toString(16).toUpperCase().padStart(8, "0")}</small></div>
        <canvas id="trialScene" width="420" height="110"></canvas>
        <div class="arenaLoadout"><b>${heroes[s.hero].name}</b> · ${charms[s.charm][0]}　/　${zone.name}</div>
        <div class="arenaTags">${[modes[s.mode].name, "菌丝" + (s.net ? "开启" : "关闭"), "零天赋"].map((label) => "<span>" + label + "</span>").join("")}</div>
        <h3>${rule.goal}</h3><p>${rule.tip}</p>
      </section>
      <section class="ladder">
        <div class="arenaHeading"><strong>${icon("cup")} 本地前五</strong><small>${board?.rows[0]?.win ? icon("crown") + " 已通关　" : ""}共 ${board?.count ?? 0} 局</small></div>
        <div class="rankRows">${rankTable(s, board)}</div>
        <p>通关优先，用时越短越好。<br>倒下按首领数、生存时间排名，再比击败数。</p>
      </section>
    </div>
    <div class="arenaInfo">${prev ? button("Q 上期", "arena-older", "", which >= arenaDays.length - 1) : ""}
    <span>${checkpointStatus || "独立存档 · 限本机　｜　不结算金币、成就和收集"}</span>
    ${prev ? button("下期 E", "arena-newer", "", which <= 0) : ""}</div>
    <div class="row arenaFoot">${button("主菜单　Esc", "home")}
      ${saved ? button("继续 " + trialRules[saved.id].name + (saved.day ? " " + saved.day.slice(5) : "") + " · " + fmt(pending.elapsed) + "　R", "arena-resume") : ""}
      ${button(archive ? "回到今日　Enter" : "开始试炼　Enter", archive ? "arena-daily" : "arena-play", "primary")}
    </div>`,
    "home",
  );
  trialBanner(s);
}
function arenaAction(cmd) {
  if (trialIds.includes(cmd)) return openArena(cmd);
  if (cmd === "board") return openArena(run.trial.id, run.trial.day);
  if (cmd === "retry") {
    if (run.trial.day && run.trial.day !== trialDay()) return openArena();
    arenaSpec = trialSpec(run.trial.id);
  }
  const s = arenaSpec;
  if (cmd === "cancel") return openArena(s.id, s.day);
  if (cmd === "older" || cmd === "newer") {
    const date = arenaDays[arenaDays.indexOf(s.day) + (cmd === "older" ? 1 : -1)];
    if (s.day && date) openArena("daily", date);
    return;
  }
  const pending = readSlot(trialSlotKey);
  if (cmd === "resume") return pending ? start(pending) : openArena(s.id, s.day);
  if (s.day && s.day !== trialDay()) return openArena();
  if (cmd !== "replace" && pending)
    return panel(
      "trialReplace",
      "替换试炼存档？",
      `<p>${trialLabel(pending)} · ${fmt(pending.elapsed)} 的进度将被覆盖。<br>普通冒险和已上榜成绩都会保留。</p>
      <div class="row">${button("返回", "arena-cancel")}${button("替换并出发", "arena-replace", "primary")}</div>`,
      "arena-cancel",
      true,
    );
  let attempt = 1;
  try {
    attempt = readBoard(s).count + 1;
  } catch {
    /* Allow offline play without storage. */
  }
  start(trialRun(s, attempt), false, undefined, true);
}
function arenaKey(k) {
  const confirm = k === "Enter" || k === "NumpadEnter";
  if (screen === "trialReplace") {
    if (k === "Escape") return arenaAction("cancel");
    if (k.startsWith("Arrow")) return focusChoice(cursor === 1 ? 0 : 1);
    if (confirm) controls()[Math.max(0, cursor)]?.click();
    return;
  }
  if (k === "Escape" || k === "KeyJ") return home();
  if (k === "KeyR") return arenaAction("resume");
  if (k === "KeyQ" || k === "KeyE") return arenaAction(k === "KeyQ" ? "older" : "newer");
  if (/^(Digit|Numpad)[1-4]$/.test(k)) return openArena(trialIds[+k.at(-1) - 1]);
  if (k.startsWith("Arrow"))
    return openArena(
      trialIds[
        (trialIds.indexOf(arenaSpec.id) + (["ArrowLeft", "ArrowUp"].includes(k) ? 3 : 1)) % 4
      ],
    );
  if (confirm) arenaAction("play");
}
function trialResult(r) {
  const t = r.trial,
    rule = trialRules[t.id],
    p = r.placement;
  const status = r.rankError
    ? "榜单写入失败，请检查本地存储"
    : r.state === "end"
      ? "主动弃赛 · 本次不上榜"
      : !p
        ? "本局已结算"
        : (p.first ? "首胜 · " : "") +
          (p.rank <= rankLimit ? "本地第 " + p.rank + " 名" : "未进入本地前五");
  panel(
    "result",
    r.state === "win" ? "试炼通关" : r.state === "end" ? "已退出试炼" : "蘑菇倒下了",
    `<p>${rule.name}　·　${t.day || regions[r.trip.region].name}　·　${heroes[r.hero].name}</p>
    <div class="stat">用时 ${rankTime(r.tick, t.id)}　首领 ${r.bosses}　击败 ${r.kills}</div>
    <div class="reward">${icon(p?.first ? "crown" : "cup")}${status}</div>
    <p>等级 ${r.level}　·　总伤害 ${scoreText(r.totalDamage)}　·　冒险进度已保留</p>
    <div class="row">${button(t.day && t.day !== trialDay() ? "今日挑战" : "再试一次", "arena-retry", "primary")}${button("查看榜单", "arena-board")}</div>
    <div class="row">${button("伤害统计", "report")}${button("主菜单", "home")}</div>`,
    "",
    true,
  );
}
