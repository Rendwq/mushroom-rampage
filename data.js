"use strict";
const quality = ["普通", "稀有", "史诗", "传说"];
const colors = ["#9fe67f", "#6edfff", "#dda0ff", "#ffca52"];
// 标识、名称、品质、上限、每级效果、图标、攻击类标记
const skills = [
  ["spore", "金色孢子", 0, 5, "自动发射孢子，每级增加 9 点伤害。", "spore"],
  ["fire", "火焰孢子", 1, 5, "向敌群投掷爆裂火球，每级增加 15 点伤害。", "fire"],
  ["bolt", "闪电果实", 1, 5, "连锁闪电在敌人间跳跃，每级多攻击一个目标。", "bolt"],
  ["ice", "冰霜光环", 1, 5, "周期性伤害并减速周围敌人，每级扩大范围。", "ice"],
  ["leaf", "旋转叶片", 1, 5, "增加一片环绕自身的锋利叶片。", "leaf"],
  ["gas", "毒雾", 1, 5, "移动时留下持续 4 秒的毒雾，每级伤害 +6。", "gas"],
  ["ally", "召唤小菇", 2, 4, "增加一只自动向敌人发射孢子的小菇。", "hero"],
  ["thorn", "荆棘地刺", 1, 5, "敌人脚下长出地刺，每级多攻击一个目标。", "thorn"],
];
const items = [
  ["bomb", "爆炸果实", 1, 3, "普通孢子命中时爆炸，每级造成 25% 范围伤害。", "bomb", 1],
  ["crystal", "导电水晶", 1, 3, "暴击时额外释放闪电，每级增加一个目标。", "crystal", 1],
  ["cold", "寒冬之心", 0, 3, "孢子命中后减速 1 秒，每级增加 12% 减速。", "cold", 1],
  ["boots", "疾风靴", 0, 4, "移动速度 +15%。", "boots"],
  ["seed", "寄生种子", 0, 3, "每击败 15 个敌人，每级恢复 2 点生命。", "seed"],
  ["life", "生命果实", 0, 5, "生命上限 +20，立即恢复 20 点生命。", "heart"],
  ["power", "力量果汁", 0, 6, "全部伤害 +20%。", "power", 1],
  ["rapid", "风铃花", 0, 5, "自动攻击频率 +15%。", "bell", 1],
  ["crit", "锐眼宝石", 1, 5, "每级增加 10 个百分点的暴击率。", "eye", 1],
  ["range", "萤火灯", 0, 4, "拾取半径 +45，经验获取量 +5%。", "light"],
  ["regen", "甘露", 1, 4, "每秒恢复 0.6 点生命。", "drop"],
  ["armor", "橡木甲", 0, 4, "减少 10% 所受伤害。", "armor"],
  ["luck", "幸运草", 0, 4, "额外掉落道具的概率 +1.5 个百分点。", "luck"],
  ["haste", "羽毛", 0, 3, "冲刺冷却时间缩短 0.5 秒。", "feather"],
  ["pierce", "穿透尖刺", 1, 4, "普通孢子可以多穿透一个敌人。", "pierce", 1],
  ["size", "巨大菇", 0, 4, "范围攻击半径和孢子大小 +15%。", "size", 1],
];
const specials = [
  ["split", "分裂孢子", 2, 1, "普通孢子命中后分裂为 3 枚小孢子。", "split", 1],
  ["multi", "双生孢子", 2, 2, "每次攻击额外发射一枚普通孢子。", "multi", 1],
  ["echo", "时光沙漏", 2, 2, "火球、闪电和地刺有 30% 概率额外发动一次。", "echo", 1],
  ["guard", "月光屏障", 2, 2, "每 20 / 12 秒获得一次抵挡伤害的护盾。", "guard"],
  ["rage", "狂怒之冠", 3, 1, "生命低于一半时，全部伤害翻倍。", "crown", 1],
  ["revive", "不死之花", 3, 1, "倒下时复活一次，恢复全部生命。", "flower"],
];
const recipes = [
  [
    "meteor",
    "陨石火雨",
    "fire",
    "bomb",
    "火焰孢子进化。每轮连续落下三颗陨石，扩大爆炸范围。",
    "fire",
  ],
  ["storm", "雷暴领域", "bolt", "crystal", "闪电扩展至全屏，额外跳跃 10 次。", "bolt"],
  ["freeze", "绝对零度", "ice", "cold", "光环冻结普通敌人，首领受到强力减速。", "ice"],
  ["wheel", "风暴之轮", "leaf", "boots", "叶片数量翻倍，环绕半径增加 50%。", "leaf"],
  ["plague", "瘟疫传播", "gas", "seed", "被毒雾感染的敌人死亡时扩散毒雾。", "gas"],
  ["army", "蘑菇军团", "ally", "life", "额外召唤 4 只小菇伙伴。", "hero"],
];
const base = [
  ["force", "野性力量", 0, Infinity, "全部伤害 +10%。", "power", 1],
  ["vital", "茁壮成长", 0, Infinity, "生命上限 +10，恢复 10 点生命。", "heart"],
  ["quick", "轻快节拍", 0, Infinity, "自动攻击频率 +5%。", "bell", 1],
];
const catalog = {};
function register(list, group) {
  for (const [id, name, q, max, desc, icon, attack] of list)
    catalog[id] = {
      id,
      name,
      q,
      max,
      desc,
      icon,
      group,
      attack: group === "技能" || group === "进化" || !!attack,
    };
}
register(skills, "技能");
register(items, "道具");
register(specials, "强化");
register(base, "基础");
register(
  recipes.map(([id, n, , , d]) => [id, n, 3, 1, d, id]),
  "进化",
);
const charms = [
  ["无", 0, ""],
  ["生命果实", 60, "life"],
  ["力量果汁", 90, "power"],
  ["萤火灯", 75, "range"],
];
// 敌人：外观、名称、生命、速度、碰撞半径、攻击、经验
const types = [
  ["slime", "青苔史莱姆", 14, 58, 15, 9, 1],
  ["bat", "暮色蝙蝠", 12, 106, 12, 7, 1],
  ["beetle", "角甲虫", 32, 75, 16, 11, 1],
  ["boar", "冲锋野猪", 54, 92, 19, 17, 2],
  ["golem", "石头人", 107, 45, 23, 19, 2],
  ["ghost", "幽灵", 45, 65, 16, 12, 2],
  ["spider", "毒蜘蛛", 36, 120, 14, 10, 1],
  ["eyeMob", "魔眼", 70, 79, 18, 14, 2],
  ["queen", "幽影蛛后", 2050, 68, 48, 21, 18],
  ["king", "腐化树王", 8900, 58, 58, 26, 30],
  ["bloom", "蚀骨花", 47, 49, 18, 15, 2],
  ["moth", "月灯蛾", 34, 85, 15, 9, 1],
  ["mole", "钻地兽", 59, 74, 19, 14, 2],
];
const waves = [
  [0, 1.35, [0]],
  [25, 1.85, [0, 0, 1]],
  [60, 2.35, [0, 0, 1, 2]],
  [120, 3, [0, 0, 1, 2, 3]],
  [180, 3.75, [0, 1, 2, 3, 4, 0, 1, 2, 10]],
  [240, 3.3, [0, 1, 2, 3, 4, 5, 10]],
  [300, 4.8, [0, 1, 2, 3, 4, 5, 6, 11]],
  [360, 6.2, [0, 0, 1, 1, 2, 3, 4, 5, 6, 6, 10, 11]],
  [420, 7, [0, 1, 2, 3, 4, 5, 6, 6, 7, 11, 12]],
  [480, 8, [0, 1, 2, 3, 4, 5, 6, 6, 7, 10, 12]],
  [540, 9, [0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 12]],
  [600, 3, [0, 1, 2, 6]],
];
const drops = {
  heart: "生命 +30",
  magnet: "吸取全部经验",
  guard: "无敌 8 秒",
  bomb: "森林净化",
  chest: "宝箱 · 金币 +10，经验 +50%",
};
const choose = (a, rng = Math.random) => a[Math.floor(rng() * a.length)];
function draft(level, avoid = [], hero, rng = Math.random, singleLife = false) {
  const full = (id) => (level[id] || 0) >= catalog[id].max;
  const eligible = recipes.filter(([id, , a, b]) => level[a] && level[b] && !full(id)).map((r) => r[0]);
  const result = eligible.slice(0, 3);
  const pool = Object.values(catalog).filter(
    (c) =>
      !["进化", "基础", "神器"].includes(c.group) &&
      !full(c.id) &&
      !(singleLife && c.id === "revive"),
  );
  if (!pool.some((c) => c.attack)) pool.push(catalog.force);
  if (pool.length < 3) for (const [id] of base) if (!pool.includes(catalog[id])) pool.push(catalog[id]);
  while (result.length < 3) {
    let options = pool.filter((c) => !result.includes(c.id) && (result.length || c.attack));
    const weight = (c) =>
      [10, 7, 3, 1.8][c.q] *
      (heroes[hero]?.picks.includes(c.id) ? 1.5 : 1) *
      (level[c.id] ? 1.4 : 1) *
      (avoid.includes(c.id) ? 0.06 : 1);
    let roll = rng() * options.reduce((s, c) => s + weight(c), 0);
    result.push((options.find((c) => (roll -= weight(c)) <= 0) || options[0]).id);
  }
  return result;
}

