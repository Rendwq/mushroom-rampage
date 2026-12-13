"use strict";
let featured = 0;
function showHeroes(i = save.hero) {
  featured = i;
  const h = heroes[i],
    owned = save.heroes.includes(i),
    equipped = i === save.hero;
  const choices = heroes
    .map(
      (
        hero,
        j,
      ) => `<button data-action="pickHero${j}" class="${j === i ? "current" : ""}" style="--tone:${hero.color}">
    ${icon(hero.icon)}<span>${hero.name}<small>${j === save.hero ? "出战中" : save.heroes.includes(j) ? "已解锁" : hero.price + " 金币"}</small></span><kbd>${j + 1}</kbd></button>`,
    )
    .join("");
  const gear = charms
    .map(([name, cost, id], j) =>
      button(
        (id ? icon(catalog[id].icon) : "") +
          name +
          (save.charms.includes(j) ? "" : j === badgeCharm ? " · 成就" : " · " + cost),
        "charm" + j,
        save.charm === j ? "selected" : "",
      ),
    )
    .join("");
  panel(
    "heroes",
    "英雄图鉴",
    `
    <div class="balance">${icon("coin")}${save.money}</div>
    <div class="roster">${choices}</div>
    ${heroSheet(i)}
    <div class="row tabs loadout"><strong>初始能力</strong>${gear}</div>
    <p id="notice" class="help">1 – 5 预览英雄　·　方向键选择按钮　·　金币购买后永久解锁　·　试用不影响冒险存档</p>
    <div class="row deploy">
      ${button("免费试用　B", "trial")}
      ${button(equipped ? "选择模式　Enter" : owned ? "设为出战　Enter" : "解锁并出战 · " + h.price + " 金币　Enter", equipped ? "modes" : "hero" + i, "primary")}
    </div>`,
    "home",
  );
}
function talentStatus(r) {
  const n = r.heroState.counter;
  switch (r.hero) {
    case 0:
      return "射击 " + n + " / 5";
    case 1:
      return n ? "剩余 " + (n / 60 / r.clockRate).toFixed(1) + " 秒" : "冲刺后生效";
    case 2:
      return "暴击 " + n + " / 4";
    case 3:
      return "伙伴 +" + gardenBonus(r);
    case 4:
      return "基础伤害 " + Math.ceil(r.maxHP * 0.5);
  }
}
function chargeText(r) {
  const h = r.heroState;
  return h.left
    ? (Math.ceil(h.left / 6 / r.clockRate) / 10).toFixed(1) + " 秒"
    : h.energy === fullCharge
      ? "就绪"
      : Math.floor(h.energy / 60) + "%";
}
function heroSheet(i, r) {
  const h = heroes[i];
  return `<div class="heroSheet" style="--tone:${h.color}">
    <div class="showcase">
      <div class="stars"></div>${icon(h.icon)}
      <strong>${h.name} <small>${h.role}</small></strong>
      <small>${h.desc}</small>
    </div>
    <div class="abilities">
      <section>${icon(h.icon)}<div><b>被动</b><strong>${h.talent}</strong>${r ? "<em>" + talentStatus(r) + "</em>" : ""}
      <p>${h.passive}</p></div></section>
      <section>${icon(h.art)}<div><b>大招 Q</b><strong>${h.skill}${r ? " · " + h.seconds / r.clockRate + " 秒" : ""}</strong><em>${r ? (r.heroState.left ? "剩余 " : "蓄能 ") + chargeText(r) + "　·　已用 " + r.heroState.casts + " 次" : "持续 " + h.seconds + " 秒"}</em>
      <p>${h.active}</p></div></section>
      <div class="synergy">推荐搭配${h.picks.map((id) => "<span>" + icon(catalog[id].icon) + catalog[id].name + (r ? " ×" + r.l[id] : "") + "</span>").join("")}</div>
    </div>
  </div>`;
}
function talentPanel(r) {
  return (
    heroSheet(r.hero, r) +
    `<p class="help">开局能量 ${r.sandbox || r.growth.awaken ? 100 : 60}%，每秒 +${2 * r.clockRate}%，击杀普通怪 +0.5%、精英 +5%、首领 +20%。大招期间暂停蓄能。</p>
  <p class="help">战斗按 Q 释放大招，按 H 查看本页。推荐卡抽取权重 ×1.5，进化卡依然优先。</p>`
  );
}
function initUltimate(r) {
  const btn = $("ultimate"),
    h = heroes[r.hero];
  btn.style.setProperty("--tone", h.color);
  btn.title = h.skill + " · " + h.active + "（H 查看天赋）";
  btn.innerHTML =
    icon(h.art) + `<span>${h.skill}<strong></strong><i></i><small></small></span><kbd>Q</kbd>`;
}
function updateUltimate(r) {
  const btn = $("ultimate"),
    h = r.heroState;
  btn.classList.toggle("charged", h.energy === fullCharge);
  btn.classList.toggle("casting", h.left > 0);
  btn.querySelector("strong").textContent = chargeText(r);
  btn.querySelector("small").textContent = heroes[r.hero].talent + " · " + talentStatus(r);
  btn.querySelector("i").style.width =
    (h.left ? h.left / (heroes[r.hero].seconds * 60) : h.energy / fullCharge) * 100 + "%";
}
function useUltimate() {
  if (screen !== "play") return;
  if (castUltimate(run)) updateUltimate(run);
  else if (!run.heroState.left) run.message("能量 " + chargeText(run) + " · 击败敌人加速蓄能");
}
