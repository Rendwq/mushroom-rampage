"use strict";
const saveKey = "mushrun.v1";
let save = {
  money: 0,
  mode: "normal",
  records: {},
  badges: [],
  best: 0,
  bestKills: 0,
  wins: 0,
  sound: true,
  heroes: [0],
  charms: [0],
  hero: 0,
  charm: 0,
};
let persistent = true;
try {
  Object.assign(save, JSON.parse(localStorage.getItem(saveKey) || "{}"));
} catch {
  persistent = false;
}
if (!Object.hasOwn(modes, save.mode)) save.mode = "normal";
save.records ??= {};
if (!save.records.normal) {
  if (save.bestKills >= 100 && !save.badges.includes("first")) save.badges.push("first");
  if (save.wins && !save.badges.includes("clear")) save.badges.push("clear");
}
save.records.normal ??= { best: save.best, kills: save.bestKills, wins: save.wins, round: 0 };
function storeSave() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(save));
  } catch {
    persistent = false;
  }
}
let audio,
  played = {};
function initAudio() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
}
function sound(id) {
  if (!audio || !save.sound) return;
  let now = audio.currentTime;
  if (now - (played[id] ?? -1) < 0.075) return;
  played[id] = now;
  const notes = {
    up: [523, 659, 784, 1046],
    select: [660, 880],
    lose: [392, 330, 262, 196],
    hurt: [135, 82],
    dash: [330, 440],
    xp: [1150],
    hit: [180],
  };
  (notes[id] || []).forEach((n, i) => {
    const osc = audio.createOscillator(),
      amp = audio.createGain(),
      at = now + i * 0.082,
      short = id === "xp" || id === "hit";
    osc.type = id === "hurt" ? "sawtooth" : short ? "sine" : "triangle";
    osc.frequency.setValueAtTime(n, at);
    osc.frequency.exponentialRampToValueAtTime(n * (short ? 0.6 : 1.02), at + 0.075);
    amp.gain.setValueAtTime(short ? 0.027 : 0.12, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + (short ? 0.085 : 0.3));
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(at);
    osc.stop(at + 0.34);
  });
}
const fmt = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((v) => String(v).padStart(2, "0")).join(":");
let run = null,
  screen = "home",
  cursor = -1,
  page = 0,
  prevScreen = "",
  lastUI = -1,
  lastRev = -1;
