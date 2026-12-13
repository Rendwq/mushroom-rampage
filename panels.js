"use strict";
const modeIds = Object.keys(modes);
let networkChoice = false;
let regionChoice = "forest";
const recordKey = (mode, network, region = "forest") =>
  mode + (network ? ".net" : "") + (region === "forest" ? "" : "." + region);
let selection = "normal",
  detail = 0,
  preview = null;
const pct = (value) => +(100 * value).toFixed(1) + "%";
const scoreText = (value) => Math.round(value).toLocaleString("zh-CN");
const modeLabel = (r) =>
  r.trial
    ? trialLabel(r)
    : r.rules.name + (r.net ? " · 菌丝" : "") + (r.round ? " · 第 " + r.round + " 轮" : "");
function modePanel(id = save.mode) {
  selection = id;
  const m = modes[id],
    record = save.records[recordKey(id, networkChoice, regionChoice)] || {},
    hero = heroes[save.hero];
  panel(
    "modes",
    "选择冒险模式",
    `
    <div class="departure"><div class="settings"><div class="routeHead"><strong>冒险难度</strong><small>← →　/　1 – 5</small></div>
    <div class="paths">
    ${modeIds
      .map((key, i) => {
        const item = modes[key];
        return (
          '<button style="--tone:' +
          item.color +
          '" class="path ' +
          (id === key ? "chosen" : "") +
          '" data-action="mode' +
          i +
          '"><kbd>' +
          (i + 1) +
          "</kbd>" +
          icon(item.icon) +
          "<strong>" +
          item.name +
          "</strong><small>金币 ×" +
          item.coins +
          "</small></button>"
        );
      })
      .join("")}
    </div>
    <div class="mission" style="--tone:${m.color}">
      <strong>${id === "endless" ? "存活越久越好" : "10 分钟后击败树王"}</strong>
      <p>${m.desc}</p>
      <div class="ratings"><span>敌人生命 <b>${pct(m.hp)}</b></span><span>敌人伤害 <b>${pct(m.damage)}</b></span><span>刷新速度 <b>${pct(m.spawn)}</b></span></div>
    </div>
    <button role="switch" aria-checked="${networkChoice}" class="network" data-action="network">
      ${icon("colony")}<span><strong>菌丝网络 <kbd>N</kbd></strong>
      <small>移动铺设菌丝，回到菌落提高攻速并回血。</small></span>
      <b>${networkChoice ? "已开启" : "已关闭"}</b><i></i>
    </button>
    <p class="history">${icon("cup")} 最久 ${fmt(record.best || 0)}　 ·　最高击败 ${record.kills || 0}　 ·　${id === "endless" ? "最高轮次 " + (record.round || 0) : "通关 " + (record.wins || 0) + " 次"}</p>
    </div><div class="districts"><div class="routeHead"><strong>出发区域</strong><small>Q　/　E</small></div>
    ${regionIds.map((id, i) => regionCard(id, i)).join("")}</div></div>
    <div class="row"><button data-action="preview">${icon(hero.icon)}${hero.name} · 人物面板</button>
    ${button(icon("crystal") + "沙盒试炼　B", "sandbox", "labBtn")}
    ${button("出发　Enter", "launch", "primary")}</div>
    <div class="modeGrowth">${button("永久天赋　T　" + (save.growthOff ? "已关闭" : "已开启 · " + growthPoints(save.growth) + " 级"), "growthSwitch", save.growthOff ? "" : "selected")}<span>V 区域地图　·　E 互动　·　沙盒不带天赋，也不记录收集</span></div>`,
    "home",
  );
  drawRegions();
}
function relicPanel() {
  rewardPanel(true);
}
function statGroup(title, iconId, rows) {
  return (
    '<section class="statGroup"><h3>' +
    icon(iconId) +
    title +
    "</h3>" +
    rows.map(([label, val]) => "<div><span>" + label + "</span><b>" + val + "</b></div>").join("") +
    "</section>"
  );
}
function overview(r) {
  const l = r.l;
  const shotDmg = r.sporeBase * r.power;
  const frequency = r.clockRate / (Math.ceil(r.sporePeriod / r.rate / STEP - 1e-9) * STEP);
  return `<div class="trio">${statGroup("攻击", "spore", [
    ["攻击力", Math.ceil(shotDmg)],
    ["暴击率", pct(r.crit)],
    ["暴击伤害", pct(r.critDamage)],
    ["暴击时伤害", Math.ceil(shotDmg * r.critDamage)],
    ["攻击频率", frequency.toFixed(2) + " 次/秒"],
    ["每轮孢子", r.sporeCount + " 枚"],
    ["穿透", l.pierce + " 次"],
  ])}${statGroup("生存", "heart", [
    ["当前生命", Math.ceil(r.hp) + " / " + r.maxHP],
    ["每秒回复", (r.regen * r.clockRate).toFixed(1)],
    ["伤害减免", pct(r.reduction)],
    ["移动速度", Math.round(r.speed * r.clockRate)],
    ["冲刺冷却", (r.dashCD / r.clockRate).toFixed(1) + " 秒"],
    ["抵挡护盾", r.shield ? "就绪" : l.guard ? Math.ceil(r.shieldCD / r.clockRate) + " 秒" : "无"],
    [
      "复活次数",
      r.singleLife
        ? 0
        : Number(!!l.revive && !r.usedLife) + Number(!!r.growth.rebirth && !r.usedBud),
    ],
  ])}${statGroup("增益", "luck", [
    ["伤害倍率", pct(r.power)],
    ["攻速加成", "+" + pct(r.rate - 1)],
    ["范围倍率", pct(r.size)],
    ["拾取半径", r.pickupRadius],
    ["经验倍率", pct(r.xpRate)],
    ["普通怪掉宝", pct(r.dropChance)],
    ["剩余刷新", r.rolls + " 次"],
  ])}</div><p class="help">永久天赋 ${growthPoints(r.growth)} 级　·　单枚孢子非暴击伤害　·　基础 ${r.sporeBase} × ${pct(r.power)}，向上取整${l.rage && r.hp < r.maxHP / 2 ? "　·　狂怒已激活" : ""}</p>`;
}
function damageReport(r) {
  const h = heroes[r.hero],
    names = { talent: { name: h.talent, icon: h.icon }, ultimate: { name: h.skill, icon: h.art } };
  const list = Object.entries(r.damageLog).sort((a, b) => b[1] - a[1]);
  return `<div class="ratings report"><span>有效伤害 <b>${scoreText(r.totalDamage)}</b></span><span>平均秒伤 <b>${scoreText(r.elapsed ? r.totalDamage / r.elapsed : 0)}</b></span><span>首领击败 <b>${r.bosses}</b></span></div>
 <div class="bars">${
   list
     .map(([id, n]) => {
       const c = catalog[id] ||
         relics[id] ||
         damageNames[id] ||
         names[id] || { icon: "bomb", name: "森林净化" };
       return `<div>${icon(c.icon)}<span>${c.name}</span><div class="track"><div style="width:${(100 * n) / list[0][1]}%;background:${colors[c.q ?? 3]}"></div></div><b>${scoreText(n)}</b><small>${pct(n / r.totalDamage)}</small></div>`;
     })
     .join("") || "<p>造成伤害后，这里会显示每项技能的贡献。</p>"
 }</div><p class="help">仅统计敌人实际损失的生命，进化伤害计入原技能。</p>`;
}
function stats(n = 0, initial) {
  if (screen !== "stats") {
    prevScreen = screen;
    if (screen === "play") writeSlot();
    if (screen === "modes")
      preview = new Run(
        save.hero,
        save.charm,
        selection,
        networkChoice,
        regionChoice,
        activeGrowth(save),
      );
    else if (screen !== "result") run.state = "stats";
    keys.clear();
  }
  const r = prevScreen === "modes" ? preview : run,
    hero = heroes[r.hero];
  const tabs = [overview, equipment, damageReport, resonancePanel, talentPanel];
  detail = (n + tabs.length) % tabs.length;
  const content = tabs[detail](r, initial);
  panel(
    "stats",
    "人物面板",
    `<div class="identity">${icon(hero.icon)}<strong>${hero.name}</strong>等级 ${r.level}　·　${modeLabel(r)}　·　经验 ${Math.floor(r.xp)} / ${r.need}</div>
 <div class="row tabs">${["人物属性", "技能与遗物", "伤害统计", "万物共鸣", "英雄天赋"].map((label, i) => button(label, "detail" + i, i === detail ? "selected" : "")).join("")}</div>
 ${content}<p class="help">${detail === 1 ? "↑ ↓ 查看详情　·　" : ""}← → 切换分页　·　Tab / Esc 返回</p>`,
    "back",
  );
  if (detail === 1 && initial) selectEntry(journalIndex, true);
}
function back() {
  if (prevScreen === "modes") {
    preview = null;
    modePanel(selection);
  } else if (prevScreen === "lab") labPanel();
  else if (prevScreen === "result") resultPanel();
  else if (prevScreen === "relic") {
    run.state = "relic";
    relicPanel();
  } else if (prevScreen === "draft") {
    run.state = "draft";
    draftPanel();
  } else if (prevScreen === "pause") {
    screen = "play";
    pause();
  } else resume();
}
function finish() {
  const r = run;
  if (r.settled) return;
  r.settled = true;
  if (r.sandbox) {
    keys.clear();
    return resultPanel();
  }
  if (r.trial) {
    keys.clear();
    try {
      r.placement = recordTrial(r);
    } catch {
      r.rankError = true;
    }
    if (ownsSlot) clearSlot(trialSlotKey);
    return resultPanel();
  }
  if (ownsSlot) clearSlot();
  keys.clear();
  const won = r.state === "win";
  const record = (save.records[recordKey(r.mode, !!r.net, r.trip.region)] ??= {
    best: 0,
    kills: 0,
    wins: 0,
    round: 0,
  });
  r.newRecord = Math.floor(r.t) > record.best || r.kills > record.kills;
  record.best = Math.max(record.best, Math.floor(r.t));
  record.kills = Math.max(record.kills, r.kills);
  record.round = Math.max(record.round || 0, r.round);
  if (won) {
    record.wins++;
    save.wins++;
  }
  save.best = Math.max(save.best, Math.floor(r.t));
  save.bestKills = Math.max(save.bestKills, r.kills);
  discover(save, r);
  awardBadges(r);
  save.money += r.payout;
  storeSave();
  resultPanel();
}
function resultPanel() {
  const r = run;
  if (r.trial) return trialResult(r);
  if (r.sandbox)
    return panel(
      "result",
      "沙盒试炼结束",
      "<p>击败 " +
        r.kills +
        "　·　总伤害 " +
        scoreText(r.totalDamage) +
        '</p><p>本次试炼没有结算奖励，冒险存档已保留。</p><div class="row">' +
        button("重新试炼", "sandbox", "primary") +
        button("伤害统计", "report") +
        button("主菜单", "home") +
        "</div>",
      "",
      true,
    );
  panel(
    "result",
    r.state === "win" ? {forest:"森林重见光明",cave:"晶窟再现月辉",forge:"遗城重燃星火"}[r.trip.region] : r.state === "end" ? "冒险结束" : "蘑菇倒下了",
    `
 <div class="finale">
 <section class="portrait">
 <canvas id="podium" width="300" height="188"></canvas>
 <h3>${heroes[r.hero].name}　Lv.${r.level}</h3>
 <p>${r.focus ? reactions[r.focus].name : heroes[r.hero].talent}</p>
 <div>${Object.keys(catalog).filter(id=>r.l[id]).sort((a,b)=>r.l[b]-r.l[a]).slice(0,5).map(id=>'<span title="'+catalog[id].name+'">'+icon(catalog[id].icon)+'<b>'+r.l[id]+'</b></span>').join("")}</div>
 </section>
 <section class="outcome">
 <p>${regions[r.trip.region].name}　·　${modeLabel(r)}　·　${r.newRecord ? "刷新模式纪录！" : "本局战报"}</p>
 <div class="stat">生存 ${fmt(r.t)}　等级 ${r.level}　击败 ${r.kills}</div>
 <p>首领 ${r.bosses}　·　精英 ${r.eliteKills}　·　祭坛 ${r.shrines}　·　总伤害 ${scoreText(r.totalDamage)}</p>
 <p>宝匣 ${r.trip.opened}　·　奇遇 ${r.trip.completed}　·　购买 ${r.trip.purchases} 件</p>
 <div class="reward">${icon("coin")}金币 +${r.payout} <small>（${r.gold} × ${r.rules.coins}${r.growth.yield ? " × " + pct(1 + bonus(r.growth, "yield") / 100) : ""}）</small></div>
 <p class="foundLine">永久天赋 ${growthPoints(r.growth)} 级　·　新增收集 ${r.newFinds.length} 项${availableGift(save) ? "　·　收集册有奖励可领" : ""}</p>
 <p>${persistent ? "当前金币 " + save.money + "　·　累计通关 " + save.wins + " 次" : "本次进度仅保留在当前页面。"}</p>
 </section></div>
 <p class="medalReward">${r.earned.length ? "新成就 · " + r.earned.map((name) => "<span>" + name + "</span>").join(" ") : ""}${r.newCharm ? "<br>已解锁初始能力「双生孢子」" : ""}</p>
 <div class="row">${button("再来一局", "start", "primary")}${button("伤害统计", "report")}</div>
 <div class="row">${button("换个模式", "modes")}${button("收集册 C", "garden-log", availableGift(save) ? "selected" : "")}${button("主菜单", "home")}</div>`,
    "",
  );
  drawPodium(r);
}

