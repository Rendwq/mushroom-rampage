"use strict";
const fieldNotes = [
  ["00:00", "成群靠近，挤占移动空间。", "沿怪群边缘走，把它们引到一侧。"],
  ["00:25", "体型小，追击速度快。", "尽早补充近身攻击，预留冲刺脱身。"],
  ["01:00", "比史莱姆更耐打，擅长封路。", "用穿透或范围攻击打开缺口。"],
  ["02:00", "短暂停顿，沿虚线方向直冲。", "等它停下瞄准，沿垂直方向离开。"],
  ["03:00", "移动缓慢，接触伤害高。", "保持距离，绕开它和其他怪物的夹击。"],
  ["04:00", "保持距离并朝你发射幽火。", "横向移动，等它攻击后再靠近。"],
  ["05:00", "高速近身，也能从蛛后的卵囊中孵化。", "用冰霜减速或叶片保护身侧。"],
  ["07:00", "远距离发射三枚扇形弹。", "拉开距离，从弹道间隙穿过。"],
  [
    "04:00",
    "紫圈落网后保留 2.5 秒，网内移速降低 32%。蛛后还会朝你发射扇形毒针。",
    "离开紫圈，顺着针缝移动。蜕变后绕开卵囊，狂暴后留好冲刺穿过三连网。",
  ],
  [
    "10:00",
    "沿直线掀起多段根刺，随后在你脚下引发空心震荡。蜕变后追加环形飞叶。",
    "地刺横向躲，震荡站内圈。狂暴时震荡之后中心会再冒刺，向外移动。",
  ],
  [
    "03:00",
    "停在远处，在你脚下标记一片腐花。约 1.3 秒后喷发。",
    "标记不会追踪。离开红圈再返回菌落，或先击杀花朵打断喷发。",
  ],
  [
    "05:00",
    "每 2.8 秒为附近最多 4 个受伤同伴各回复 12% 生命，首领除外。",
    "顺着绿光找到它，靠近后让自动攻击优先瞄准。",
  ],
  ["07:00", "瞄准你所在的位置，约 1 秒后钻出地面。", "黄圈出现就换位，避开它落地时的冲击和后续追击。"],
];
const guideGroups = [
  ["森林首领", [8, 9]],
  ["觉醒魔物", [10, 11, 12]],
  ["精英词缀", Object.keys(affixes)],
  ["常见魔物", [0, 1, 2, 3, 4, 5, 6, 7]],
];
let guideFrom = "home",
  guideTab = 0,
  guidePos = 0;
function openGuide(tab = 0, pos = 0) {
  if (screen !== "guide") {
    guideFrom = screen;
    keys.clear();
    if (screen === "play") {
      writeSlot();
      const boss = run.enemies.find((e) => e.boss);
      if (boss) pos = boss.type - 8;
    }
  }
  guideTab = (tab + guideGroups.length) % guideGroups.length;
  const [, list] = guideGroups[guideTab];
  guidePos = (pos + list.length) % list.length;
  const id = list[guidePos],
    trait = affixes[id],
    type = types[id],
    boss = guideTab === 0;
  const [time, desc, tip] = trait ? ["02:00", trait.desc, trait.tip] : fieldNotes[id];
  const theme = trait?.tone || ["#ffab85", "#acffb4", "", "#92dffc"][guideTab];
  const name = trait?.name || type[1],
    art = trait?.icon || type[0];
  const practice = !!run?.sandbox;
  const tiles = list
    .map((key, i) => {
      const item = affixes[key];
      return button(
        icon(item?.icon || types[key][0]) + "<span>" + (item?.name || types[key][1]) + "</span>",
        "guide-item" + i,
        guidePos === i ? "picked" : "",
      );
    })
    .join("");
  panel(
    "guide",
    "魔物图鉴",
    `
  <div class="row tabs">${guideGroups.map(([title], i) => button(title, "guide-tab" + i, i === guideTab ? "selected" : "")).join("")}</div>
  <div class="guideBody" style="--glow:${theme}">
    <div class="guideTiles group${guideTab}">${tiles}</div>
    <section class="creature">
      <div class="beastHead"><div>${icon(art)}</div><div><small>${guideGroups[guideTab][0]}　·　${time} 起</small><h3>${name}</h3>
      ${trait ? "随机附加于精英怪" : "基础生命 " + type[2] + "　·　接触伤害 " + type[5]}</div></div>
      <p>${desc}</p>
      ${boss ? '<div class="threshold">初醒　→　65% 蜕变　→　30% 狂暴</div>' : ""}
      <div class="strategy"><b>应对方法</b><p>${tip}</p></div>
    </section>
  </div>
  <div class="row">${button("返回　G", "guide-back")}
    ${practice ? (boss ? stageNames.map((s, i) => button("召唤 · " + s, "guide-call" + i, "primary")).join("") : button(trait ? "召唤词缀精英" : "召唤魔物", "guide-call0", "primary")) : ""}
  </div>
  <p class="help">← → 切换分类　·　↑ ↓ 选择条目　·　${practice ? (boss ? "1～3 选择阶段并召唤" : "Enter 召唤") : "沙盒内可从图鉴召唤魔物"}</p>`,
    "guide-back",
  );
}
function closeGuide() {
  if (guideFrom === "play") resume();
  else if (guideFrom === "lab") labPanel();
  else if (guideFrom === "pause") {
    screen = "play";
    pause();
  } else home();
}
function guideAction(id) {
  if (id === "guide-back") return closeGuide();
  const i = Number(id.at(-1));
  if (id.startsWith("guide-tab")) return openGuide(i);
  if (id.startsWith("guide-item")) return openGuide(guideTab, i);
  if (!run?.sandbox || !id.startsWith("guide-call")) return;
  const key = guideGroups[guideTab][1][guidePos];
  const e = affixes[key]
    ? run.spawn(4, true, 305, undefined, key)
    : run.spawn(key, false, 310, run.x < W / 2 ? 0 : Math.PI);
  if (e.boss) {
    e.hp = e.max * [1, 0.63, 0.28][i];
    e.phase = i + 1;
  }
  run.grid.rebuild(run.enemies);
  resume();
  drawHUD();
  render(run);
}
