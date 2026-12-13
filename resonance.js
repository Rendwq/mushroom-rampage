"use strict";
// 两次独立的神器奖励，不占升级和进化卡位。
const artifacts = [
  ["prism", "万花棱镜", 3, 1, "每轮多射出 2 枚孢子，单枚基础伤害降低 25%。", "prism", 1],
  ["pact", "赤月之契", 3, 1, "全部伤害提高 45%，生命上限降低 30%。", "pact", 1],
  ["clockwork", "逆时摆钟", 3, 1, "攻击速度提高 45%，冲刺冷却延长 1 秒。", "clockwork", 1],
  ["moon", "重力星环", 3, 1, "范围倍率提高 45%，移动速度降低 15%。", "moon", 1],
  [
    "fangs",
    "枯荣之眼",
    3,
    1,
    "暴击率增加 35 个百分点，失去每秒自动回复。拾取与击杀回血仍有效。",
    "fangs",
    1,
  ],
  ["hive", "共生王冠", 3, 1, "永久召来 3 只小菇，普通孢子的射击间隔延长 50%。", "hive", 1],
];
register(artifacts, "神器");
const artifactLevels = [6, 16];
const artifactOffer = (r) => catalog[r.cards[0]]?.group === "神器";
function offerArtifact(r) {
  const i = artifactLevels.indexOf(r.level);
  if (i < 0 || r.sandbox) return false;
  r.cards = artifacts.slice(i * 3, i * 3 + 3).map((row) => row[0]);
  r.state = "draft";
  return true;
}

const reactions = {
  flashfire: {
    name: "毒焰爆燃",
    bonus: "爆炸半径增至 176",
    pair: ["fire", "gas"],
    icon: "fire",
    color: "#ff9954",
    desc: "引爆毒雾，半径 116 内造成 46 点伤害。",
  },
  thunder: {
    name: "霜雷传导",
    bonus: "额外传导 4 个目标",
    pair: ["ice", "bolt"],
    icon: "bolt",
    color: "#81e7ff",
    desc: "霜晶放电，目标和附近 4 个敌人各受 28 点伤害。",
  },
  rupture: {
    name: "冷热骤裂",
    bonus: "单体伤害翻倍",
    pair: ["fire", "ice"],
    icon: "ice",
    color: "#f8d0ff",
    desc: "重击单体 72 点，周围敌人减速 70% 持续 1.5 秒。",
  },
  spark: {
    name: "灵菇引雷",
    bonus: "再召唤 2 只小菇",
    pair: ["ally", "bolt"],
    icon: "hero",
    color: "#ffdc6c",
    desc: "小菇引下雷击，目标及附近 2 个敌人各受 38 点伤害。",
  },
};
function syncFlow(r) {
  const active = (id) => reactions[id].pair.every((k) => r.l[k]);
  if (!r.focus || !active(r.focus)) r.focus = Object.keys(reactions).find(active) || "";
}
const damageNames = { ...reactions, mycelium: { name: "菌丝网络", icon: "colony" } };
const elementPairs = {};
for (const [
  id,
  {
    pair: [a, b],
  },
] of Object.entries(reactions)) {
  (elementPairs[a] ??= []).push([b, id]);
  (elementPairs[b] ??= []).push([a, id]);
}
// Only direct elemental hits leave marks. Secondary damage cannot recursively generate reactions.
function markElement(r, e, element) {
  const pairs = elementPairs[element];
  if (!pairs || !r.l[element]) return;
  const marks = (e.marks ??= {});
  marks[element] = r.tick + 120;
  for (const [other, id] of pairs) {
    if (!r.l[other] || !(marks[other] > r.tick) || marks[id] > r.tick) continue;
    marks[id] = r.tick + 90;
    const c = reactions[id];
    r.combos[id] = (r.combos[id] || 0) + 1;
    if ((r.cd[id] ?? -1) <= r.t) {
      r.cd[id] = r.t + 0.4;
      r.effect("num", { x: e.x - 22, y: e.y - e.r - 14 }, c.color, 0.85, 20, c.name, 0, -52);
      r.burst(e, c.color, 6);
    }
    if (id === "flashfire") r.area(e, r.focus === id ? 176 : 116, 46, c.color, id);
    else if (id === "rupture") {
      r.hit(e, r.focus === id ? 144 : 72, false, id);
      r.ring(e, 105, c.color);
      r.grid.near(e, 105, (enemy) => r.slow(enemy, 0.7, 1.5));
    } else {
      const dmg = id === "spark" ? 38 : 28;
      r.hit(e, dmg, false, id);
      r.chain(e, id === "spark" ? 2 : r.focus === id ? 8 : 4, dmg, 310, id);
    }
  }
}