function badgePanel() {
  panel(
    "badges",
    "冒险成就",
    `<p>已点亮 ${save.badges.length} / ${badges.length}　·　${save.charms.includes(badgeCharm) ? "已解锁初始能力「双生孢子」" : "点亮 5 枚徽章，解锁初始能力「双生孢子」"}</p>
 <div class="entries medals">${badges
   .map(([id, name, img, desc]) => {
     const earned = save.badges.includes(id);
     return `<div class="entry ${earned ? "earned" : ""}" style="--q:${earned ? "#ffda60" : "#a7bcb0"}">${icon(img)}<div><strong>${name}${earned ? " ✓" : ""}</strong><p>${desc}</p></div></div>`;
   })
   .join(
     "",
   )}</div><p class="help">每局结算时自动点亮达成的徽章</p><div class="row">${button("返回主菜单", "home")}</div>`,
    "home",
  );
}
function awardBadges(r) {
  r.earned = [];
  for (const [id, name, , , earned] of badges) {
    if (!save.badges.includes(id) && earned(r)) {
      save.badges.push(id);
      r.earned.push(name);
    }
  }
  if (save.badges.length >= 5 && !save.charms.includes(badgeCharm)) {
    save.charms.push(badgeCharm);
    r.newCharm = true;
  }
}

function resonancePanel(r) {
  const n = r.net;
  const elements = ["fire", "bolt", "gas"]
    .filter((id) => r.l[id])
    .map((id) => ({ fire: "灼烧", bolt: "传导", gas: "感染" })[id]);
  const cards = Object.entries(reactions)
    .map(([id, c], index) => {
      const on = c.pair.every((k) => r.l[k]),
        focused = r.focus === id;
      return `<section style="--tone:${c.color}" class="${on ? "lit" : ""}">
      <header>${c.pair.map((k) => icon(catalog[k].icon)).join("")}<strong>${c.name}</strong><b>${focused ? "主流派" : on ? "已激活" : "未集齐"}</b></header>
      <div>${c.pair.map((k) => '<span class="' + (r.l[k] ? "owned" : "") + '">' + catalog[k].name + "</span>").join(" ＋ ")}</div>
      <p>${c.desc}</p><small>触发 ${r.combos[id] || 0} 次　·　伤害 ${scoreText(r.damageLog[id] || 0)}</small>${button((focused ? "◆ " : "[" + (index + 1) + "] ") + c.bonus, "flow-" + id, focused ? "selected" : "", !on || r.settled)}</section>`;
    })
    .join("");
  return `<div class="flows">${cards}</div>
  <div class="rootInfo">${icon("colony")}<div><strong>菌丝网络　${n ? (n.active ? "扎根中" : "生长中") : "未开启"}</strong>
  ${n ? "　覆盖 " + pct(n.count / ROOT_COUNT) + "　小菇 " + n.sprouts + "　养分 " + n.food + "/" + NUTRIENTS + "　" + elements.join(" · ") : "　可在新游戏选择模式时按 N 开启"}
  <p>菌丝 1.5 秒扎根，站在上面攻速提高 15%，每秒回 1.5 生命。每 10 次击败长出小菇，强化当地伤害。</p></div>${n && r === run ? button("保存菌落图 P", "photo") : ""}</div>
  <p class="help">2 秒内命中同一目标触发共鸣，同种冷却 1.5 秒。按 1～4 选择一项已激活的流派加成。</p>`;
}
