"use strict";
// Rules, RNG and leaderboard versions move together. A day is frozen at launch.
const trialRules = {
  daily: {
    name: "每日挑战",
    icon: "starfire",
    goal: "04:00 蛛后登场，10:00 迎战树王。",
    tip: "每日零点换题，同一天可反复挑战。",
  },
  life: {
    name: "一命通关",
    icon: "heart",
    goal: "撑到 10:00，击败树王。",
    tip: "禁用不死之花与新芽，护盾仍可抵伤。",
  },
  speed: {
    name: "极速挑战",
    icon: "dash",
    goal: "02:00 蛛后登场，05:00 迎战树王。",
    tip: "战斗全程双倍速，暂停和选卡不计时。",
  },
  rush: {
    name: "首领连战",
    icon: "king",
    goal: "蛛后 → 树王 → 强化蛛后 → 强化树王",
    tip: "强化孢子开局，每胜一场回血并升级。",
  },
};
const trialIds = Object.keys(trialRules);
const trialSlotKey = "mushrun.trial.v1";
const boardPrefix = "mushrun.ranks.v1.";
const boardKey = (t) => boardPrefix + t.id + (t.day ? "." + t.day : "");
const rankLimit = 5;
const trialSpeed = (id) => (id === "speed" ? 2 : 1);
function trialDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}
function validDay(day) {
  return (
    typeof day === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    trialDay(new Date(day + "T12:00:00")) === day
  );
}
function trialSpec(id, day = trialDay()) {
  if (!trialIds.includes(id) || (id === "daily" && !validDay(day))) throw new Error("未知试炼");
  if (id !== "daily") day = "";
  let seed = 2166136261;
  for (const ch of id + day) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rand = tripRandom(seed);
  const [hero, charm, mode, net, region] = {
    daily: [
      choose([0, 1, 2, 3, 4], rand),
      choose([1, 2, 3, 4], rand),
      rand() < 0.75 ? "normal" : "hard",
      rand() < 0.5,
      choose(regionIds, rand),
    ],
    life: [4, 2, "hard", false, "forest"],
    speed: [1, 4, "normal", false, "cave"],
    rush: [2, 1, "normal", false, "forge"],
  }[id];
  return { id, day, seed, hero, charm, mode, net, region };
}
function trialRun(spec, attempt = 1) {
  const { id, day, seed, hero, charm, mode, net, region } = spec;
  const trial = { id, day, seed, attempt, version: 1, rng: (seed ^ 0x9e3779b9) >>> 0, nextBoss: 0 };
  return new Run(hero, charm, mode, net, region, undefined, trial);
}
function validTrial(d) {
  const t = d.trial;
  if (
    !t ||
    t.version !== 1 ||
    !Number.isSafeInteger(t.attempt) ||
    t.attempt < 1 ||
    t.rng !== t.rng >>> 0 ||
    !Number.isSafeInteger(t.nextBoss) ||
    t.nextBoss < 0
  )
    return false;
  const s = trialSpec(t.id, t.day);
  return (
    t.day === s.day &&
    t.seed === s.seed &&
    d.trip.seed === s.seed &&
    d.hero === s.hero &&
    d.charm === s.charm &&
    d.mode === s.mode &&
    !!d.net === s.net &&
    !growthPoints(d.growth) &&
    d.trip.region === s.region &&
    (s.id !== "life" || (!d.l.revive && !d.cards.includes("revive"))) &&
    Number.isInteger(d.bosses) &&
    d.bosses >= 0 &&
    d.bosses < (s.id === "rush" ? rushWaves.length : 2) &&
    (s.id === "rush" ? t.nextBoss <= d.tick + 240 : t.nextBoss === 0)
  );
}
const rushWaves = [
  [8, 1],
  [9, 0.7],
  [8, 2.5],
  [9, 1.25],
];
function rushDirector(r) {
  if (r.tick < r.trial.nextBoss || r.enemies.some((e) => e.boss && e.hp > 0)) return;
  const [type, scale] = rushWaves[r.bosses];
  const boss = r.spawn(type, false, 320);
  boss.hp = boss.max = Math.round(boss.hp * scale);
  if (r.bosses >= 2) {
    boss.speed *= 1.3;
    boss.dmg *= 1.25;
    r.message("强化首领 · " + boss.name);
  }
}
function rushDefeat(r) {
  if (r.state !== "play") return;
  if (r.bosses === rushWaves.length) {
    r.state = "win";
    sound("up");
    return;
  }
  r.trial.nextBoss = r.tick + 240;
  r.heal(35);
  r.inv = Math.max(r.inv, 2);
  r.xp += r.need;
  r.message("首领击破 · 生命 +35　下一战准备中");
}
function compareScores(a, b) {
  return (
    Number(b.win) - Number(a.win) ||
    (a.win ? a.tick - b.tick : b.bosses - a.bosses || b.tick - a.tick) ||
    b.kills - a.kills ||
    a.attempt - b.attempt
  );
}
function readBoard(t) {
  const raw = localStorage.getItem(boardKey(t));
  if (!raw) return { count: 0, rows: [] };
  const board = JSON.parse(raw);
  if (
    !Number.isSafeInteger(board.count) ||
    board.count < 0 ||
    !Array.isArray(board.rows) ||
    board.rows.length > rankLimit ||
    !board.rows.every(
      (row) =>
        typeof row.win === "boolean" &&
        row.attempt > 0 &&
        row.attempt <= board.count &&
        [row.attempt, row.tick, row.kills, row.bosses].every(
          (n) => Number.isSafeInteger(n) && n >= 0,
        ),
    )
  )
    throw new Error("榜单损坏");
  return board;
}
function recordTrial(r) {
  if (!r.trial || r.sandbox || !["lose", "win"].includes(r.state)) return null;
  const t = r.trial,
    board = readBoard(t);
  // A reloaded checkpoint or a second tab cannot award the same attempt twice.
  if (t.attempt !== board.count + 1) return null;
  const win = r.state === "win",
    first = win && !board.rows.some((row) => row.win);
  const row = { attempt: t.attempt, win, tick: r.tick, kills: r.kills, bosses: r.bosses };
  board.count++;
  board.rows.push(row);
  board.rows.sort(compareScores);
  const rank = board.rows.indexOf(row) + 1;
  board.rows.length = Math.min(rankLimit, board.rows.length);
  localStorage.setItem(boardKey(t), JSON.stringify(board));
  return { rank, first };
}
