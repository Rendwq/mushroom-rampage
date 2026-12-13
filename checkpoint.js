"use strict";
// Separate adventure and trial slots. Rebuild rendering and collision data on load.
const slotKey = "mushrun.adventure.v1";
const entityKinds = { enemies: "mob", shots: "shot", loot: "loot", meteors: "meteor", fog: "fog" };
const playable = ["play", "draft", "relic", "visit"];
let checkpointStatus = "",
  ownsSlot = false,
  slotWarning = "",
  nextCheckpoint = 0;

function encodeRun(r, phase) {
  const { grid, rules, effects, wantDash, ...data } = r;
  data.state = phase;
  if (r.trial) data.wantDash = !!wantDash;
  return JSON.stringify({ version: 8, data }, (_, value) =>
    value instanceof Set ? [...value] : value,
  );
}

function decodeRun(raw) {
  const { version, data: d } = JSON.parse(raw);
  const integer = (n) => Number.isSafeInteger(n) && n >= 0;
  const finite = (n) => typeof n === "number" && Number.isFinite(n);
  const validate = (ok) => {
    if (!ok) throw new Error("存档数据不完整");
  };
  validate(
    [1, 2, 3, 4, 5, 6, 7, 8].includes(version) &&
      d &&
      !d.sandbox &&
      !d.settled &&
      playable.includes(d.state),
  );
  if (version === 1) {
    d.net = null;
    d.combos = {};
    d.focus = "";
    for (const [id] of artifacts) d.l[id] = 0;
  }
  validate(
    d.combos &&
      Object.entries(d.combos).every(([key, val]) => Object.hasOwn(reactions, key) && integer(val)),
  );
  const net = d.net;
  if (net !== null) {
    validate(
      Array.isArray(net.cells) &&
        net.cells.length <= ROOT_COUNT &&
        integer(net.food) &&
        net.food < NUTRIENTS &&
        (net.last === -1 || (integer(net.last) && net.cells[net.last])) &&
        typeof net.active === "boolean",
    );
    const cells = net.cells.filter(Boolean);
    validate(
      cells.length === net.count && cells.filter((cell) => cell.bloom).length === net.sprouts,
    );
    validate(
      cells.every(
        (c) =>
          finite(c.x) &&
          finite(c.y) &&
          integer(c.at) &&
          integer(c.bloom) &&
          (c.parent === -1 || (integer(c.parent) && net.cells[c.parent])),
      ),
    );
  }
  validate(
    Object.hasOwn(modes, d.mode) &&
      integer(d.hero) &&
      heroes[d.hero] &&
      integer(d.charm) &&
      charms[d.charm],
  );
  validate(
    integer(d.tick) &&
      integer(d.level) &&
      d.level > 0 &&
      integer(d.wave) &&
      waves[d.wave] &&
      integer(d.rolls) &&
      integer(d.kills) &&
      integer(d.gold),
  );
  validate(
    finite(d.x) &&
      finite(d.y) &&
      finite(d.hp) &&
      d.hp > 0 &&
      finite(d.xp) &&
      d.xp >= 0 &&
      d.cd &&
      d.damageLog,
  );
  for (const [table, levels] of [
    [catalog, d.l],
    [relics, d.relics],
  ]) {
    validate(
      levels &&
        Object.keys(table).every(
          (id) => integer(levels[id]) && levels[id] <= (table[id].max ?? Infinity),
        ),
    );
  }
  for (const [key, kind] of Object.entries(entityKinds)) {
    validate(
      Array.isArray(d[key]) && d[key].every((o) => o.kind === kind && finite(o.x) && finite(o.y)),
    );
    pools[kind] ??= [];
  }
  for (const e of d.enemies)
    validate(
      e.x >= 0 &&
        e.x < W &&
        e.y >= 0 &&
        e.y < H &&
        integer(e.type) &&
        types[e.type]?.[0] === e.id &&
        finite(e.hp),
    );
  if (version < 3) {
    d.webUntil = 0;
    d.hazards = [];
    d.eliteKills = 0;
    for (const e of d.enemies) prepareEnemy(e);
  }
  validate(integer(d.webUntil) && integer(d.eliteKills) && Array.isArray(d.hazards));
  for (const h of d.hazards)
    validate(
      Object.hasOwn(hazardColors, h.kind) &&
        finite(h.x) &&
        finite(h.y) &&
        integer(h.owner) &&
        integer(h.start) &&
        integer(h.at) &&
        integer(h.expires) &&
        h.start < h.at &&
        h.at <= h.expires &&
        finite(h.damage) &&
        finite(h.inner) &&
        finite(h.radius) &&
        h.radius > h.inner &&
        h.inner >= 0,
    );
  for (const e of d.enemies) {
    validate(
      e.boss === Object.hasOwn(bossPatterns, e.id) &&
        (e.boss ? [1, 2, 3].includes(e.phase) : e.phase === 0),
    );
    validate(
      (e.elite ? Object.hasOwn(affixes, e.affix) : e.affix === "") &&
        (e.cast === "" || Object.hasOwn(casts, e.cast)) &&
        [0, 1, 2, 3].includes(e.castPhase) &&
        integer(e.turn) &&
        integer(e.landing) &&
        integer(e.finishAt) &&
        finite(e.nextSpell),
    );
  }
  for (const b of d.shots) {
    validate(Array.isArray(b.ids));
    b.ids = new Set(b.ids);
  }
  for (const [phase, list, table] of [
    ["draft", d.cards, catalog],
    ["relic", d.reward, relics],
  ]) {
    validate(
      Array.isArray(list) &&
        list.length === (phase === d.state ? 3 : 0) &&
        new Set(list).size === list.length &&
        list.every((id) => Object.hasOwn(table, id)),
    );
  }
  if (version < 4) {
    validate(d.state !== "visit");
    d.trip = freshTrip("forest", (d.uid + d.tick * 997) >>> 0);
  }
  validate(validTrip(d));
  if (version < 5) d.heroState = freshHeroState();
  const h = d.heroState;
  validate(
    h &&
      Object.keys(freshHeroState()).every((k) => integer(h[k])) &&
      h.energy <= fullCharge &&
      h.left <= heroes[d.hero].seconds * 60 &&
      !(h.left && h.energy) &&
      h.counter <= [4, 180, 3, 0, 0][d.hero] &&
      (!h.pending || d.hero === 2 || d.hero === 4),
  );
  if (version < 6) {
    d.growth = readGrowth();
    d.usedBud = false;
    d.defeated = d.queenSlain ? [8] : [];
    d.newFinds = [];
  }
  const ranks = readGrowth(d.growth);
  validate(
    d.growth &&
      talents.every((n) => d.growth[n.id] === ranks[n.id]) &&
      typeof d.usedBud === "boolean" &&
      (!d.usedBud || ranks.rebirth) &&
      Array.isArray(d.defeated) &&
      d.defeated.length <= types.length &&
      d.defeated.every((i) => integer(i) && types[i]) &&
      Array.isArray(d.newFinds) &&
      d.newFinds.length <= collectionList.length &&
      new Set(d.newFinds).size === d.newFinds.length &&
      d.newFinds.every((key) => collectionKeys.has(key)),
  );
  d.growth = ranks;
  if (version < 7) d.trial = null;
  if (version < 8) d.kingScale = 1;
  validate(d.kingScale === 1 || (!d.trial && d.kingScale === modes[d.mode].kingScale));
  d.queenSlain = !!d.queenSlain;
  validate(d.trial === null || validTrial(d));
  const r = new Run(d.hero, d.charm, d.mode);
  for (const k of Object.keys(r)) {
    if (["grid", "rules", "effects"].includes(k)) continue;
    validate(Object.hasOwn(d, k));
    if (typeof r[k] === "number") validate(finite(d[k]));
    r[k] = d[k];
  }
  if (d.trial) r.wantDash = !!d.wantDash;
  validate(r.focus === "" || Object.hasOwn(reactions, r.focus));
  syncFlow(r);
  r.t = r.tick * STEP;
  r.grid.rebuild(r.enemies);
  return r;
}
function readSlot(key = slotKey) {
  checkpointStatus = "";
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      const restored = decodeRun(raw);
      if (!!restored.trial !== (key === trialSlotKey)) throw new Error("存档类型不符");
      if (restored.trial && restored.trial.attempt <= readBoard(restored.trial).count) return null;
      return restored;
    } catch {
      checkpointStatus = "存档损坏，无法继续";
      return null;
    }
  } catch {
    checkpointStatus = "浏览器未开放存储";
    return null;
  }
}
function writeSlot() {
  if (!run || run.sandbox || run.settled) return false;
  const phase = run.state === "stats" ? prevScreen : run.state;
  if (!playable.includes(phase) && phase !== "pause") return false;
  nextCheckpoint = run.tick + 300;
  try {
    if (!run.trial && (discover(save, run) || !persistent)) storeSave();
    localStorage.setItem(
      run.trial ? trialSlotKey : slotKey,
      encodeRun(run, phase === "pause" ? "play" : phase),
    );
    ownsSlot = true;
    checkpointStatus = "";
    slotWarning = !run.trial && !persistent ? "永久进度未保存，请检查本地存储" : "";
    return true;
  } catch {
    checkpointStatus = "存档失败，请检查浏览器存储空间";
    slotWarning = checkpointStatus;
    return false;
  }
}
function clearSlot(key = slotKey) {
  try {
    localStorage.removeItem(key);
  } catch {
    checkpointStatus = "无法清除存档";
  }
}
function refreshContinue() {
  const slot = readSlot();
  const b = $("continue");
  b.disabled = !slot;
  $("menu").classList.toggle("saved", !!slot);
  b.innerHTML = icon(slot ? heroes[slot.hero].icon : "echo") + "<strong>继续游戏</strong><span></span>";
  b.lastElementChild.textContent = slot
    ? regions[slot.trip.region].name.slice(0, 2) +
      " · " +
      slot.rules.name +
      (slot.net ? " · 菌丝" : "") +
      " · Lv." +
      slot.level +
      " · " +
      fmt(slot.t)
    : checkpointStatus || "暂无存档";
}
function saveAndExit() {
  if (writeSlot()) home();
  else {
    let p = modal.querySelector(".saveError");
    if (!p) {
      p = document.createElement("p");
      p.className = "saveError";
      modal.firstElementChild.append(p);
    }
    p.textContent = checkpointStatus + "。当前冒险仍可继续。";
  }
}
function askReplace() {
  panel(
    "replace",
    "开启新游戏？",
    "<p>新游戏将覆盖上次未完成的冒险。<br>已结算的金币、角色和成就都会保留。</p><div class='row'>" +
      button("返回", "cancel") +
      button("覆盖并出发", "replace", "primary") +
      "</div>",
    "cancel",
    true,
  );
}
