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
if (!Array.isArray(save.heroes)) save.heroes = [0];
if (!heroes[save.hero] || !save.heroes.includes(save.hero)) save.hero = 0;
networkChoice = !!save.network;
regionChoice = regionIds.includes(save.region) ? save.region : "forest";
save.records ??= {};
if (!save.records.normal) {
  if (save.bestKills >= 100 && !save.badges.includes("first")) save.badges.push("first");
  if (save.wins && !save.badges.includes("clear")) save.badges.push("clear");
}
save.records.normal ??= { best: save.best, kills: save.bestKills, wins: save.wins, round: 0 };
initGrowth(save);
function storeSave() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(save));
    persistent = true;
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
  $("album").classList.toggle("giftReady", !!availableGift(save));
  $("album").title =
    "已收集 " +
    Object.keys(save.collection).length +
    " / " +
    collectionList.length +
    (availableGift(save) ? " · 有奖励可领取" : "");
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
function start(restored = null, sandbox = false, hero = save.hero, freshTrial = false) {
  initAudio();
  keys.clear();
  hideModal();
  $("home").hidden = true;
  $("tools").hidden = true;
  $("hud").hidden = false;
  screen = "play";
  run =
    restored ??
    new Run(
      hero,
      save.charm,
      sandbox ? selection : save.mode,
      networkChoice,
      regionChoice,
      sandbox ? undefined : activeGrowth(save),
    );
  if (!run.trial) {
    regionChoice = run.trip.region;
    networkChoice = !!run.net;
  }
  if (sandbox) run.sandbox = { god: true, speed: 1, item: "fire", auto: true };
  slotWarning = "";
  ownsSlot = !!restored && !freshTrial;
  if (sandbox) chargeHero(run, fullCharge);
  initUltimate(run);
  $("lab").hidden = !sandbox;
  $("roots").hidden = !run.net;
  acc = 0;
  $("profile").firstElementChild.innerHTML = icon(heroes[run.hero].icon);
  lastRev = lastUI = -1;
  sound("select");
  drawHUD();
  render(run);
  if (sandbox) return labPanel();
  if (restored && !freshTrial) {
    if (run.state === "visit") visitPanel();
    else if (run.state === "draft") draftPanel();
    else if (run.state === "relic") relicPanel();
    else pause();
  } else if (!writeSlot()) {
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
  $("storageWarn").hidden = !slotWarning;
  $("storageWarn").textContent = slotWarning;
  drawRadar(r);
  updateUltimate(r);
  $("hp").firstElementChild.style.width = (100 * r.hp) / r.maxHP + "%";
  $("hp").lastElementChild.textContent = Math.ceil(r.hp) + " / " + r.maxHP;
  $("xp").firstElementChild.style.width = clamp((100 * r.xp) / r.need, 0, 100) + "%";
  $("level").textContent = "等级 " + r.level;
  $("timer").innerHTML =
    '<span style="color:' + r.rules.color + '">' + modeLabel(r) + "</span>" + fmt(r.elapsed);
  if (r.net) {
    const n = r.net;
    $("roots").innerHTML =
      icon("colony") +
      "<span>" +
      (n.active ? "扎根 · 攻速 ↑" : "菌丝生长中") +
      "　小菇 " +
      n.sprouts +
      "<small>养分 " +
      n.food +
      " / " +
      NUTRIENTS +
      ' <i style="--p:' +
      pct(n.food / NUTRIENTS) +
      '"></i></small></span>';
    $("roots").classList.toggle("active", n.active);
  }
  if (r.sandbox) $("lab").textContent = "F2 沙盒　×" + r.sandbox.speed + "　" + fps + " FPS";
  const event = $("event");
  const intermission = r.trial?.id === "rush" && r.trial.nextBoss > r.tick;
  event.hidden = !r.shrine && !intermission;
  if (intermission)
    event.textContent =
      "下一战 · " +
      types[rushWaves[r.bosses][0]][1] +
      "　" +
      Math.ceil((r.trial.nextBoss - r.tick) / 60) +
      " 秒";
  else if (r.shrine)
    event.textContent =
      "星辉祭坛　金圈内 " +
      (r.shrine.progress / 60 / r.clockRate).toFixed(1) +
      " / " +
      3 / r.clockRate +
      " 秒　剩 " +
      Math.ceil((r.shrine.end - r.tick) / 60 / r.clockRate) +
      " 秒";
  $("gold").hidden = $("gold").previousElementSibling.hidden = !!r.trial;
  $("gold").textContent = r.payout;
  $("kills").textContent = r.kills;
  $("dash").lastElementChild.textContent =
    r.cool > 0 ? "冲刺 " + (r.cool / r.clockRate).toFixed(1) + " 秒" : "空格  冲刺";
  $("dash").className = r.cool > 0 ? "charging" : "ready";
  $("dash").style.setProperty("--charged", pct(clamp(1 - r.cool / r.dashCD, 0, 1)));
  const boss = r.enemies.find((e) => e.boss && e.cast) || r.enemies.find((e) => e.boss);
  $("boss").hidden = !boss;
  if (boss) {
    $("boss").firstElementChild.textContent =
      boss.name + "　" + stageNames[boss.phase - 1] + "　" + Math.ceil(boss.hp);
    $("boss").classList.toggle("furious", boss.phase === 3);
    $("cast").classList.toggle("imminent", boss.finishAt - r.tick <= 30 * r.clockRate);
    $("cast").textContent = boss.cast
      ? casts[boss.cast][0] +
        "　·　" +
        casts[boss.cast][1] +
        "　" +
        Math.max(0, (boss.finishAt - r.tick) / 60 / r.clockRate).toFixed(1) +
        " 秒"
      : "";
    $("boss").lastElementChild.style.width = (100 * boss.hp) / boss.max + "%";
  }
  $("toast").hidden = !!boss?.cast || r.t > r.until || !r.msg;
  $("toast").textContent = r.msg;
  drawGuidance(r, boss, event);
  if (lastRev !== r.revision) {
    lastRev = r.revision;
    const slots = [
      ...Object.keys(catalog).filter((id) => r.l[id]),
      ...Object.keys(relics).filter((id) => r.relics[id]),
    ];
    $("belt").innerHTML =
      slots
        .slice(0, 19)
        .map(
          (id) =>
            '<button class="slot" data-id="' +
            id +
            '" aria-label="' +
            piece(id).name +
            '" style="--q:' +
            hue(id) +
            '">' +
            icon(piece(id).icon) +
            "<span>" +
            rank(r, id) +
            "</span></button>",
        )
        .join("") +
      (slots.length > 19 ? '<button class="moreGear">+' + (slots.length - 19) + "</button>" : "");
  }
}
function draftPanel() {
  rewardPanel(false);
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
  showHeroes(featured);
  if (keyboard >= 0) focusChoice(keyboard);
}
function pause() {
  if (screen !== "play") return;
  keys.clear();
  if (run.sandbox) return labPanel();
  run.state = "pause";
  writeSlot();
  panel(
    "pause",
    run.trial ? "试炼暂停" : "冒险暂停",
    "<p>" +
      regions[run.trip.region].name +
      " · " +
      modeLabel(run) +
      "　·　" +
      (run.trial
        ? "<br>" + trialRules[run.trial.id].goal
        : run.mode === "endless"
          ? "不断迎战，挑战生存纪录。"
          : "坚持 10 分钟，击败腐化树王。") +
      '</p><div class="stat">生存 ' +
      fmt(run.elapsed) +
      "　击败 " +
      run.kills +
      (run.trial ? "　首领 " + run.bosses : "　金币 " + run.payout) +
      '</div><p>WASD / 方向键 移动　·　空格 冲刺　·　Q 大招<br>V 地图　·　E 互动　·　H 英雄　·　T 天赋　·　G 魔物</p>' +
      (slotWarning ? '<p class="saveError">' + slotWarning + '</p>' : '') +
      '<div class="row">' +
      button(run.trial ? "继续试炼" : "继续冒险", "resume", "primary") +
      button("冒险指南　F1", "manual") +
      '</div><div class="row">' +
      button("清爽画面　K　" + (display.clear ? "开" : "关"), "help-clear", display.clear ? "selected" : "") +
      '</div><div class="row">' +
      button("人物面板", "stats") +
      button("保存并退出", "saveExit") +
      button(run.trial ? "弃赛不上榜" : "结束并结算", "end") +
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
  if (id === "manual") return openManual();
  if (id.startsWith("help-")) return manualAction(id.slice(5));
  if (id.startsWith("arena-")) return arenaAction(id.slice(6));
  if (id === "growthSwitch" && screen === "modes") {
    save.growthOff = !save.growthOff;
    storeSave();
    return modePanel(selection);
  }
  if (id.startsWith("garden-")) return gardenAction(id.slice(7));
  if (id === "atlas") return atlasPanel();
  if (id.startsWith("trip-")) return tripAction(id.slice(5));
  if (id.startsWith("region")) {
    regionChoice = regionIds[Number(id.at(-1))];
    return modePanel(selection);
  }
  if (id === "guide") return openGuide();
  if (id.startsWith("guide-")) return guideAction(id);
  if (/^mode\d$/.test(id)) return modePanel(modeIds[+id.at(-1)]);
  if (id.startsWith("detail")) return stats(+id.at(-1));
  if (id === "photo" && run?.net) return colonyPhoto(run);
  if (id.startsWith("flow-")) {
    const key = id.slice(5);
    if (run && !run.settled && reactions[key]?.pair.every((k) => run.l[k])) {
      run.focus = key;
      run.revision++;
      writeSlot();
      stats(3);
    }
    return;
  }
  if (id === "network") {
    networkChoice = !networkChoice;
    return modePanel(selection);
  }
  if (id.startsWith("pickHero")) return showHeroes(+id.at(-1));
  if (id === "trial") {
    selection = save.mode;
    return start(null, true, featured);
  }
  if (id === "sandbox") return start(null, true, run?.sandbox ? run.hero : save.hero);
  if (id.startsWith("lab-")) return labAction(id.slice(4));
  if (id === "modes") return modePanel();
  if (id === "preview") return stats();
  if (id === "report") return stats(2);
  if (id === "saveExit") return saveAndExit();
  if (id === "cancel") return modePanel(selection);
  if (id === "launch" && readSlot()) return askReplace();
  if (id === "launch" || id === "replace") {
    save.mode = selection;
    save.network = networkChoice;
    save.region = regionChoice;
    storeSave();
    return start();
  }
  if (id === "decline" || id.startsWith("take") || id.startsWith("relic")) {
    if (id.startsWith("relic")) run.claim(+id.at(-1));
    else if (id === "decline") run.declineArtifact();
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
$("guide").onclick = () => openGuide();
$("manual").onclick = () => openManual();
$("badges").onclick = badgePanel;
$("continue").onclick = () => {
  const slot = readSlot();
  if (slot) start(slot);
  else refreshContinue();
};
$("radar").onclick = () => atlasPanel();
$("interact").onclick = () => tripAction("use");
$("roots").onclick = () => stats(3);
$("lab").onclick = labPanel;
$("start").onclick = () => modePanel();
$("trials").onclick = () => openArena();
$("profile").onclick = () => stats();
$("growth").onclick = () => openTree();
$("album").onclick = () => openAlbum();
$("heroes").onclick = () => showHeroes();
$("ultimate").onclick = useUltimate;
$("book").onclick = () => showBook();
$("sound").onclick = mute;
$("full").onclick = full;
$("pause").onclick = pause;
$("belt").onclick = (e) => {
  if (screen === "play") stats(1, e.target.closest("button")?.dataset.id);
};
modal.onpointermove = (e) => {
  const item = e.target.closest("[data-item]");
  if (item && Number(item.dataset.item) !== journalIndex) selectEntry(+item.dataset.item);
};
modal.onclick = (e) => {
  const item = e.target.closest("[data-item]");
  if (item) return selectEntry(+item.dataset.item);
  const b = e.target.closest("[data-action]");
  if (b && !b.disabled) action(b.dataset.action);
};
document.addEventListener("pointerdown", initAudio);
function controls() {
  return [
    ...(screen === "home" ? $("menu") : modal).querySelectorAll(
      "button:not(:disabled):not(.close)",
    ),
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
  if (e.target.tagName === "SELECT" && !["Escape", "F2", "Tab"].includes(k)) return;
  if (k === "Space" || k === "Tab" || k === "Enter" || k === "F1" || k.startsWith("Arrow")) e.preventDefault();
  if (e.repeat) return;
  initAudio();
  if (screen === "manual" && !["KeyM","KeyF"].includes(k)) return manualKey(k);
  if (["home", "play", "pause", "modes"].includes(screen) && k === "F1") return openManual();
  if (["play", "pause"].includes(screen) && k === "KeyK") return toggleDisplay("clear");
  if (screen === "home" && k === "KeyJ") return openArena();
  if (["arena", "trialReplace"].includes(screen) && !["KeyM", "KeyF"].includes(k))
    return arenaKey(k);
  if (screen === "atlas") {
    if (k === "Escape" || k === "KeyV") return leaveAtlas();
    if (k === "Enter" || k === "NumpadEnter") return tripAction("track");
    if (k === "KeyT") return tripAction("travel");
    if (k.startsWith("Arrow")) return mapArrow(k);
    if (k !== "KeyM" && k !== "KeyF") return;
  }
  if (screen === "visit") {
    if (k === "Escape") return tripAction("exit");
    if (/^(Digit|Numpad)[123]$/.test(k)) return tripAction("buy" + (+k.at(-1) - 1));
  }
  if (k === "KeyV" && ["play", "lab", "pause"].includes(screen)) return atlasPanel();
  if (screen === "play" && k === "KeyE" && nearbyNode(run) >= 0) return tripAction("use");
  if (screen === "guide") {
    if (["KeyG", "Escape"].includes(k)) return closeGuide();
    if (["ArrowLeft", "ArrowRight"].includes(k))
      return openGuide(guideTab + (k === "ArrowLeft" ? -1 : 1));
    if (["ArrowUp", "ArrowDown"].includes(k))
      return openGuide(guideTab, guidePos + (k === "ArrowUp" ? -1 : 1));
    if (run?.sandbox && /^(Digit|Numpad)[123]$/.test(k))
      return guideAction("guide-call" + (Number(k.at(-1)) - 1));
    if (k === "Enter") return run?.sandbox ? guideAction("guide-call0") : closeGuide();
    return;
  }
  if (["growth", "refund", "album"].includes(screen) && !["KeyM", "KeyF"].includes(k))
    return gardenKey(k);
  if (k === "KeyT" && screen === "modes") return action("growthSwitch");
  if (k === "KeyT" && ["home", "play", "pause"].includes(screen)) return openTree();
  if (k === "KeyC" && screen === "home") return openAlbum();
  if (k === "KeyC" && screen === "result" && !run.sandbox && !run.trial) return gardenAction("log");
  if (k === "KeyG" && ["play", "home", "pause", "lab"].includes(screen)) return openGuide();
  if (k === "KeyH" && screen === "home") return showHeroes();
  if (k === "KeyH" && ["play", "lab", "pause"].includes(screen)) return stats(4);
  if (k === "KeyH" && screen === "stats" && detail === 4) return back();
  if (screen === "heroes") {
    if (/^(Digit|Numpad)[1-5]$/.test(k)) return showHeroes(+k.at(-1) - 1);
    if (k === "KeyB") return action("trial");
    if ((k === "Enter" || k === "NumpadEnter") && cursor < 0)
      return action(featured === save.hero ? "modes" : "hero" + featured);
  }
  if (screen === "lab" && k === "KeyR") return labAction("charge");
  if (screen === "lab" && k === "KeyI") return $("labItem").focus();
  if (screen === "lab" && k === "Enter" && cursor < 0) return resume();
  if (k === "KeyA" && screen === "home") return badgePanel();
  if (k === "KeyM") return mute();
  if (k === "KeyF") return full();
  if (k === "F2" && run?.sandbox && ["play", "lab"].includes(screen)) {
    e.preventDefault();
    return screen === "lab" ? resume() : labPanel();
  }
  if (k === "Escape") {
    if (screen === "lab") return resume();
    if (screen === "replace") modePanel(selection);
    else if (screen === "play") pause();
    else if (screen === "pause") resume();
    else if (screen === "stats") back();
    else if (["heroes", "book", "result", "modes", "badges"].includes(screen)) home();
    return;
  }
  if (k === "Tab") {
    if (["play", "pause", "draft", "relic", "result", "modes", "lab"].includes(screen)) stats();
    else if (screen === "stats") back();
    return;
  }
  if (screen === "play") {
    if (k === "KeyQ") return useUltimate();
    if (k === "KeyN") return stats(3);
    if (k === "KeyI") return stats(1);
    if (k === "Space") run.wantDash = true;
    else keys.add(k);
    return;
  }
  if (screen === "modes") {
    if (k === "KeyQ" || k === "KeyE")
      return action(
        "region" +
          ((regionIds.indexOf(regionChoice) + (k === "KeyQ" ? -1 : 1) + regionIds.length) %
            regionIds.length),
      );
    if (k === "KeyN") return action("network");
    if (k === "KeyB") return action("sandbox");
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
  if (screen === "stats" && detail === 3) {
    if (k === "KeyP") return action("photo");
    if (/^(Digit|Numpad)[1-4]$/.test(k)) return action("flow-" + Object.keys(reactions)[+k.at(-1) - 1]);
  }
  if (screen === "stats" && (k === "Enter" || k === "NumpadEnter")) return back();
  if ($("inspect") && ["ArrowUp", "ArrowDown", "KeyW", "KeyS"].includes(k))
    return selectEntry(journalIndex + (k === "ArrowUp" || k === "KeyW" ? -1 : 1), true);
  if (screen === "stats" && k.startsWith("Arrow"))
    return stats(detail + (["ArrowUp", "ArrowLeft"].includes(k) ? -1 : 1));
  if (screen === "draft" || screen === "relic") {
    if (k === "KeyR" && screen === "draft" && !artifactOffer(run)) {
      action("reroll");
      return;
    }
    if (/^(Digit|Numpad)[123]$/.test(k)) {
      action((screen === "draft" ? "take" : "relic") + (+k.at(-1) - 1));
      return;
    }
  }
  if (screen === "book" && k === "Enter") return home();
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
let fps = 0,
  frames = 0,
  fpsAt = last;
function frame(now) {
  frames++;
  if (now - fpsAt > 500) {
    fps = Math.round((frames * 1000) / (now - fpsAt));
    fpsAt = now;
    frames = 0;
  }
  let delta = Math.min(0.12, (now - last) / 1000);
  last = now;
  if (screen === "play") {
    acc += delta * run.tempo;
    while (acc >= STEP && run.state === "play") {
      run.step();
      acc -= STEP;
    }
    if (!run.sandbox && run.state === "play" && run.tick >= nextCheckpoint) writeSlot();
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
    if (screen === "manual") paintLesson(now / 1000);
  }
  requestAnimationFrame(frame);
}
makeLogo();
home();
requestAnimationFrame(frame);
