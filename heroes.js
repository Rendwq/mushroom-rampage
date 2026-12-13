"use strict";
// 英雄序号同时用于永久解锁与战局快照，新英雄只追加。
const heroes = [
  {
    name: "红帽菇",
    role: "爆发",
    price: 0,
    hp: 120,
    desc: "生命上限 +20",
    icon: "hero",
    start: "spore",
    color: "#ff9972",
    art: "fire",
    talent: "爆裂菌种",
    skill: "赤焰盛放",
    seconds: 4,
    passive: "每 5 轮射击，正中孢子首次命中时炸开，额外造成 150% 孢子伤害。",
    active: "每半秒释放一次火环，清除圈内敌弹，造成 200% 孢子伤害。每级火焰孢子再加 10 点。",
    picks: ["spore", "fire", "bomb"],
  },
  {
    name: "薄荷菇",
    role: "游击",
    price: 100,
    hp: 100,
    desc: "移速 +10% · 自带旋转叶片",
    icon: "mint",
    start: "leaf",
    color: "#74f4c9",
    art: "leaf",
    talent: "踏风",
    skill: "风暴之眼",
    seconds: 6,
    passive: "冲刺后额外获得 2 片旋转叶片，持续 3 秒。再次冲刺刷新时间。",
    active: "移速再提升 25%，每半秒切割周围敌人并减速 50%。基础伤害 24，每级旋转叶片 +8。",
    picks: ["leaf", "boots", "haste"],
  },
  {
    name: "星夜菇",
    role: "雷击",
    price: 220,
    hp: 100,
    desc: "暴击率 +10% · 自带闪电果实",
    icon: "star",
    start: "bolt",
    color: "#d8a1ff",
    art: "bolt",
    talent: "星火",
    skill: "群星坠落",
    seconds: 5,
    passive: "每 4 次暴击召来一道连锁雷，最多命中 3 个目标。天赋和大招暴击不计数。",
    active: "每半秒落下一颗星，优先轰击附近的首领和精英。基础伤害 60，每 1% 暴击率 +2。",
    picks: ["bolt", "crit", "crystal"],
  },
  {
    name: "蜜铃菇",
    role: "召唤",
    price: 280,
    hp: 95,
    desc: "初始生命 95 · 自带召唤小菇",
    icon: "honey",
    start: "ally",
    color: "#ffd060",
    art: "bell",
    talent: "共生花园",
    skill: "金铃集结",
    seconds: 8,
    passive: "额外召唤 1 位伙伴。三种推荐卡的总等级每提高 3 级，再增加 1 位。",
    active: "召来 5 位金铃伙伴。所有小菇伙伴的射击间隔减半，立刻发动新一轮齐射。",
    picks: ["ally", "life", "seed"],
  },
  {
    name: "磐岩菇",
    role: "守卫",
    price: 320,
    hp: 140,
    desc: "生命上限 +40 · 自带橡木甲",
    icon: "rock",
    start: "armor",
    color: "#8cdcff",
    art: "armor",
    talent: "岩甲反震",
    skill: "山岳壁垒",
    seconds: 5,
    passive: "损失生命或消耗护盾时，震击附近敌人，造成生命上限 50% 的基础伤害。",
    active: "免疫伤害并保留护盾。每秒引发一次地震，基础伤害等于生命上限的 80%。",
    picks: ["armor", "life", "guard"],
  },
];

const fullCharge = 6000;
function freshHeroState() {
  return { energy: 3600, left: 0, casts: 0, counter: 0, pending: 0 };
}
function chargeHero(r, n) {
  const h = r.heroState;
  if (!h.left) h.energy = Math.min(fullCharge, h.energy + n);
}
function castUltimate(r) {
  const h = r.heroState,
    hero = heroes[r.hero];
  if (r.state !== "play" || h.left || h.energy < fullCharge) return false;
  h.energy = 0;
  h.left = hero.seconds * 60;
  h.casts++;
  if (r.hero === 3) r.cd.ally = 0;
  r.ring(r, 94, hero.color);
  r.burst(r, hero.color, 18);
  r.message(hero.name + " · " + hero.skill);
  sound("dash");
  return true;
}
function gardenBonus(r) {
  return 1 + Math.floor((r.l.ally + r.l.life + r.l.seed) / 3);
}
function heroRadius(r) {
  return [245, 192, 106, 105, 230][r.hero] * (r.hero === 3 ? 1 : r.size);
}
function starTarget(r) {
  let target,
    best = Infinity;
  for (const e of r.enemies) {
    if (e.hp <= 0) continue;
    const d = distance2(r, e);
    if (d > 760 ** 2) continue;
    const score = d - (e.boss ? 2 : e.elite ? 1 : 0) * 760 ** 2;
    if (score < best) {
      target = e;
      best = score;
    }
  }
  return target;
}
// 先完成本帧的空间索引，再结算反震和连锁雷，避免在命中回调中递归。
function heroStep(r) {
  const h = r.heroState,
    color = heroes[r.hero].color;
  chargeHero(r, 2);
  if (h.pending) {
    if (r.hero === 2) r.chain(r, 3, 25 + 5 * r.l.bolt, 680, "talent");
    if (r.hero === 4) r.area(r, 165 * r.size, r.maxHP * 0.5, color, "talent");
    h.pending--;
  }
  if (!h.left || h.left % 30) return;
  const radius = heroRadius(r);
  switch (r.hero) {
    case 0:
      for (const b of r.shots) if (b.type === "enemy" && distance2(b, r) <= radius ** 2) b.life = 0;
      r.area(r, radius, 2 * r.sporeBase + 10 * r.l.fire, color, "ultimate");
      break;
    case 1:
      r.grid.near(r, radius, (e) => r.slow(e, 0.5, 0.6));
      r.area(r, radius, 24 + 8 * r.l.leaf, color, "ultimate");
      break;
    case 2: {
      const e = starTarget(r);
      if (!e) break;
      r.effect("arc", { x: e.x - 85, y: e.y - 550 }, color, 0.24, 0, "", e.x, e.y);
      r.burst(e, color, 9);
      r.area(e, radius, 60 + 200 * r.crit, color, "ultimate");
      break;
    }
    case 4:
      if (h.left % 60 === 0) r.area(r, radius, r.maxHP * 0.8, color, "ultimate");
      break;
  }
}