// 存档以稳定的 mode id 记录成绩，普通模式沿用第一版的数值。
const modes = {
  easy: {
    name: "简单",
    icon: "leaf",
    color: "#b4f879",
    hp: 0.73,
    damage: 0.6,
    speed: 0.88,
    spawn: 0.94,
    coins: 0.8,
    desc: "敌人行动迟缓，受到的伤害降低 40%。每秒自然恢复 1 点生命。",
  },
  normal: {
    name: "普通",
    icon: "hero",
    color: "#64e7ce",
    hp: 1,
    damage: 1,
    speed: 1,
    spawn: 1,
    coins: 1,
    desc: "经典十分钟。守住星辉祭坛，集齐进化组合，挑战腐化树王。",
  },
  hard: {
    name: "困难",
    icon: "fire",
    color: "#ffb060",
    hp: 1.19,
    damage: 1.25,
    speed: 1.08,
    spawn: 1.12,
    coins: 1.5,
    kingScale: 1.35,
    desc: "双精英、密集怪潮。树王在难度加成后额外增加 35% 生命。",
  },
  nightmare: {
    name: "噩梦",
    icon: "eyeMob",
    color: "#ff8497",
    hp: 1.35,
    damage: 1.45,
    speed: 1.12,
    spawn: 1.2,
    coins: 2,
    kingScale: 1.7,
    desc: "双精英，30 秒起躲避血月红圈。树王额外增加 70% 生命。",
  },
  endless: {
    name: "无尽",
    icon: "echo",
    color: "#daafff",
    hp: 1,
    damage: 1,
    speed: 1,
    spawn: 1,
    coins: 1.2,
    desc: "击败树王后继续生存。第 10 分钟起每两分钟进入新一轮，怪物持续变强，首领轮番归来。",
  },
};
const relics = {
  comet: {
    name: "彗星披风",
    icon: "dash",
    desc: "冲刺时在原地释放冲击波，每层造成 90 点基础伤害。",
  },
  fang: {
    name: "月牙石",
    icon: "crystal",
    desc: "每层提升 50 个百分点的暴击伤害，首次获得从 200% 提升至 250%。",
  },
  nectar: {
    name: "琥珀花蜜",
    icon: "drop",
    desc: "每层增加 25 点生命上限和每秒 0.8 点回复，立即回复 40 点。",
  },
  starfire: {
    name: "流星砂",
    icon: "multi",
    desc: "每层额外发射一枚主孢子，最多增加 4 枚，之后每层再加 20% 伤害。",
  },
  shock: {
    name: "雷鸣鼓",
    icon: "bolt",
    desc: "每击败 25 个敌人，向附近最多 8 个目标放电，每层 45 点基础伤害。",
  },
  sun: { name: "烈日徽记", icon: "crown", desc: "每层使所有伤害提高 25%，并获得 1 次额外刷新。" },
};