const NUTRIENTS = 10;
const ROOT_SIZE = 50,
  ROOT_COLS = W / ROOT_SIZE,
  ROOT_COUNT = ROOT_COLS * (H / ROOT_SIZE);
function newColony() {
  return { cells: [], last: -1, food: 0, sprouts: 0, count: 0, active: false };
}
function cellIndex(p) {
  return Math.floor(p.x / ROOT_SIZE) + Math.floor(p.y / ROOT_SIZE) * ROOT_COLS;
}
function plant(r, i, parent) {
  const net = r.net;
  if (net.cells[i]) return net.cells[i];
  net.count++;
  const x = (i % ROOT_COLS) * ROOT_SIZE + 16 + ((i * 47) % 19);
  const y = Math.floor(i / ROOT_COLS) * ROOT_SIZE + 16 + ((i * 67) % 19);
  return (net.cells[i] = { x, y, parent, at: r.tick, bloom: 0 });
}
function nourish(r) {
  const n = r.net;
  if (++n.food < NUTRIENTS) return;
  n.food = 0;
  if (n.sprouts === ROOT_COUNT) return;
  const start = cellIndex(r);
  plant(r, start, n.last);
  // Grow outwards from the player. Each new cap must touch the existing network.
  const queue = [start],
    seen = new Set(queue);
  for (let i = 0; i < queue.length; i++) {
    const index = queue[i],
      cell = n.cells[index];
    if (!cell.bloom) {
      cell.bloom = r.tick + 1;
      n.sprouts++;
      r.ring(cell, 40, "#a7ffb4");
      r.burst(cell, "#81ffcc", 7);
      return;
    }
    for (let j = 0; j < 4; j++) {
      const next = index + [1, ROOT_COLS, -1, -ROOT_COLS][(j + n.sprouts) % 4];
      if (
        next < 0 ||
        next >= ROOT_COUNT ||
        Math.abs((next % ROOT_COLS) - (index % ROOT_COLS)) > 1 ||
        seen.has(next)
      )
        continue;
      seen.add(next);
      queue.push(next);
      if (!n.cells[next]) plant(r, next, index);
    }
  }
}
function colonyStep(r) {
  const n = r.net,
    i = cellIndex(r);
  const root = plant(r, i, n.last);
  n.last = i;
  n.active = r.tick - root.at >= 90 || !!root.bloom;
  if (r.tick % 30) return;
  if (r.l.fire)
    for (const e of r.enemies)
      if (e.hp > 0 && e.burnUntil >= r.tick) {
        r.hit(e, 2 + r.l.fire, false, "mycelium");
        r.effect("bit", e, "#ff9537", 0.35, 5, "", 4, -68);
      }
  if (r.tick % 60) return;
  // Sample occupied cells, keeping pulse work proportional to the number of monsters.
  let arcs = 0;
  for (const e of r.enemies) {
    const cell = n.cells[cellIndex(e)];
    if (e.hp <= 0 || !cell || (!cell.bloom && r.tick - cell.at < 90)) continue;
    r.hit(e, cell.bloom ? 15 : 5, false, "mycelium");
    if (r.l.fire && e.hp > 0) {
      e.burnUntil = r.tick + 90;
      r.hit(e, 3 + r.l.fire, false, "mycelium");
      markElement(r, e, "fire");
    }
    if (r.l.gas && e.hp > 0) {
      e.poison = 1;
      e.infectionUntil = r.tick + 120;
      r.slow(e, 0.35, 1.1);
      r.hit(e, 3 + 2 * r.l.gas, false, "mycelium");
      markElement(r, e, "gas");
    }
    if (r.l.bolt && e.hp > 0 && arcs++ < 3) {
      r.effect("arc", cell, "#8ffbff", 0.19, 0, "", e.x, e.y);
      r.hit(e, 10 + 3 * r.l.bolt, false, "mycelium");
      markElement(r, e, "bolt");
      r.chain(e, 2, 10 + 3 * r.l.bolt, 200, "mycelium");
    }
  }
}
