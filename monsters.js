"use strict";
// Keep the V0.3/V0.4 numeric IDs stable. Only these two enemies are bosses.
const bossPatterns = {
  queen: [
    ["web", "needles"],
    ["brood", "web", "needles"],
    ["web", "brood", "needles"],
  ],
  king: [
    ["roots", "hollow"],
    ["hollow", "seeds", "roots"],
    ["roots", "seeds", "hollow"],
  ],
};
const stageNames = ["初醒", "蜕变", "狂暴"];
const casts = {
  web: ["缚足蛛网", "离开紫圈", 64],
  needles: ["毒针扇舞", "绕到侧面", 48],
  brood: ["蛛巢孵化", "远离卵囊", 68],
  roots: ["荆棘追猎", "横向离开刺列", 59],
  hollow: ["枯木震荡", "内圈安全", 79],
  seeds: ["飞叶风暴", "穿过间隙", 54],
  pit: ["地底突袭", "离开黄圈", 61],
  pollen: ["腐花喷发", "离开花心", 76],
  stormbolt: ["落雷", "离开蓝圈", 65],
  burst: ["余烬", "远离爆心", 63],
};
const affixes = {
  shell: {
    name: "铁甲",
    tone: "#7ed9ff",
    icon: "armor",
    desc: "生命超过一半时，承受的伤害降低 40%。",
    tip: "持续攻击至半血，蓝色护甲就会破裂。",
  },
  swift: {
    name: "疾行",
    tone: "#88ffb3",
    icon: "boots",
    desc: "移动速度提高 42%，会快速拉近距离。",
    tip: "留好冲刺，借助冰霜光环或菌落减速。",
  },
  thunderous: {
    name: "唤雷",
    tone: "#d5acff",
    icon: "bolt",
    desc: "每隔 4 秒在你脚下召唤一次落雷。",
    tip: "雷圈锁定后立即离开。提前击倒精英能打断施法。",
  },
  volatile: {
    name: "余烬",
    tone: "#ff9b59",
    icon: "fire",
    desc: "倒下后留下爆心，约 1 秒后爆炸。",
    tip: "先离开橙色区域，等爆炸结束再回来捡宝箱。",
  },
};
const hazardColors = {
  web: "#f4a2ff",
  brood: "#ffa0c8",
  roots: "#ff805c",
  hollow: "#ffbf62",
  pit: "#ffe98c",
  pollen: "#ff767c",
  stormbolt: "#92ddff",
  burst: "#ff9851",
};
function prepareEnemy(e, affix = "", rng = Math.random) {
  e.affix = e.elite ? affix || choose(Object.keys(affixes), rng) : "";
  e.phase = e.boss ? 1 : 0;
  e.cast = "";
  e.finishAt = e.turn = e.landing = e.castPhase = 0;
  e.nextSpell = 1.25;
  if (e.boss) e.cd = 0.55;
}
function markDanger(r, e, kind, x, y, radius, delay = casts[kind][2], inner = 0) {
  const h = {
    kind,
    x,
    y,
    radius,
    inner,
    owner: e.uid,
    start: r.tick,
    at: r.tick + delay,
    damage: e.dmg * (e.boss ? 1 : 0.85),
    expires: r.tick + delay + (kind === "web" ? 150 : 0),
  };
  r.hazards.push(h);
  return h;
}
function endEnemySpells(r, e) {
  if (e.boss || e.elite || e.type === 10 || e.type === 12)
    r.hazards = r.hazards.filter((h) => h.owner !== e.uid);
  if (e.affix === "volatile") markDanger(r, e, "burst", e.x, e.y, 117);
  if (e.elite) r.eliteKills++;
}
function resolveHazards(r) {
  if (!r.hazards.length) return;
  let keep = 0;
  for (const h of r.hazards) {
    const d = distance2(r, h),
      inside = d <= h.radius ** 2 && d >= h.inner ** 2;
    if (h.at === r.tick) {
      if (inside) r.hurtBy(h.damage);
      if (h.kind === "brood" && r.enemies.length < 280) {
        const child = r.spawn(6);
        child.x = h.x;
        child.y = h.y;
      }
      const tone = hazardColors[h.kind];
      r.effect("impact", h, tone, 0.3, h.radius, h.kind, h.inner);
      r.burst(h, tone, 7);
    }
    if (h.kind === "web" && r.tick >= h.at && inside && r.dash <= 0) r.webUntil = r.tick + 9;
    if (h.expires > r.tick) r.hazards[keep++] = h;
  }
  r.hazards.length = keep;
}
// Lock projectile count and angles from the first warning frame through release.
function volleyAngles(e) {
  const fan = e.cast === "needles",
    count = (fan ? 3 : 8) + e.castPhase * 2;
  return Array.from(
    { length: count },
    (_, i) => e.ax + (fan ? (i - (count - 1) / 2) * 0.245 : (i * TAU) / count),
  );
}
function openCast(r, e) {
  const pattern = bossPatterns[e.id][e.phase - 1];
  const kind = (e.cast = pattern[e.turn++ % pattern.length]),
    duration = casts[kind][2] - (e.phase === 3 ? 8 : 0);
  e.castPhase = e.phase;
  e.finishAt = r.tick + duration;
  const a = (e.ax = Math.atan2(r.y - e.y, r.x - e.x));
  const place = (k, x, y, rad, offset = 0, inner = 0) =>
    markDanger(r, e, k, clamp(x, 40, W - 40), clamp(y, 40, H - 40), rad, duration + offset, inner);
  if (kind === "web") {
    place(kind, r.x, r.y, 82);
    if (e.phase >= 2)
      for (const sign of [-1, 1])
        place(kind, r.x + sign * 151 * Math.sin(a), r.y - sign * 151 * Math.cos(a), 62);
  } else if (kind === "brood") {
    for (let i = 0; i < e.phase + 1; i++) {
      const theta = a + (TAU * i) / (e.phase + 1);
      place(kind, r.x + Math.cos(theta) * 152, r.y + Math.sin(theta) * 152, 51);
    }
  } else if (kind === "roots") {
    const count = e.phase + 2;
    for (let i = 0; i < count; i++) {
      const dist = (i - 1) * 104;
      place(kind, r.x + Math.cos(a) * dist, r.y + Math.sin(a) * dist, 68, i * 9);
    }
  } else if (kind === "hollow") {
    // Attack is centered on the player's position when the cast begins.
    place(kind, r.x, r.y, 235, 0, 91);
    if (e.phase === 3) place("roots", r.x, r.y, 55, 44);
  }
}
function bossMotion(r, e, d) {
  const phase = e.hp <= 0.3 * e.max ? 3 : e.hp <= 0.65 * e.max ? 2 : 1;
  if (phase > e.phase) {
    e.phase = phase;
    e.turn = 0;
    e.cd = 0.2;
    r.ring(e, 100, "#ffc470");
    r.message(e.name + " · " + stageNames[phase - 1]);
  }
  if (e.cast) {
    if (r.tick < e.finishAt) return 0;
    if (e.cast === "needles" || e.cast === "seeds") {
      const fan = e.cast === "needles";
      for (const a of volleyAngles(e))
        r.shoot(e, a, fan ? 268 : 208, e.dmg * 0.8, "enemy", fan ? 7 : 8);
    }
    e.cast = "";
    e.cd = [1.65, 1.12, 0.62][e.phase - 1];
  } else if (e.cd <= 0 && d < 730) openCast(r, e);
  return e.cast ? 0 : e.speed * (d > 510 ? 2.35 : 1 + 0.18 * (e.phase - 1));
}
function monsterMotion(r, e, d) {
  if (e.affix === "thunderous" && (e.nextSpell -= STEP) <= 0 && d < 540) {
    markDanger(r, e, "stormbolt", r.x, r.y, 71);
    e.nextSpell = 4;
  }
  if (e.boss) return bossMotion(r, e, d);
  if (e.type === 10) {
    if (e.cd <= 0 && d < 520 && r.hazards.filter((h) => h.kind === "pollen").length < 2) {
      markDanger(r, e, "pollen", r.x, r.y, 78);
      e.cd = 4.6;
    }
    if (d < 325) return 0;
  }
  if (e.type === 11 && e.cd <= 0) {
    let count = 0;
    r.grid.near(e, 148, (target) => {
      if (target === e || target.boss || target.hp >= target.max || count >= 4) return;
      count++;
      target.hp = Math.min(target.max, target.hp + target.max * 0.12);
      r.effect("arc", e, "#95ff98", 0.28, 0, "", target.x, target.y);
    });
    if (count) r.ring(e, 148, "#b0ff7e");
    e.cd = 2.8;
  }
  if (e.type === 12) {
    if (e.landing) {
      if (r.tick < e.landing) return 0;
      e.x = e.ax;
      e.y = e.ay;
      e.landing = 0;
      e.cd = 5;
      return 0;
    }
    if (e.cd <= 0 && d > 155 && d < 500 && !r.hazards.some((h) => h.kind === "pit")) {
      e.ax = r.x;
      e.ay = r.y;
      e.landing = markDanger(r, e, "pit", r.x, r.y, 59).at;
      return 0;
    }
  }
  return e.speed;
}
