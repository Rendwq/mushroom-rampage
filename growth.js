"use strict";
// 数组顺序为根、左右分支、树冠。存档只记稳定的节点 ID 和等级。
const groves = [
  {
    name: "战斗",
    tone: "#ff996f",
    buds: [
      ["might", "赤焰", "power", [40, 70, 100], "全部伤害", "%", 4],
      ["keen", "鹰眼", "eye", [70, 110], "暴击率", "%", 3],
      ["rhythm", "疾奏", "bell", [70, 110], "自动攻击速度", "%", 5],
      ["awaken", "朝阳", "sun", [180], "开局能量", "%", 40, "满能量开局，进入战斗即可按 Q 释放大招。"],
    ],
  },
  {
    name: "生存",
    tone: "#90eea3",
    buds: [
      ["bark", "厚皮", "heart", [40, 70, 100], "基础生命上限", "", 8],
      ["stride", "轻步", "boots", [70, 110], "移动速度", "%", 4],
      ["dew", "晨露", "drop", [70, 110], "每秒恢复生命", "", 0.3, "枯荣之眼会停用自动回复。"],
      [
        "rebirth",
        "新芽",
        "flower",
        [180],
        "每局额外复生",
        " 次",
        1,
        "致命伤时恢复 30% 生命，无敌 3 秒。优先消耗不死之花。",
      ],
    ],
  },
  {
    name: "财富",
    tone: "#ffda69",
    buds: [
      [
        "yield",
        "丰收",
        "coin",
        [40, 70, 100],
        "结算金币",
        "%",
        5,
        "先计算难度倍率，再叠加丰收，最后向下取整。",
      ],
      ["reach", "聚光", "light", [70, 110], "拾取半径", "", 25],
      ["purse", "行囊", "sand", [70, 110], "初始星砂", "", 4, "星砂可用于商店和林野奇遇，仅限本局。"],
      [
        "foresight",
        "先知",
        "echo",
        [180],
        "每局免费刷新",
        " 次",
        2,
        "升级选卡时按 R 刷新，神器和遗物除外。",
      ],
    ],
  },
];
const talents = groves.flatMap(({ buds, tone, name: branch }, tree) =>
  buds.map(([id, name, icon, costs, stat, unit, step, tip], pos) => ({
    id,
    name,
    icon,
    costs,
    stat,
    unit,
    step,
    tip,
    tone,
    branch,
    tree,
    pos,
    requires: (pos === 3 ? [1, 2] : pos ? [0] : []).map((j) => buds[j][0]),
  })),
);
const talentById = Object.fromEntries(talents.map((n) => [n.id, n]));
function readGrowth(source = {}) {
  const ranks = {};
  for (const n of talents) {
    const level = source?.[n.id];
    ranks[n.id] =
      Number.isInteger(level) &&
      level >= 0 &&
      level <= n.costs.length &&
      n.requires.every((id) => ranks[id])
        ? level
        : 0;
  }
  return ranks;
}
function growthPoints(ranks) {
  return talents.reduce((sum, n) => sum + ranks[n.id], 0);
}
function growthSpent(ranks) {
  return talents.reduce((sum, n) => n.costs.slice(0, ranks[n.id]).reduce((v, c) => v + c, sum), 0);
}
function buyTalent(profile, id) {
  const n = talentById[id],
    ranks = profile.growth;
  if (!n || !n.requires.every((key) => ranks[key])) return false;
  const cost = n.costs[ranks[id]];
  if (!cost || !Number.isSafeInteger(profile.money) || profile.money < cost) return false;
  profile.money -= cost;
  ranks[id]++;
  return true;
}
function refundGrowth(profile) {
  const coins = growthSpent(profile.growth);
  if (!coins) return false;
  profile.money += coins;
  profile.growth = readGrowth();
  return true;
}
function activeGrowth(profile) {
  return profile.growthOff ? readGrowth() : profile.growth;
}
function bonus(ranks, id) {
  return ranks[id] * talentById[id].step;
}