for (const id of Object.keys(relics)) relics[id].icon = id;
const badges = [
  ["first", "青苔克星", "slime", "单局击败 100 个敌人", (r) => r.kills >= 100],
  ["altar", "摘星者", "crystal", "单局激活 3 座祭坛", (r) => r.shrines >= 3],
  ["evolve", "自然奇迹", "flower", "获得任一进化技能", (r) => recipes.some(([id]) => r.l[id])],
  ["hunt", "破茧", "queen", "击败幽影蛛后", (r) => r.queenSlain],
  ["level", "参天大菇", "size", "在一局内升到 30 级", (r) => r.level >= 30],
  [
    "combo",
    "元素大师",
    "fire",
    "单局获得 3 种进化",
    (r) => recipes.filter(([id]) => r.l[id]).length >= 3,
  ],
  ["clear", "森林守护者", "king", "任一有限模式通关", (r) => r.state === "win"],
  [
    "moon",
    "血月行者",
    "eyeMob",
    "噩梦模式通关",
    (r) => r.mode === "nightmare" && r.state === "win",
  ],
  [
    "eternal",
    "永夜之星",
    "echo",
    "无尽模式生存 15 分钟",
    (r) => r.mode === "endless" && r.t >= 900,
  ],
];
const badgeCharm = charms.push(["双生孢子", 0, "multi"]) - 1;
