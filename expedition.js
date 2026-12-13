"use strict";
const regions = {
  forest: {
    name: "青苔森林",
    icon: "leaf",
    tone: "#a7ed86",
    tag: "林间寻宝",
    desc: "平坦开阔，适合自由探索。",
  },
  cave: {
    name: "月辉晶窟",
    icon: "geode",
    tone: "#7ae9ff",
    tag: "晶泉守护",
    desc: "晶泉提供 3 秒无敌，14 秒回充。",
  },
  forge: {
    name: "熔火遗城",
    icon: "furnace",
    tone: "#ffad67",
    tag: "熔炉过载",
    desc: "炉内伤害 +35%，每 8 秒喷发。",
  },
};
const regionIds = Object.keys(regions);
const landmarks = {
  trader: { name: "星砂商人", icon: "trader", color: "#ffd06a", hint: "消耗星砂购买补给、强化或遗物" },
  cache: { name: "遗落宝匣", icon: "chest", color: "#85f5b5", hint: "取得 10 星砂，恢复 20 生命" },
  story: { name: "林野奇遇", icon: "relicStone", color: "#e1adff", hint: "选择一项交易，也可以放弃" },
  gate: { name: "双生传送门", icon: "portal", color: "#7ce4ff", hint: "穿过传送门前往地图另一端" },
};
// title, encounter, two [caption, icon, cost, reward, operation, amount].
const stories = [
  [
    "饥饿的石像",
    "石像张开手掌，掌心浮现一枚金色孢子。",
    [
      ["献出生命", "power", -24, "全部伤害 +20%", "force", 2],
      ["取走供品", "sand", 0, "获得 9 星砂", "sand", 9],
    ],
  ],
  [
    "停摆的时钟",
    "一只怀表卡在树根间，拨动指针或许能换回失去的时间。",
    [
      ["拨快指针", "bell", 12, "攻击频率 +15%", "quick", 3],
      ["拆下发条", "echo", 0, "升级刷新 +1 次", "roll", 1],
    ],
  ],
  [
    "泉水的回声",
    "泉眼中映出两种未来。你只能带走其中一份。",
    [
      ["灌溉菌盖", "heart", 8, "生命上限 +30，回复 30", "vital", 3],
      ["饮下泉水", "drop", 0, "回复 40 生命", "heal", 40],
    ],
  ],
  [
    "流星许愿井",
    "井底有一道微弱的光，正回应着你的心跳。",
    [
      ["摘下流星", "starfire", -30, "流星砂遗物 +1 层", "starfire", 1],
      ["打捞星屑", "sand", 0, "获得 12 星砂", "sand", 12],
    ],
  ],
  [
    "长眠的旅人",
    "旅人将一页旧地图和一袋种子留在了路边。",
    [
      ["解读地图", "compass", 6, "揭示全部地点，刷新 +2 次", "reveal", 2],
      ["播下种子", "bell", 0, "攻击频率 +5%", "quick", 1],
    ],
  ],
  [
    "月牙赌约",
    "一只银狐叼着月牙石，等你开出价码。",
    [
      ["缔结契约", "fang", 18, "月牙石遗物 +1 层", "fang", 1],
      ["接受祝福", "power", 0, "全部伤害 +10%", "force", 1],
    ],
  ],
];
const wares = {
  heal: ["甘露瓶", "heart", 5, "回复 45 生命", 45],
  roll: ["重抽券", "echo", 7, "升级刷新 +2 次", 2],
  force: ["野性力量", "power", 12, "全部伤害 +10%", 1],
  quick: ["轻快节拍", "bell", 12, "攻击频率 +10%", 2],
  vital: ["茁壮成长", "heart", 10, "生命上限 +20，回复 20", 2],
};
for (const [id, c] of Object.entries(relics)) wares[id] = [c.name, c.icon, 22, c.desc, 1];
let tripCounter = 0;
function tripRandom(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function freshTrip(region = "forest", seed = (Date.now() + ++tripCounter) >>> 0) {
  const rand = tripRandom(seed),
    take = (a) => a.splice(Math.floor(rand() * a.length), 1)[0];
  const nodes = [],
    fields = [],
    slots = [],
    events = stories.map((_, i) => i),
    treasure = Object.keys(relics);
  let traderNo = 0;
  const gates = rand() < 0.5 ? [0, 14] : [4, 10];
  const traders = take([
    [6, 8],
    [2, 12],
    [6, 12],
    [2, 8],
    [6, 2],
    [8, 12],
  ]);
  const firstWare = rand() < 0.5 ? ["roll", "heal"] : ["heal", "roll"];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      if (i === 2 && j === 1) continue;
      const k = j * 5 + i;
      const node = {
        x: 320 + i * 640 + Math.round(rand() * 200 - 100),
        y: 300 + j * 600 + Math.round(rand() * 180 - 90),
        kind: "cache",
        seen: false,
        done: false,
      };
      nodes.push(node);
      if (traders.includes(k)) {
        node.kind = "trader";
        node.seen = true;
        node.stock = [firstWare[traderNo++], take(["force", "quick", "vital"]), take(treasure)];
        node.sold = [false, false, false];
      } else if (gates.includes(k)) {
        node.kind = "gate";
        node.seen = true;
      } else slots.push(node);
    }
  while (events.length) {
    const n = take(slots);
    n.kind = "story";
    n.story = take(events);
  }
  if (region !== "forest")
    for (const y of [600, 1200])
      for (const x of [640, 1280, 1920, 2560]) {
        fields.push({
          x: x + Math.round(rand() * 120 - 60),
          y: y + Math.round(rand() * 120 - 60),
          ready: 0,
        });
      }
  return {
    region,
    seed,
    nodes,
    fields,
    gateReady: 0,
    sand: 12,
    visiting: -1,
    tracking: -1,
    purchases: 0,
    completed: 0,
    opened: 0,
    cycle: 0,
  };
}
function validTrip(r) {
  const t = r.trip;
  const index = (k) => Number.isSafeInteger(k) && k >= -1 && k < 14;
  const natural = (v) => Number.isSafeInteger(v) && v >= 0;
  const located = (p) =>
    p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x > 0 && p.x < W && p.y > 0 && p.y < H;
  if (
    !t ||
    !regionIds.includes(t.region) ||
    ![t.seed, t.sand, t.gateReady, t.purchases, t.completed, t.opened, t.cycle].every(natural) ||
    !index(t.visiting) ||
    !index(t.tracking) ||
    !Array.isArray(t.nodes) ||
    t.nodes.length !== 14 ||
    !Array.isArray(t.fields) ||
    t.fields.length !== (t.region === "forest" ? 0 : 8) ||
    !t.fields.every((p) => located(p) && natural(p.ready))
  )
    return false;
  // Check persisted values directly so future layout changes do not invalidate saved adventures.
  if (
    !t.nodes.every((n) => {
      return (
        located(n) &&
        Object.hasOwn(landmarks, n.kind) &&
        (n.kind !== "story" || (natural(n.story) && n.story < stories.length)) &&
        typeof n.done === "boolean" &&
        typeof n.seen === "boolean" &&
        (n.kind !== "trader" ||
          (Array.isArray(n.stock) &&
            n.stock.length === 3 &&
            n.stock.every((id) => Object.hasOwn(wares, id)) &&
            Array.isArray(n.sold) &&
            n.sold.length === 3 &&
            n.sold.every((b) => typeof b === "boolean")))
      );
    })
  )
    return false;
  for (const [kind, count] of Object.entries({ gate: 2, story: 6, trader: 2, cache: 4 }))
    if (t.nodes.filter((n) => n.kind === kind).length !== count) return false;
  const visit = t.nodes[t.visiting];
  return r.state === "visit"
    ? visit &&
        !visit.done &&
        ["story", "trader"].includes(visit.kind) &&
        distance2(visit, r) <= 100 ** 2
    : t.visiting === -1;
}
const FIELD_RADIUS = 116;
const inField = (r) => r.trip.fields.find((f) => distance2(f, r) <= FIELD_RADIUS ** 2);
const nearbyNode = (r) => r.trip.nodes.findIndex((n) => !n.done && distance2(r, n) <= 100 ** 2);
function tripStep(r) {
  const t = r.trip;
  if (r.tick % 12 === 0) {
    for (const n of t.nodes)
      if (!n.seen && distance2(n, r) < 425 ** 2) {
        n.seen = true;
        if (r.until < r.t && !r.enemies.some((e) => e.boss))
          r.message("发现 · " + (n.kind === "story" ? stories[n.story][0] : landmarks[n.kind].name));
      }
    // Merchants restock on each new endless round after the first.
    if (r.round >= 2 && t.cycle !== r.round) {
      t.cycle = r.round;
      for (const n of t.nodes)
        if (n.kind === "trader") {
          n.sold.fill(false);
          n.done = false;
        }
      r.message("新一轮开始 · 商人已补货");
    }
  }
  if (t.region === "forest") return;
  const field = inField(r);
  if (t.region === "cave" && field && r.tick >= field.ready) {
    field.ready = r.tick + 840;
    r.inv = Math.max(r.inv, 3);
    r.ring(field, FIELD_RADIUS, "#80f6ff");
    r.message("月辉晶泉 · 无敌 " + 3 / r.clockRate + " 秒");
  }
  if (t.region === "forge" && r.tick % 480 === 0) {
    for (const f of t.fields)
      if (distance2(r, f) < 950 ** 2) {
        r.ring(f, FIELD_RADIUS, "#ff6838");
        r.burst(f, "#ffad47", 14);
      }
    if (field) r.hurtBy(24 * r.rules.damage);
  }
}
function travelTo(r, n) {
  r.x = n.x;
  r.y = n.y + 60;
  r.inv = Math.max(0.85, r.inv);
  r.dash = 0;
  r.wantDash = false;
  n.seen = true;
  // Start a separate mycelium trail instead of drawing a strand across the world.
  if (r.net) {
    r.net.last = -1;
    r.net.active = false;
  }
}
function openNode(r) {
  if (r.state !== "play") return;
  const t = r.trip,
    i = nearbyNode(r),
    n = t.nodes[i];
  if (!n) return;
  if (n.kind === "gate" && t.gateReady > r.tick) return;
  n.seen = true;
  if (t.tracking === i) t.tracking = -1;
  if (n.kind === "cache") {
    t.sand += 10;
    t.opened++;
    r.heal(20);
    n.done = true;
    r.message("宝匣 · 星砂 +10　恢复 20 生命");
    r.burst(n, "#ffc547", 13);
  } else if (n.kind === "gate") {
    const other = t.nodes.find((m) => m.kind === "gate" && m !== n);
    t.gateReady = r.tick + 180;
    travelTo(r, other);
    r.ring(r, 88, "#74eeff");
    r.message("双生传送门 · 已抵达彼端");
  } else {
    t.visiting = i;
    r.state = "visit";
  }
  sound("select");
}
function closeNode(r) {
  r.trip.visiting = -1;
  r.state = "play";
}
function grantTrip(r, id, count) {
  if (id === "sand") r.trip.sand += count;
  else if (id === "heal") r.heal(count);
  else if (id === "roll" || id === "reveal") {
    r.rolls += count;
    if (id === "reveal") for (const n of r.trip.nodes) n.seen = true;
  } else if (relics[id]) r.grantRelic(id);
  else {
    r.l[id] += count;
    if (id === "vital") r.heal(10 * count);
  }
  r.revision++;
}
function visitChoices(r) {
  const n = r.trip.nodes[r.trip.visiting];
  if (!n || n.done) return [];
  if (n.kind === "trader")
    return n.stock.map((id, i) => {
      const [name, icon, price, text, count] = wares[id];
      return { name, icon, price, text, count, id, sold: n.sold[i], blood: 0 };
    });
  return stories[n.story][2].map(([name, icon, fee, text, id, count]) => ({
    name,
    icon,
    price: Math.max(0, fee),
    blood: Math.max(0, -fee),
    text,
    id,
    count,
  }));
}
function blockedChoice(r, c) {
  if (c.sold) return "已售出";
  if (c.price > r.trip.sand) return "星砂不足";
  if (c.blood >= r.hp) return "生命不足";
  if (c.id === "heal" && r.hp >= r.maxHP) return "生命已满";
  return "";
}
function takeVisit(r, i) {
  if (r.state !== "visit") return false;
  const t = r.trip,
    n = t.nodes[t.visiting],
    c = visitChoices(r)[i];
  if (!c || blockedChoice(r, c)) return false;
  t.sand -= c.price;
  r.hp -= c.blood;
  grantTrip(r, c.id, c.count);
  if (n.kind === "trader") {
    n.sold[i] = true;
    t.purchases++;
    n.done = n.sold.every(Boolean);
  } else {
    n.done = true;
    t.completed++;
  }
  if (n.done) closeNode(r);
  r.message(c.name + " · " + (relics[c.id] ? "遗物 +1 层" : c.text));
  sound("select");
  return true;
}