const modal = $("overlay");
document.querySelectorAll("[data-icon]").forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
function updateMenu() {
  refreshContinue();
  $("money").textContent = save.money;
  $("badges").innerHTML =
    icon("cup") + "成就 " + save.badges.length + "/" + badges.length + " <kbd>A</kbd>";
  $("best").textContent =
    "最佳生存  " +
    fmt(save.best) +
    "　·　击败 " +
    save.bestKills +
    (save.wins ? "　·　通关 " + save.wins + " 次" : "");
  $("sound").innerHTML = icon(save.sound ? "sound" : "mute");
  $("full").innerHTML = icon("full");
}
function hideModal() {
  cursor = -1;
  modal.hidden = true;
  modal.innerHTML = "";
  document.querySelectorAll(".focus").forEach((b) => b.classList.remove("focus"));
}
function home() {
  keys.clear();
  run = null;
  screen = "home";
  hideModal();
  $("home").hidden = false;
  $("tools").hidden = false;
  $("hud").hidden = true;
  updateMenu();
}
function start(restored = null) {
  initAudio();
  keys.clear();
  hideModal();
  $("home").hidden = true;
  $("tools").hidden = true;
  $("hud").hidden = false;
  screen = "play";
  run = restored ?? new Run(save.hero, save.charm, save.mode);
  acc = 0;
  $("profile").firstElementChild.innerHTML = icon(heroes[run.hero].icon);
  lastRev = lastUI = -1;
  sound("select");
  drawHUD();
  render(run);
  if (restored) {
    if (run.state === "draft") draftPanel();
    else if (run.state === "relic") relicPanel();
    else pause();
  } else if (!writeSlot()) {
    clearSlot();
    run.message(checkpointStatus);
  }
}
function panel(name, title, body, close = "", small = false) {
  screen = name;
  cursor = -1;
  modal.hidden = false;
  modal.innerHTML =
    '<section class="plate ' +
    (small ? "small" : "") +
    '">' +
    (close ? '<button class="close" data-action="' + close + '" aria-label="关闭">×</button>' : "") +
    "<h2>" +
    title +
    "</h2>" +
    body +
    "</section>";
}
function button(label, action, cls = "", disabled = false) {
  return (
    '<button data-action="' +
    action +
    '" class="' +
    cls +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    label +
    "</button>"
  );
}
function drawHUD() {
  const r = run;
  $("hp").firstElementChild.style.width = (100 * r.hp) / r.maxHP + "%";
  $("hp").lastElementChild.textContent = Math.ceil(r.hp) + " / " + r.maxHP;
  $("xp").firstElementChild.style.width = clamp((100 * r.xp) / r.need, 0, 100) + "%";
  $("level").textContent = "等级 " + r.level;
  $("timer").innerHTML =
    '<span style="color:' + r.rules.color + '">' + modeLabel(r) + "</span>" + fmt(r.t);
  const event = $("event");
  event.hidden = !r.shrine;
  if (r.shrine)
    event.textContent =
      "星辉祭坛　金圈内 " +
      (r.shrine.progress / 60).toFixed(1) +
      " / 3 秒　剩 " +
      Math.ceil((r.shrine.end - r.tick) / 60) +
      " 秒";
  $("gold").textContent = r.payout;
  $("kills").textContent = r.kills;
  $("dash").lastElementChild.textContent =
    r.cool > 0 ? "冲刺 " + r.cool.toFixed(1) + " 秒" : "空格  冲刺";
  const boss = r.enemies.find((e) => e.boss);
  $("boss").hidden = !boss;
  if (boss) {
    $("boss").firstElementChild.textContent = boss.name + "  " + Math.ceil(boss.hp);
    $("boss").lastElementChild.style.width = (100 * boss.hp) / boss.max + "%";
  }
  $("toast").hidden = r.t > r.until || !r.msg;
  $("toast").textContent = r.msg;
  $("tips").hidden = r.t > 13;
  $("tips").innerHTML = "<kbd>WASD</kbd> 移动　自动攻击　<kbd>Tab</kbd> 属性　<kbd>Esc</kbd> 暂停";
  if (lastRev !== r.revision) {
    lastRev = r.revision;
    const slots = Object.values(catalog).filter((c) => r.l[c.id]);
    $("belt").innerHTML =
      slots
        .slice(0, 19)
        .map(
          (c) =>
            '<div class="slot" style="--q:' +
            colors[c.q] +
            '">' +
            icon(c.icon) +
            "<span>" +
            r.l[c.id] +
            "</span></div>",
        )
        .join("") + (slots.length > 19 ? " +" + (slots.length - 19) : "");
  }
}
function draftPanel() {
  writeSlot();
  const r = run;
  panel(
    "draft",
    "升级！选择一项强化",
    "<p>等级 " +
      r.level +
      '　·　战斗已暂停</p><div class="cards">' +
      r.cards
        .map((id, i) => {
          const c = catalog[id],
            lv = r.l[id];
          const pair = recipes.find((a) => a[0] === id);
          return (
            '<button class="card" data-action="take' +
            i +
            '" style="--q:' +
            colors[c.q] +
            '"><kbd>' +
            (i + 1) +
            "</kbd><small>" +
            quality[c.q] +
            " · " +
            c.group +
            "</small>" +
            icon(c.icon) +
            "<strong>" +
            c.name +
            "</strong><p>" +
            c.desc +
            "</p><b>" +
            (pair
              ? catalog[pair[2]].name + " + " + catalog[pair[3]].name
              : lv
                ? "等级 " + lv + " → " + (lv + 1)
                : "新获得") +
            "</b></button>"
          );
        })
        .join("") +
      '</div><div class="row">' +
      button("刷新选项　R　(" + r.rolls + " 次)", "reroll", "", !r.rolls) +
      button("保存并退出", "saveExit") +
      '</div><p class="help">按 1 / 2 / 3 选择　·　按 Tab 查看已有道具</p>',
  );
}
function showHeroes() {
  panel(
    "heroes",
    "角色选择",
    "<p>每局携带一项初始能力　·　可用金币 " +
      save.money +
      '</p><div class="cards">' +
      heroes
        .map(
          (h, i) =>
            '<button class="card ' +
            (save.hero === i ? "selected" : "") +
            '" data-action="hero' +
            i +
            '" style="--q:' +
            colors[i] +
            '"><small>' +
            ["森林旅者", "风之使者", "雷电法师"][i] +
            "</small>" +
            icon(h.icon) +
            "<strong>" +
            h.name +
            "</strong><p>" +
            h.desc +
            "</p><b>" +
            (save.hero === i
              ? "已选择"
              : save.heroes.includes(i)
                ? "选择角色"
                : "解锁 · " + h.price + " 金币") +
            "</b></button>",
        )
        .join("") +
      '</div><h3>初始能力</h3><div class="row tabs">' +
      charms
        .map(([name, cost, id], i) =>
          button(
            (id ? icon(catalog[id].icon) : "") +
              name +
              (save.charms.includes(i) ? "" : i === badgeCharm ? " · 成就" : " · " + cost),
            "charm" + i,
            save.charm === i ? "selected" : "",
          ),
        )
        .join("") +
      '</div><p id="notice" class="help">购买后永久解锁，数字为所需金币。</p><div class="row">' +
      button("选择模式", "modes", "primary") +
      "</div>",
    "home",
  );
}
function unlock(type, i) {
  const list = type === "hero" ? save.heroes : save.charms;
  if (!list.includes(i)) {
    if (type === "charm" && i === badgeCharm) {
      $("notice").textContent = "点亮 5 枚冒险成就后解锁双生孢子。";
      return;
    }
    const cost = type === "hero" ? heroes[i].price : charms[i][1];
    if (save.money < cost) {
      $("notice").textContent = "金币不足，还需要 " + (cost - save.money) + " 枚金币。";
      return;
    }
    save.money -= cost;
    list.push(i);
  }
  const keyboard = cursor;
  save[type] = i;
  storeSave();
  updateMenu();
  showHeroes();
  if (keyboard >= 0) focusChoice(keyboard);
}
function showBook(n = 0) {
  page = (n + 6) % 6;
  const group = [
    skills,
    items.slice(0, 8),
    items.slice(8),
    specials,
    recipes,
    Object.keys(relics).map((id) => [id]),
  ][page];
  panel(
    "book",
    "道具图鉴",
    '<div class="row tabs">' +
      ["攻击技能", "被动道具 Ⅰ", "被动道具 Ⅱ", "特殊强化", "隐藏进化", "星辉遗物"]
        .map((s, i) => button(s, "page" + i, i === page ? "selected" : ""))
        .join("") +
      '</div><div class="entries">' +
      group
        .map((row) => {
          if (page === 5) {
            const item = relics[row[0]];
            return (
              '<div class="entry" style="--q:#ffda60">' +
              icon(item.icon) +
              "<div><strong>" +
              item.name +
              "</strong><p>" +
              item.desc +
              "</p></div></div>"
            );
          }
          const c = catalog[row[0]];
          return (
            '<div class="entry" style="--q:' +
            colors[c.q] +
            '">' +
            icon(c.icon) +
            "<div><strong>" +
            c.name +
            " · " +
            (page === 4 ? "进化" : quality[c.q]) +
            "</strong><p>" +
            (page === 4
              ? catalog[row[2]].name + " + " + catalog[row[3]].name + "<br>"
              : "最高 " + c.max + " 级　") +
            c.desc +
            "</p></div></div>"
          );
        })
        .join("") +
      '</div><p class="help">' +
      (page === 5
        ? "星辉祭坛在第 45 秒首次出现，遗物可以叠加。"
        : "两项能力各获得 1 级即可在下次升级时进化。") +
      '　← / → 翻页</p><div class="row">' +
      button("返回主菜单", "home") +
      "</div>",
    "home",
  );
}
function pause() {
  if (screen !== "play") return;
  keys.clear();
  run.state = "pause";
  writeSlot();
  panel(
    "pause",
    "冒险暂停",
    "<p>" +
      modeLabel(run) +
      "　·　" +
      (run.mode === "endless" ? "不断迎战，挑战生存纪录。" : "坚持 10 分钟，击败腐化树王。") +
      '</p><div class="stat">生存 ' +
      fmt(run.t) +
      "　击败 " +
      run.kills +
      "　金币 " +
      run.payout +
      '</div><p>WASD / 方向键 移动　·　空格 冲刺<br>Tab 查看属性　·　M 声音　·　F 全屏</p><div class="row">' +
      button("继续冒险", "resume", "primary") +
      '</div><div class="row">' +
      button("人物面板", "stats") +
      button("保存并退出", "saveExit") +
      button("结束并结算", "end") +
      "</div>",
    "resume",
    true,
  );
}
function resume() {
  hideModal();
  run.state = screen = "play";
}
function action(id) {
  if (/^mode\d$/.test(id)) return modePanel(modeIds[+id.at(-1)]);
  if (id.startsWith("detail")) return stats(+id.at(-1));
  if (id === "modes") return modePanel();
  if (id === "preview") return stats();
  if (id === "report") return stats(2);
  if (id === "saveExit") return saveAndExit();
  if (id === "cancel") return modePanel(selection);
  if (id === "launch" && readSlot()) return askReplace();
  if (id === "launch" || id === "replace") {
    save.mode = selection;
    storeSave();
    return start();
  }
  if (id.startsWith("take") || id.startsWith("relic")) {
    if (id.startsWith("relic")) run.claim(+id.at(-1));
    else run.take(+id.at(-1));
    drawHUD();
    if (run.state === "draft") draftPanel();
    else {
      resume();
      writeSlot();
    }
    return;
  }
  if (id.startsWith("page")) return showBook(+id.at(-1));
  if (/^(hero|charm)\d$/.test(id)) return unlock(id.slice(0, -1), +id.at(-1));
  switch (id) {
    case "home":
      home();
      break;
    case "start":
      start();
      break;
    case "resume":
      resume();
      break;
    case "stats":
      stats();
      break;
    case "back":
      back();
      break;
    case "reroll":
      run.reroll();
      draftPanel();
      break;
    case "end":
      run.state = "end";
      finish();
      break;
  }
}
function mute() {
  save.sound = !save.sound;
  storeSave();
  updateMenu();
  sound("select");
}
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {}
}
$("badges").onclick = badgePanel;
$("continue").onclick = () => {
  const slot = readSlot();
  if (slot) start(slot);
  else refreshContinue();
};
$("start").onclick = () => modePanel();
$("profile").onclick = () => stats();
$("heroes").onclick = showHeroes;
$("book").onclick = () => showBook();
$("sound").onclick = mute;
$("full").onclick = full;
$("pause").onclick = pause;
modal.onclick = (e) => {
  const b = e.target.closest("[data-action]");
  if (b && !b.disabled) action(b.dataset.action);
};
document.addEventListener("pointerdown", initAudio);
function controls() {
  return [
    ...(screen === "home" ? $("menu") : modal).querySelectorAll("button:not(:disabled):not(.close)"),
  ];
}
function focusChoice(i) {
  const list = controls();
  if (!list.length) return;
  cursor = (i + list.length) % list.length;
  list.forEach((b, j) => b.classList.toggle("focus", j === cursor));
}
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.code;
  if (k === "Space" || k === "Tab" || k === "Enter" || k.startsWith("Arrow")) e.preventDefault();
  if (e.repeat) return;
  initAudio();
  if (k === "KeyA" && screen === "home") return badgePanel();
  if (k === "KeyM") return mute();
  if (k === "KeyF") return full();
  if (k === "Escape") {
    if (screen === "replace") modePanel(selection);
    else if (screen === "play") pause();
    else if (screen === "pause") resume();
    else if (screen === "stats") back();
    else if (["heroes", "book", "result", "modes", "badges"].includes(screen)) home();
    return;
  }
  if (k === "Tab") {
    if (["play", "pause", "draft", "relic", "result", "modes"].includes(screen)) stats();
    else if (screen === "stats") back();
    return;
  }
  if (screen === "play") {
    if (k === "Space") run.wantDash = true;
    else keys.add(k);
    return;
  }
  if (screen === "modes") {
    if (/^(Digit|Numpad)[1-5]$/.test(k)) return modePanel(modeIds[+k.at(-1) - 1]);
    if (k.startsWith("Arrow"))
      return modePanel(
        modeIds[
          (modeIds.indexOf(selection) +
            modeIds.length +
            (["ArrowUp", "ArrowLeft"].includes(k) ? -1 : 1)) %
            modeIds.length
        ],
      );
    if (k === "Enter" || k === "NumpadEnter") return action("launch");
  }
  if (screen === "stats" && (k === "Enter" || k === "NumpadEnter")) return back();
  if (screen === "stats" && k.startsWith("Arrow"))
    return stats(detail + (["ArrowUp", "ArrowLeft"].includes(k) ? -1 : 1));
  if (screen === "draft" || screen === "relic") {
    if (k === "KeyR" && screen === "draft") {
      action("reroll");
      return;
    }
    if (/^(Digit|Numpad)[123]$/.test(k)) {
      action((screen === "draft" ? "take" : "relic") + (+k.at(-1) - 1));
      return;
    }
  }
  if (screen === "book" && ["ArrowLeft", "ArrowRight"].includes(k)) {
    showBook(page + (k === "ArrowLeft" ? -1 : 1));
    return;
  }
  if (k.startsWith("Arrow"))
    focusChoice(cursor < 0 ? 0 : cursor + (["ArrowUp", "ArrowLeft"].includes(k) ? -1 : 1));
  if (k === "Enter" || k === "NumpadEnter") controls()[Math.max(0, cursor)]?.click();
});
document.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("pagehide", writeSlot);
window.addEventListener("storage", (e) => {
  if (screen === "home" && e.key === slotKey) refreshContinue();
});
window.addEventListener("blur", () => {
  keys.clear();
  if (screen === "play") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (screen === "play") pause();
    else writeSlot();
  }
});
let last = performance.now(),
  acc = 0;
function frame(now) {
  let delta = Math.min(0.12, (now - last) / 1000);
  last = now;
  if (screen === "play") {
    acc += delta;
    while (acc >= STEP && run.state === "play") {
      run.step();
      acc -= STEP;
    }
    if (run.state === "play" && run.tick >= nextCheckpoint) writeSlot();
    render(run);
    if (run.tick - lastUI >= 5 || run.state !== "play") {
      drawHUD();
      lastUI = run.tick;
    }
    if (run.state !== "play") {
      if (run.state === "draft") draftPanel();
      else if (run.state === "relic") relicPanel();
      else finish();
    }
  } else {
    acc = 0;
    if (screen === "home") homeFrame(now / 1000);
  }
  requestAnimationFrame(frame);
}
makeLogo();
home();
requestAnimationFrame(frame);
