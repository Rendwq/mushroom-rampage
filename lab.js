"use strict";
function labPanel() {
  const r = run,
    s = r.sandbox;
  keys.clear();
  r.state = "lab";
  const item = s.item,
    c = piece(item),
    n = rank(r, item);
  const choices = [...Object.keys(catalog), ...Object.keys(relics)]
    .map(
      (id) =>
        '<option value="' +
        id +
        '" ' +
        (item === id ? "selected" : "") +
        ">" +
        (piece(id).group || "遗物") +
        " · " +
        piece(id).name +
        "　×" +
        rank(r, id) +
        "</option>",
    )
    .join("");
  const presets = Object.entries(reactions)
    .map(([id, flow]) => button(icon(flow.icon) + flow.name, "lab-" + id))
    .join("");
  panel(
    "lab",
    "沙盒试炼",
    `
    <div class="labIntro">${heroes[r.hero].name}　·　${modeLabel(r)}　·　${fmt(r.t)}　·　独立试验，不存档也不发放奖励</div>
    <div class="workbench">
    <h3>快速搭配 <small>叠加两项技能至 3 级</small></h3>
    <div class="row">${presets}</div>
    <h3>装备调试 <small>按 I 选择技能、道具、进化、遗物或神器</small></h3>
    <div class="row">${icon(c.icon)}<select aria-label="调试装备" id="labItem">${choices}</select>
    ${button("−", "lab-less", "", n <= +(item === "spore"))}<b>${n}</b>${button("＋", "lab-more", "", n >= (c.max ?? 99))}
    ${button(isFinite(c.max) ? "满级" : "＋10", "lab-max", "", n >= (c.max ?? 99))}</div>
    <p>${c.desc}</p>
    <h3>战场控制 <small>时间跳转会清空当前敌人和地面掉落</small></h3>
    <div class="row">
    ${button("无敌 " + (s.god ? "开" : "关"), "lab-god", s.god ? "selected" : "")}
    ${button("锁级 " + (s.auto ? "开" : "关"), "lab-auto", s.auto ? "selected" : "")}
    ${button("速度 ×" + s.speed, "lab-speed")}${button("恢复生命", "lab-heal")}${button("充能 R", "lab-charge", "", r.heroState.energy === fullCharge)}${button("试选升级", "lab-up")}</div>
    <div class="row">${button("跳到 04:00", "lab-240")}${button("跳到 10:00", "lab-600")}${button("召唤蛛后", "lab-queen")}${button("召唤树王", "lab-king")}
    ${button("养分 +30", "lab-grow", "", !r.net)}</div>
    </div>
    <div class="row">${button("退出沙盒", "home")}${button("魔物图鉴　G", "guide")}${button("地图传送　V", "atlas")}${button("进入战场　F2", "resume", "primary")}</div>
    <p class="help">F2 调出沙盒　·　Tab 查看属性　·　V 地图传送　·　锁级时暂停自动升级与祭坛</p>`,
    "resume",
  );
  $("labItem").onchange = (e) => {
    s.item = e.target.value;
    labPanel();
  };
}
function setLabRank(r, id, value) {
  const table = relics[id] ? r.relics : r.l;
  const n = clamp(value, Number(id === "spore"), piece(id).max ?? 99);
  if (id === "sun") r.rolls = Math.max(0, r.rolls + n - table[id]);
  table[id] = n;
  if (id === "guard") r.shield = !!n;
  if (id === "revive") r.usedLife = false;
  for (const [result, , a, b] of recipes) {
    if (id === result && n) {
      r.l[a] ||= 1;
      r.l[b] ||= 1;
    }
    if (!r.l[a] || !r.l[b]) r.l[result] = 0;
  }
  syncFlow(r);
  r.hp = Math.min(r.hp, r.maxHP);
  r.revision++;
}
function labJump(r, seconds) {
  const before = r.tick;
  r.tick = seconds * 60 - 1;
  r.t = r.tick * STEP;
  r.wave = waves.findIndex(([time]) => time === seconds) - 1;
  r.cd = {};
  r.heroState.left = r.heroState.pending = r.heroState.counter = 0;
  chargeHero(r, fullCharge);
  r.shieldCD = r.inv = r.dash = r.cool = r.until = r.spawnClock = r.pulses = 0;
  r.curse = r.shrine = null;
  r.trip.gateReady = Math.max(0, r.trip.gateReady + r.tick - before);
  for (const f of r.trip.fields) f.ready = Math.max(0, f.ready + r.tick - before);
  r.hazards = [];
  r.webUntil = 0;
  for (const key of [...Object.keys(entityKinds), "effects"]) clean(r[key], () => true);
  if (r.net)
    for (const c of r.net.cells)
      if (c) {
        c.at = Math.max(0, c.at + r.tick - before);
        if (c.bloom) c.bloom = Math.max(1, c.bloom + r.tick - before);
      }
  r.grid.rebuild(r.enemies);
  r.t = ++r.tick * STEP;
  r.director();
  r.grid.rebuild(r.enemies);
  lastUI = -1;
}
function labAction(cmd) {
  const r = run,
    s = r.sandbox;
  if (!s || screen !== "lab") return;
  if (reactions[cmd]) {
    for (const id of reactions[cmd].pair) setLabRank(r, id, Math.max(3, r.l[id]));
    s.item = reactions[cmd].pair[0];
  } else
    switch (cmd) {
      case "max":
      case "more":
      case "less":
        setLabRank(
          r,
          s.item,
          cmd === "max"
            ? isFinite(piece(s.item).max)
              ? piece(s.item).max
              : rank(r, s.item) + 10
            : rank(r, s.item) + (cmd === "more" ? 1 : -1),
        );
        break;
      case "speed":
        s.speed = s.speed === 4 ? 0.5 : s.speed * 2;
        break;
      case "god":
        s.god = !s.god;
        break;
      case "auto":
        s.auto = !s.auto;
        break;
      case "charge":
        r.heroState.left = 0;
        chargeHero(r, fullCharge);
        break;
      case "heal":
        r.hp = r.maxHP;
        break;
      case "grow":
        if (r.net) for (let i = 0; i < 30; i++) nourish(r);
        break;
      case "240":
      case "600":
        labJump(r, Number(cmd));
        break;
      case "queen":
      case "king":
        r.spawn(cmd === "queen" ? 8 : 9, false, 330);
        break;
      case "up": {
        const auto = s.auto;
        s.auto = false;
        r.xp = r.need;
        r.upgrade();
        s.auto = auto;
        return draftPanel();
      }
    }
  drawHUD();
  render(r);
  labPanel();
}
