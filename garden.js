"use strict";
let treeOrigin = "home",
  twig = 0,
  shelf = 0,
  specimen = 0;
const wallet = () => '<div class="balance">' + icon("coin") + save.money + "</div>";
const gardenHelp = (text) =>
  '<p class="help">' + (persistent ? text : "本地存储不可用，本次变动可能无法保留。") + "</p>";
function openTree() {
  treeOrigin = screen;
  if (screen === "play") {
    keys.clear();
    run.state = "pause";
    writeSlot();
  }
  treePanel(0);
}
function leaveTree() {
  if (treeOrigin === "play") return resume();
  if (treeOrigin === "pause") {
    screen = "play";
    return pause();
  }
  home();
}
function treeColumn(g, i, ranks) {
  const nodes = talents.slice(i * 4, i * 4 + 4);
  const bars = nodes
    .map((n, j) => {
      const level = ranks[n.id],
        active = n.requires.every((id) => ranks[id]);
      const pips = n.costs.map((_, k) => '<i class="' + (k < level ? "lit" : "") + '"></i>').join("");
      return button(
        icon(n.icon) + "<span>" + n.name + "</span><small>" + pips + "</small>",
        "garden-node" + (4 * i + j),
        "bud bud" +
          j +
          (level ? " grown" : "") +
          (active ? "" : " dormant") +
          (twig === 4 * i + j ? " marked" : ""),
      );
    })
    .join("");
  return `<div class="grove" style="--tone:${g.tone}">
    <h3><kbd>${i + 1}</kbd>${g.name}<small>${nodes.reduce((v, n) => v + ranks[n.id], 0)} / 8</small></h3>
    <div class="branchMap">
    <svg viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true">
      ${[1, 2]
        .map((j) => {
          const x = j === 1 ? 26 : 74;
          return `<path class="${ranks[nodes[0].id] ? "lit" : ""}" d="M50 125 V101 H${x} V75"/>
        <path class="${ranks[nodes[j].id] ? "lit" : ""}" d="M${x} 75 V49 H50"/><path class="${ranks[nodes[1].id] && ranks[nodes[2].id] ? "lit" : ""}" d="M50 49 V25"/>`;
        })
        .join("")}
    </svg>${bars}</div></div>`;
}
function treePanel(index) {
  twig = index;
  const preview = treeOrigin !== "home",
    ranks = preview ? run.growth : save.growth,
    n = talents[twig],
    level = ranks[n.id],
    cost = n.costs[level],
    spent = growthSpent(ranks);
  const missing = n.requires.filter((key) => !ranks[key]).map((key) => talentById[key].name);
  const status = missing.length
    ? "前置未满足"
    : !cost
      ? "已满级"
      : cost > save.money
        ? "还差 " + (cost - save.money) + " 金币"
        : "升级 · " + cost + " 金币";
  const fmtLevel = (v) => "+" + Number((v * n.step).toFixed(2)) + n.unit;
  const hint = preview
    ? n.id === "rebirth" && run.usedBud
      ? "本局复生已使用"
      : run.sandbox
        ? "沙盒固定为零天赋"
        : run.trial
          ? "试炼固定为零天赋"
          : "本局沿用开局时的天赋"
    : missing.length
      ? "先将" + missing.join("和") + "升到 1 级"
      : level
        ? "已投入 " + n.costs.slice(0, level).reduce((a, b) => a + b, 0) + " 金币"
        : "点亮需要 " + cost + " 金币";
  panel(
    "growth",
    preview ? "本局天赋" : "永久天赋",
    `
    ${preview ? "" : wallet()}
    <div class="gardenMeta"><span>天赋等级 <b>${growthPoints(ranks)} / 24</b></span>累计投入 <b>${spent}</b> 金币${preview ? "" : button("洗点　R", "garden-reset", "", !spent)}</div>
    <div class="planting">
      ${groves.map((g, i) => treeColumn(g, i, ranks)).join("")}
      <aside class="plantInfo" style="--tone:${n.tone}">
        <div class="badgeArt">${icon(n.icon)}</div>
        <small>${n.branch} · ${["根基", "分支", "分支", "树冠"][n.pos]}</small>
        <strong>${n.name}　${level} / ${n.costs.length}</strong>
        <div class="growthEffect">${n.stat}<b>${fmtLevel(level)}${cost && !preview ? "　→　" + fmtLevel(level + 1) : ""}</b></div>
        <p>${n.tip || "每级" + n.stat + " " + fmtLevel(1) + "，所有英雄共享。"}</p>
        <small>${hint}</small>
        ${preview ? button("返回　T", "garden-close") : button(status, "garden-buy", "primary", !!missing.length || !cost || cost > save.money)}
      </aside>
    </div>
    ${gardenHelp(preview ? "方向键查看详情　·　回到主菜单可更改永久天赋　·　T / Esc 返回" : "1 – 3 选系　·　方向键选择　·　Enter 升级　·　洗点全额返还　·　" + (save.growthOff ? "新冒险天赋已关闭，在模式页按 T 开启" : "仅影响新冒险，模式页按 T 可关闭"))}`,
    "garden-close",
  );
}
function askRefund() {
  const value = growthSpent(save.growth);
  if (!value) return;
  panel(
    "refund",
    "重置全部天赋",
    `<p>清空三系共 ${growthPoints(save.growth)} 级天赋，返还全部投入。</p>
    <div class="reward">${icon("coin")} +${value} 金币</div>
    <p>英雄、初始能力、收集册和已保存的冒险都会保留。</p>
    <div class="row">${button("取消　Esc", "garden-cancel")}${button("确认洗点　Enter", "garden-confirm", "primary")}</div>`,
    "garden-cancel",
    true,
  );
}
function shelfCols(i) {
  return [4, 5, 6, 6, 2][i];
}
function leaveAlbum() {
  if (run?.settled) return resultPanel();
  home();
}
function saveGarden() {
  storeSave();
  $("money").textContent = save.money;
  $("album").classList.toggle("giftReady", !!availableGift(save));
  sound("select");
}
function openAlbum(group = 0, pos = 0) {
  shelf = (group + collectionGroups.length) % collectionGroups.length;
  const [title, list] = collectionGroups[shelf];
  specimen = (pos + list.length) % list.length;
  const item = list[specimen],
    got = save.collection[item.key],
    count = Object.keys(save.collection).length,
    total = collectionList.length,
    next = nextGift(save);
  const tabs = collectionGroups
    .map(([name, items], i) =>
      button(
        name + "　" + items.filter((c) => save.collection[c.key]).length + "/" + items.length,
        "garden-tab" + i,
        i === shelf ? "selected" : "",
      ),
    )
    .join("");
  const cells = list
    .map((c, i) =>
      button(
        icon(c.icon) + "<span>" + c.name + "</span>",
        "garden-item" + i,
        "sample" +
          (run?.newFinds.includes(c.key) ? " found" : "") +
          (save.collection[c.key] ? " inked" : "") +
          (i === specimen ? " marked" : ""),
      ),
    )
    .join("");
  const stages = giftLevels
    .map(
      ([n, gold]) =>
        `<div class="${save.claimed.includes(n) ? "collected" : count >= n ? "available" : ""}"><b>${n} 项</b><small>${save.claimed.includes(n) ? "已领取" : icon("coin") + " " + gold}</small></div>`,
    )
    .join("");
  const extra = shelf === 1 ? "首次出现约 " + fieldNotes[specimen][0] + "。" : "";
  panel(
    "album",
    "森林收集册",
    `
    ${wallet()}
    <div class="row tabs shelfTabs">${tabs}</div>
    <div class="archive">
      <div class="shelf group${shelf}" style="--cols:${shelfCols(shelf)}">${cells}</div>
      <aside class="plantInfo" style="--tone:${got ? "#96f6b9" : "#ffdb7b"}">
        <div class="badgeArt">${icon(item.icon)}</div>
        <small>${item.group || title}　·　${run?.newFinds.includes(item.key) ? "本局新收集" : got ? "已收集" : "待收集"}</small>
        <strong>${item.name}</strong>
        <p>${item.desc}</p>
        <div class="clue">${extra}${item.hint}</div>
      </aside>
    </div>
    <div class="prizeTrack"><strong>${count} / ${total}<small>总进度</small></strong>${stages}
    ${button(next ? (count >= next[0] ? "领奖　Enter" : "还差 " + (next[0] - count) + " 项") : "全部领取", "garden-gift" + next?.[0], "primary", !availableGift(save))}</div>
    ${gardenHelp("Q / E 或 1 – 5 切换分类　·　方向键选择　·　正式冒险存档或结算时记录　·　C / Esc 返回")}`,
    "garden-back",
  );
}
function gardenAction(id) {
  if (screen === "result" && id === "log" && !run.sandbox && !run.trial) {
    const latest = run.newFinds.at(-1);
    const tab = collectionGroups.findIndex(([, items]) => items.some((c) => c.key === latest));
    return tab < 0
      ? openAlbum()
      : openAlbum(
          tab,
          collectionGroups[tab][1].findIndex((c) => c.key === latest),
        );
  }
  if (screen === "album" && id === "back") return leaveAlbum();
  if (screen === "album") {
    if (id.startsWith("tab")) return openAlbum(+id.slice(3));
    if (id.startsWith("item")) return openAlbum(shelf, +id.slice(4));
    if (id.startsWith("gift") && claimGift(save, +id.slice(4))) {
      saveGarden();
      openAlbum(shelf, specimen);
    }
    return;
  }
  if (screen === "refund") {
    if (id === "confirm" && refundGrowth(save)) {
      saveGarden();
    }
    return treePanel(twig);
  }
  if (screen !== "growth") return;
  if (id === "close") return leaveTree();
  if (id.startsWith("node")) return treePanel(+id.slice(4));
  if (treeOrigin !== "home") return;
  if (id === "reset") return askRefund();
  if (id === "buy" && buyTalent(save, talents[twig].id)) {
    saveGarden();
    treePanel(twig);
  }
}
function gardenKey(k) {
  const enter = k === "Enter" || k === "NumpadEnter",
    digit = /^(Digit|Numpad)[1-5]$/.test(k) ? +k.at(-1) : 0;
  if (screen === "refund") {
    if (k === "Escape" || enter) gardenAction(enter ? "confirm" : "cancel");
    return;
  }
  if (screen === "album") {
    if (k === "Escape" || k === "KeyC") return leaveAlbum();
    if (enter) return gardenAction("gift" + nextGift(save)?.[0]);
    if (digit) return openAlbum(digit - 1);
    if (k === "KeyQ" || k === "KeyE") return openAlbum(shelf + (k === "KeyE" ? 1 : -1));
    const shift = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -shelfCols(shelf),
      ArrowDown: shelfCols(shelf),
    }[k];
    if (shift) {
      const len = collectionGroups[shelf][1].length;
      let next = specimen + shift;
      if (k === "ArrowDown" && next >= len) next = specimen % shelfCols(shelf);
      if (k === "ArrowUp" && next < 0)
        next = specimen + Math.floor((len - 1 - specimen) / shelfCols(shelf)) * shelfCols(shelf);
      return openAlbum(shelf, next);
    }
    return;
  }
  if (k === "Escape" || k === "KeyT") return leaveTree();
  if (enter) return gardenAction("buy");
  if (k === "KeyR") return gardenAction("reset");
  if (digit && digit <= 3) return treePanel((digit - 1) * 4);
  const { tree, pos } = talents[twig],
    root = tree * 4;
  if (k === "ArrowUp") return treePanel(root + [1, 3, 3, 0][pos]);
  if (k === "ArrowDown") return treePanel(root + [3, 0, 0, 1][pos]);
  if (k === "ArrowRight" || k === "ArrowLeft") {
    const d = k === "ArrowRight" ? 1 : -1;
    if (pos === 1 || pos === 2)
      return treePanel((twig + d * (pos === (d === 1 ? 1 : 2) ? 1 : 3) + 12) % 12);
    treePanel((twig + d * 4 + 12) % 12);
  }
}