// 收集册按事实解锁。预览、沙盒和未选择的卡片不会计入。
const collectionGroups = [
  [
    "远征",
    [
      ...heroes.map((h, i) => ({
        key: "hero." + h.icon,
        name: h.name,
        icon: h.icon,
        desc: h.talent + " · " + h.skill,
        hint: "使用" + h.name + "在任一区域通关。",
        earned: (r) => r.hero === i && r.state === "win",
      })),
      ...regionIds.map((id) => ({
        ...regions[id],
        key: "region." + id,
        hint: "在" + regions[id].name + "击败腐化树王并通关。",
        earned: (r) => r.trip.region === id && r.state === "win",
      })),
    ],
  ],
  [
    "魔物",
    types.map(([id, name, hp, speed], i) => ({
      key: "mob." + id,
      icon: id,
      name,
      desc: "基础生命 " + hp + "　·　移速 " + speed,
      hint: "在正式冒险中击败" + name + "。",
      earned: (r) => r.defeated.includes(i),
    })),
  ],
  ["装备", [...skills, ...items, ...specials].map(([id]) => collectPiece(id))],
  [
    "珍藏",
    [
      ...recipes.map(([id, , a, b]) =>
        collectPiece(id, "集齐" + catalog[a].name + "和" + catalog[b].name + "，升级时选择进化。"),
      ),
      ...artifacts.map(([id], i) =>
        collectPiece(id, "升到 " + (i < 3 ? 6 : 16) + " 级后，在神器三选一中选取。"),
      ),
      ...Object.keys(relics).map((id) => collectPiece(id, "完成星辉祭坛挑战，或在商店、奇遇中取得。")),
    ],
  ],
  [
    "共鸣",
    Object.entries(reactions).map(([id, c]) => ({
      ...c,
      key: "combo." + id,
      hint: "用" + c.pair.map((k) => catalog[k].name).join("和") + "在同一敌人身上触发反应。",
      earned: (r) => r.combos[id] > 0,
    })),
  ],
];
function collectPiece(id, hint = "在冒险中装备此项。英雄和初始能力自带的装备也算。") {
  const c = catalog[id] || relics[id];
  return { ...c, key: "piece." + id, hint, earned: (r) => (catalog[id] ? r.l : r.relics)[id] > 0 };
}
const collectionList = collectionGroups.flatMap(([, list]) => list);
const collectionKeys = new Set(collectionList.map((c) => c.key));
const giftLevels = [
  [10, 60],
  [25, 100],
  [45, 150],
  [60, 220],
  [collectionList.length, 350],
];
function initGrowth(profile) {
  profile.growth = readGrowth(profile.growth);
  profile.growthOff = profile.growthOff === true;
  profile.collection = Object.fromEntries(
    collectionList.filter((c) => profile.collection?.[c.key] === true).map((c) => [c.key, true]),
  );
  // 旧版只保留部分战绩。不能从总击杀反推具体魔物或英雄。
  if (profile.badges?.includes("hunt")) profile.collection["mob.queen"] = true;
  if (profile.wins > 0 || profile.badges?.includes("clear")) profile.collection["mob.king"] = true;
  for (const region of regionIds) {
    const won = Object.keys(modes).some((mode) =>
      [false, true].some((net) => profile.records?.[recordKey(mode, net, region)]?.wins > 0),
    );
    if (won) profile.collection["region." + region] = true;
  }
  profile.claimed = giftLevels
    .map(([n]) => n)
    .filter((n) => Array.isArray(profile.claimed) && profile.claimed.includes(n));
}
function discover(profile, r) {
  if (r.sandbox || r.trial) return false;
  let changed = false;
  for (const c of collectionList) {
    if (!profile.collection[c.key] && c.earned(r)) {
      profile.collection[c.key] = true;
      if (!r.newFinds.includes(c.key)) r.newFinds.push(c.key);
      changed = true;
    }
  }
  return changed;
}
function nextGift(profile) {
  return giftLevels.find(([n]) => !profile.claimed.includes(n));
}
function availableGift(profile) {
  const gift = nextGift(profile);
  return gift && Object.keys(profile.collection).length >= gift[0] ? gift : null;
}
function claimGift(profile, target) {
  const gift = availableGift(profile);
  if (!gift || gift[0] !== target) return false;
  profile.money += gift[1];
  profile.claimed.push(target);
  return true;
}
