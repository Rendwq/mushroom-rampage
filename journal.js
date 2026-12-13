"use strict";
// Journal, HUD selection and three-card offers share one set of level comparisons.
let journalRun = null,
  journalIds = [],
  journalIndex = 0;
const piece = (id) => catalog[id] || relics[id];
const rank = (r, id) => (relics[id] ? r.relics[id] : r.l[id]);
const grade = (id) => (relics[id] ? "星辉遗物" : quality[catalog[id].q] + " · " + catalog[id].group);
const hue = (id) => (relics[id] ? "#ffcf65" : colors[catalog[id].q]);
function withRank(r, id, n) {
  const copy = Object.create(r),
    field = relics[id] ? "relics" : "l";
  copy[field] = { ...r[field], [id]: n };
  return copy;
}
function measures(r, id) {
  const n = rank(r, id),
    l = r.l;
  const dmg = (x) => Math.ceil(x * r.power);
  const time = (x) => +(Math.ceil(x / r.rate / STEP - 1e-9) * STEP).toFixed(2) + " 秒";
  const radius = (x) => Math.round(x * r.size);
  switch (id) {
    case "prism":
      return { 每轮孢子: r.sporeCount + " 枚", 单枚伤害: dmg(r.sporeBase) };
    case "pact":
      return { 伤害倍率: pct(r.power), 生命上限: r.maxHP };
    case "clockwork":
      return { 攻击速度: pct(r.rate), 冲刺冷却: r.dashCD + " 秒" };
    case "moon":
      return { 范围倍率: pct(r.size), 移动速度: Math.round(r.speed) };
    case "fangs":
      return { 暴击率: pct(r.crit), 每秒回复: r.regen.toFixed(1) };
    case "hive":
      return { 召唤数量: r.allies + " 只", 孢子间隔: time(r.sporePeriod) };
    case "spore":
      return {
        单枚伤害: dmg(r.sporeBase),
        每轮数量: r.sporeCount + " 枚",
        发射间隔: time(r.sporePeriod),
      };
    case "meteor":
    case "fire":
      return {
        每颗伤害: dmg(20 + 15 * l.fire),
        每轮数量: 1 + l.meteor * 2 + " 颗",
        爆炸半径: radius(94 + l.meteor * 55),
      };
    case "storm":
    case "bolt":
      return { 每跳伤害: dmg(19 + 6 * l.bolt), 最多目标: 2 + l.bolt + 10 * l.storm, 触发间隔: time(2) };
    case "freeze":
    case "ice":
      return {
        光环伤害: dmg(9 + l.ice * 6),
        光环半径: radius(128 + 20 * l.ice),
        控制: l.freeze ? "冻结" : "减速 55%",
      };
    case "wheel":
    case "leaf":
      return {
        叶片数量: r.leaves,
        命中伤害: dmg(24 + l.leaf * 6),
        环绕半径: radius(86 * (1 + 0.5 * l.wheel)),
      };
    case "plague":
    case "gas":
      return { 每跳伤害: dmg(6 + 6 * l.gas), 毒雾半径: radius(74), 伤害间隔: "0.4 秒" };
    case "army":
    case "ally":
      return { 伙伴数量: r.allies, 单枚伤害: dmg(18), 发射间隔: time(r.allyPeriod) };
    case "thorn":
      return { 攻击目标: n, 地刺伤害: dmg(34 + 5 * n), 触发间隔: time(1.6) };
    case "bomb":
      return { 爆炸伤害: dmg(r.sporeBase * 0.25 * n), 爆炸半径: radius(56) };
    case "crystal":
      return { 闪电目标: n, 每跳伤害: dmg(16) };
    case "cold":
      return { 减速幅度: pct(0.12 * n), 持续时间: "1 秒" };
    case "boots":
      return { 移动速度: Math.round(r.speed), 移速加成: pct(0.15 * n) };
    case "seed":
      return { 每次回复: 2 * n, 击败要求: "15 个" };
    case "vital":
    case "life":
      return { 生命上限: r.maxHP, 获得时回复: id === "vital" ? 10 : 20 };
    case "power":
    case "force":
      return { 伤害倍率: pct(r.power), 孢子伤害: dmg(r.sporeBase) };
    case "rapid":
    case "quick":
      return { 攻击速度: pct(r.rate), 发射间隔: time(r.sporePeriod) };
    case "crit":
      return { 暴击率: pct(r.crit), 暴击伤害: pct(r.critDamage) };
    case "range":
      return { 拾取半径: r.pickupRadius, 经验倍率: pct(r.xpRate) };
    case "regen":
      return { 每秒回复: r.regen.toFixed(1) };
    case "armor":
      return { 伤害减免: pct(r.reduction) };
    case "luck":
      return { 普通怪掉宝: pct(r.dropChance) };
    case "haste":
      return { 冲刺冷却: r.dashCD + " 秒" };
    case "pierce":
      return { 穿透目标: n + " 个" };
    case "size":
      return { 范围倍率: pct(r.size) };
    case "split":
      return { 分裂数量: "3 枚", 每枚伤害: dmg(r.sporeBase * 0.55) };
    case "multi":
      return { 每轮数量: r.sporeCount + " 枚", 单枚伤害: dmg(r.sporeBase) };
    case "echo":
      return { 再施放概率: pct(n * 0.3) };
    case "guard":
      return { 重置间隔: (n === 1 ? 20 : 12) + " 秒", 每次抵挡: "1 次" };
    case "rage":
      return { 加成倍率: "×2", 触发条件: "生命 < 50%" };
    case "revive":
      return { 剩余复活: r.usedLife ? 0 : 1, 复活后无敌: "4 秒" };
    case "comet":
      return { 冲击伤害: dmg(n * 90), 冲击半径: radius(215) };
    case "fang":
      return { 暴击伤害: pct(r.critDamage), 孢子暴击: dmg(r.sporeBase * r.critDamage) };
    case "nectar":
      return { 生命上限: r.maxHP, 每秒回复: r.regen.toFixed(1) };
    case "starfire":
      return { 每轮数量: r.sporeCount + " 枚", 伤害倍率: pct(r.power) };
    case "shock":
      return { 每跳伤害: dmg(45 * n), 最多目标: 8 };
    case "sun":
      return { 伤害倍率: pct(r.power), 额外刷新: n + " 次" };
  }
}
function levelText(id, n) {
  if (relics[id]) return n + " 层";
  const max = catalog[id].max;
  return "Lv." + n + (Number.isFinite(max) ? " / " + max : "");
}
function nextEffect(r, id) {
  const n = rank(r, id);
  if (n >= piece(id).max) return "已满级";
  const now = measures(r, id),
    next = measures(withRank(r, id, n + 1), id);
  const key = Object.keys(next).find((k) => now[k] !== next[k]) || Object.keys(next)[0];
  return key + "　" + (n ? now[key] + " → " : "") + next[key];
}
function route(r, id) {
  const recipe = recipes.find(([e, , a, b]) => [a, b, e].includes(id));
  if (!recipe) return "";
  const [e, name, a, b] = recipe;
  const status = r.l[e] ? "已进化" : r.l[a] && r.l[b] ? "进化就绪" : "进化路线";
  const part = (k) =>
    '<span class="' +
    (r.l[k] ? "collected" : "") +
    '">' +
    icon(catalog[k].icon) +
    catalog[k].name +
    "</span>";
  return `<div class="route"><b>${status}</b><div>${part(a)} ＋ ${part(b)} <em>→</em> ${name}</div></div>`;
}
function choiceCard(r, id, i) {
  const c = piece(id),
    lv = rank(r, id),
    relic = !!relics[id];
  const pair = recipes.find(([e]) => e === id);
  const unlock = !lv && recipes.find(([, , a, b]) =>
    (id === a && r.l[b]) || (id === b && r.l[a]));
  const flow = Object.values(reactions).find(
    (c) => c.pair.includes(id) && c.pair.every((k) => k === id || r.l[k]),
  );
  const name =
    unlock
      ? "可进化 · " + unlock[1]
      : flow && !lv
      ? "共鸣 · " + flow.name
      : pair
        ? "进化解锁"
        : lv
          ? relic
            ? "叠加至 " + (lv + 1) + " 层"
            : "升至 Lv." + (lv + 1)
          : "新获得";
  return `<button data-action="${relic ? "relic" : "take"}${i}" class="card offer" style="--q:${hue(id)}"><kbd>${i + 1}</kbd>
 ${!r.sandbox && !r.trial && collectionKeys.has("piece." + id) && !save.collection["piece." + id] ? '<span class="unseen">待收集</span>' : ""}
 <small>${grade(id)}${heroes[r.hero].picks.includes(id) ? " · 推荐" : ""}</small><div class="aura">${icon(c.icon)}</div>
 <strong>${c.name}</strong><p>${c.desc}</p>
 <div class="gain">${pair ? catalog[pair[2]].name + " ＋ " + catalog[pair[3]].name : nextEffect(r, id)}</div>
 <b>${name}</b></button>`;
}
function itemDetails(r, id, book) {
  const c = piece(id),
    n = rank(r, id),
    ref = book ? withRank(r, id, 1) : r;
  const pair = recipes.find(([key]) => key === id);
  if (pair && book) {
    ref.l[pair[2]] = 1;
    ref.l[pair[3]] = 1;
  }
  const rows = Object.entries(measures(ref, id));
  const source = pair ? pair[2] : id;
  const amount = r.damageLog[source] || 0;
  const hasDamage = amount > 0 && !book;
  const routeText =
    c.group === "神器"
      ? '<div class="footnote">' +
        icon("crown") +
        " 等级 " +
        artifactLevels[Math.floor(artifacts.findIndex((a) => a[0] === id) / 3)] +
        " · 神器契约　·　可放弃</div>"
      : route(book ? r : ref, id);
  const progress = book ? "基础效果" : levelText(id, n);
  const sub = book
    ? "按基础属性预览"
    : hasDamage
      ? (pair ? "含原技能" : "累计伤害") + " " + scoreText(amount) + " · " + pct(amount / r.totalDamage)
      : "本局生效";
  return `<div class="showpiece" style="--q:${hue(id)}">
 <div class="folioTop"><div class="aura">${icon(c.icon)}</div><div><small>${grade(id)}</small><h3>${c.name}</h3><b>${progress}</b></div></div>
 <p class="description">${c.desc}</p>
 <div class="figures">${rows.map(([label, val]) => "<div><small>" + label + "</small><strong>" + val + "</strong></div>").join("")}</div>
 <div class="advance"><span>${book && c.max === 1 ? "获得方式" : n >= c.max ? (book ? "" : "已满级") : relics[id] ? "下层" : "下级"}</span> ${book && c.max === 1 ? (c.group === "神器" ? "等级奖励" : "单次解锁") : n >= c.max ? sub : nextEffect(ref, id)}</div>
 ${routeText || '<div class="footnote">' + (relics[id] ? icon("crystal") + " 星辉祭坛　·　可重复叠加" : icon("book") + " " + c.group + "　·　" + sub) + "</div>"}
 </div>`;
}
function inventory(r, ids, initial) {
  journalRun = r;
  journalIds = ids;
  journalIndex = Math.max(0, ids.indexOf(initial));
  const book = !r;
  if (book) journalRun = new Run(0, 0);
  const list = ids
    .map((id, i) => {
      const item = piece(id),
        n = rank(journalRun, id);
      const tag = book
        ? grade(id)
        : relics[id]
          ? n + " 层"
          : item.group === "进化"
            ? "进化"
            : "Lv." + n;
      return `<button class="folioItem ${journalIndex === i ? "active" : ""}" data-item="${i}" style="--q:${hue(id)}">${icon(item.icon)}<span>${item.name}</span><small>${tag}</small></button>`;
    })
    .join("");
  return `<div class="folio"><div class="folioList">${list}</div><div id="inspect">${itemDetails(journalRun, ids[journalIndex], book)}</div></div>`;
}
function selectEntry(n, scroll = false) {
  if (!$("inspect")) return;
  journalIndex = (n + journalIds.length) % journalIds.length;
  const list = modal.querySelector(".folioList");
  const target = list.children[journalIndex];
  list.querySelector(".active")?.classList.remove("active");
  target.classList.add("active");
  if (scroll) target.scrollIntoView({ block: "nearest" });
  $("inspect").innerHTML = itemDetails(journalRun, journalIds[journalIndex], screen === "book");
}
function equipment(r, initial) {
  const held = Object.keys(catalog).filter((id) => r.l[id]);
  return inventory(
    r,
    [
      ...held.filter((id) => ["技能", "进化"].includes(catalog[id].group)),
      ...Object.keys(relics).filter((id) => r.relics[id]),
      ...held.filter((id) => !["技能", "进化"].includes(catalog[id].group)),
    ],
    initial,
  );
}
function showBook(n = 0) {
  page = (n + 7) % 7;
  const ids =
    page === 6
      ? artifacts.map((a) => a[0])
      : [skills, items.slice(0, 8), items.slice(8), specials, recipes][page]?.map((a) => a[0]) ||
        Object.keys(relics);
  panel(
    "book",
    "道具图鉴",
    '<div class="row tabs">' +
      ["攻击技能", "被动道具 Ⅰ", "被动道具 Ⅱ", "特殊强化", "隐藏进化", "星辉遗物", "神器"]
        .map((s, i) => button(s, "page" + i, i === page ? "selected" : ""))
        .join("") +
      "</div>" +
      inventory(null, ids) +
      '<p class="help">↑ ↓ 查看详情　·　← → 切换分类　·　Esc 返回</p>',
    "home",
  );
}
function rewardPanel(relic) {
  writeSlot();
  const ids = relic ? run.reward : run.cards,
    artifact = !relic && artifactOffer(run);
  panel(
    relic ? "relic" : "draft",
    artifact ? "神器契约" : relic ? "星辉祭坛" : "升级！选择一项强化",
    "<p>" +
      (artifact
        ? "等级 " + run.level + "　·　额外奖励，收益与代价持续到本局结束。"
        : relic
          ? "选择一件遗物，效果持续到本局结束。"
          : "等级 " + run.level + "　·　战斗已暂停") +
      '</p><div class="cards">' +
      ids.map((id, i) => choiceCard(run, id, i)).join("") +
      '</div><div class="row">' +
      (artifact
        ? button("放弃契约", "decline")
        : relic
          ? ""
          : button("刷新选项　R　(" + run.rolls + " 次)", "reroll", "", !run.rolls)) +
      (run.sandbox ? button("退出沙盒", "home") : button("保存并退出", "saveExit")) +
      '</div><p class="help">按 1 / 2 / 3 选择　·　Tab 查看人物面板</p>',
  );
}
