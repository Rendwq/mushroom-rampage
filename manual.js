"use strict";
// Read-only illustrations use the game's sprites and clock, never the run or its RNG.
const displayKey = "mushrun.display.v1";
const display = { clear: false, hints: true };
let displayError = false;
try {
  const options = JSON.parse(localStorage.getItem(displayKey));
  display.clear = options?.clear === true;
  display.hints = options?.hints !== false;
} catch {
  displayError = true;
}

const lessons = [
  [
    "初入森林",
    "hero",
    "捡起水晶，升到 2 级",
    "走出怪群，再绕回来捡经验。",
    "forest",
    [
      ["WASD", "移动", "方向键也能移动。角色会自动瞄准并攻击附近的敌人。"],
      ["空格", "冲刺", "朝移动方向冲刺，短暂无敌。右下角显示冷却时间。"],
      ["1 – 3", "升级", "靠近青绿色水晶收集经验。升级时战斗暂停，按 R 可以刷新选项。"],
    ],
  ],
  [
    "技能搭配",
    "wheel",
    "旋转叶片 ＋ 疾风靴",
    "集齐两件，下次升级选风暴之轮。",
    "cave",
    [
      ["I", "查看进化", "查看当前装备的数值和搭配。升级卡下方会提示即将解锁的进化。"],
      [
        "N",
        "元素共鸣",
        "火焰孢子和毒雾在 2 秒内命中同一敌人，触发毒焰爆燃。按 1～4 切换已激活的主流派。",
      ],
      ["Q", "英雄大招", "左下角能量满后手动释放。按 H 查看英雄被动和推荐卡。"],
    ],
  ],
  [
    "地图探索",
    "compass",
    "追踪星砂商人",
    "开局 12 星砂，加上一个宝匣正好买遗物。",
    "forest",
    [
      ["V", "选择目标", "打开区域地图，方向键选地点，Enter 追踪。回到战场跟随箭头。"],
      [
        "E",
        "互动",
        "靠近商店、宝匣、奇遇或传送门时按 E。星砂仅限本局，金币可在局外解锁英雄和永久天赋。",
      ],
      ["金圈", "星辉祭坛", "普通冒险第 45 秒出现祭坛。20 秒内在圈中累计 3 秒，即可选取一件遗物。"],
    ],
  ],
  [
    "首领预警",
    "king",
    "看准落点再冲刺",
    "危险圈收拢时攻击生效。避开红色敌弹。",
    "forge",
    [
      ["04:00", "幽影蛛后", "离开紫色落点，再绕到蛛后侧面。蛛网落地后仍会减速。"],
      [
        "10:00",
        "腐化树王",
        "横向躲开成排地刺。空心震荡时站在绿圈内或退出大圈，狂暴时留意后续地刺。",
      ],
      ["G", "魔物图鉴", "上述时间适用于普通冒险。极速试炼用时减半，首领连战从蛛后开始。"],
    ],
  ],
];
let lessonPage = 0,
  manualOrigin = "home";
function openManual() {
  manualOrigin = screen;
  if (screen === "play") {
    keys.clear();
    run.state = "pause";
    writeSlot();
  }
  lessonPage = 0;
  manualPanel();
}
function manualPanel() {
  const [, , title, tip, , rows] = lessons[lessonPage];
  panel(
    "manual",
    "冒险指南",
    `
    <div class="arenaTabs">${lessons.map(([name, img], i) => button("<kbd>" + (i + 1) + "</kbd>" + icon(img) + name, "help-" + i, i === lessonPage ? "selected" : "")).join("")}</div>
    <div class="lessonBody">
      <section><canvas id="lessonScene" width="384" height="211"></canvas><h3>${title}</h3><p>${tip}</p></section>
      <div>${rows.map(([key, label, explain]) => `<article><strong><kbd>${key}</kbd>${label}</strong><p>${explain}</p></article>`).join("")}</div>
    </div>
    <div class="lessonNote">${displayError ? "设置仅在本页生效，请检查浏览器本地存储。" : "清爽画面会关闭震屏、受击闪光和伤害数字，简化粒子与技能特效。"}</div>
    <div class="row">${button("清爽画面　K　" + (display.clear ? "开" : "关"), "help-clear", display.clear ? "selected" : "")}
    ${button("新手提示　L　" + (display.hints ? "开" : "关"), "help-hints", display.hints ? "selected" : "")}
    ${button("返回　Esc", "help-close", "primary")}</div>
    <p class="help">← → 翻页　·　M 音效　·　F 全屏　·　战斗中按 F1 暂停查看</p>`,
    "help-close",
  );
  paintLesson(performance.now() / 1000);
}
function toggleDisplay(key) {
  display[key] = !display[key];
  try {
    localStorage.setItem(displayKey, JSON.stringify(display));
    displayError = false;
  } catch {
    displayError = true;
  }
  if (screen === "manual") return manualPanel();
  if (screen === "pause") {
    screen = "play";
    return pause();
  }
  if (screen === "play") showDisplayNotice();
}
let displayUntil = 0;
function showDisplayNotice() {
  displayUntil = performance.now() + 1800;
}
function manualAction(id) {
  if (id === "close") {
    if (manualOrigin === "home") return home();
    if (manualOrigin === "modes") return modePanel(selection);
    if (manualOrigin === "pause") {
      screen = "play";
      return pause();
    }
    return resume();
  }
  if (id === "clear" || id === "hints") return toggleDisplay(id);
  lessonPage = (+id + lessons.length) % lessons.length;
  manualPanel();
}
function manualKey(k) {
  if (["Enter", "NumpadEnter", "F1", "Escape"].includes(k)) return manualAction("close");
  if (k === "KeyK" || k === "KeyL") return toggleDisplay(k === "KeyK" ? "clear" : "hints");
  if (/^(Digit|Numpad)[1-4]$/.test(k)) return manualAction(+k.at(-1) - 1);
  if (k.startsWith("Arrow"))
    return manualAction(lessonPage + (["ArrowLeft", "ArrowUp"].includes(k) ? -1 : 1));
}
function paintLesson(now) {
  const c = $("lessonScene"),
    g = c.getContext("2d"),
    bg = terrain(lessons[lessonPage][4]);
  const t = display.clear ? 1.2 : now;
  g.imageSmoothingEnabled = false;
  if (bg.width)
    g.drawImage(
      bg,
      bg.width * 0.34,
      bg.height * 0.3,
      bg.width * 0.32,
      bg.height * 0.31,
      0,
      0,
      c.width,
      c.height,
    );
  g.fillStyle = "#06242253";
  g.fillRect(0, 0, 384, 211);
  function draw(id, x, y, size, flip = false) {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    if (flip) g.scale(-1, 1);
    g.drawImage(sprite(id), -size / 2, -size / 2, size, size);
    g.restore();
  }
  function ring(x, y, r, tone, width = 3) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.strokeStyle = tone;
    g.lineWidth = width;
    g.stroke();
  }
  function hero(id, x, y) {
    g.fillStyle = "#0a151e88";
    g.fillRect(x - 25, y + 25, 50, 9);
    draw(id, x, y + Math.sin(t * 5) * 2, 70, true);
  }
  if (lessonPage === 0) {
    hero("hero", 84, 110);
    for (let i = 0; i < 5; i++) {
      const p = (i / 5 + t * 0.25) % 1;
      draw("xp", 93 + 145 * (1 - p), 118 + Math.sin(p * Math.PI) * 42, 20);
    }
    draw("slime", 295, 86 + 5 * Math.sin(t * 4), 66);
    draw("bat", 324, 143 + 6 * Math.cos(t * 5), 48);
    const p = (t * 1.6) % 1;
    draw("spore", 116 + 150 * p, 111 - 23 * p, 21);
  } else if (lessonPage === 1) {
    hero("mint", 192, 105);
    ring(192, 106, 79, "#a6ffdf91", 2);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + t * 1.7;
      draw("leaf", 192 + 79 * Math.cos(a), 106 + 79 * Math.sin(a), 34);
    }
    draw("leaf", 47, 69, 46);
    draw("boots", 47, 140, 46);
    draw("wheel", 334, 104, 68);
  } else if (lessonPage === 2) {
    hero("honey", 76, 124);
    draw("chest", 147, 55, 52);
    draw("trader", 303, 107, 100);
    for (let i = 0; i < 5; i++)
      draw("play", 129 + i * 24 + (Math.floor(t * 12) % 24), 130 - i * 4, 16);
    draw("sand", 298, 38 + Math.sin(t * 4) * 3, 28);
  } else {
    draw("king", 300, 106, 134);
    const p = (t * 0.55) % 1;
    for (const x of [66, 143, 220]) {
      ring(x, 108, 38, "#ff935a", 4);
      ring(x, 108, 38 * (1 - p), "#fff7c4", 2);
      draw("thorn", x, 108, p > 0.86 ? 62 : 30);
    }
    hero("rock", 143, 108 - 66 * Math.min(1, p * 2));
  }
}
function drawGuidance(r, boss, event) {
  const goal = $("objective"),
    tips = $("tips");
  const low = r.hp <= r.maxHP * 0.25;
  $("hp").classList.toggle("lowHealth", low);
  goal.hidden = !!boss || r.trial?.id === "rush" || !!r.sandbox;
  if (!goal.hidden) {
    const next = r.round ? 36000 + r.round * 7200 : r.tick < 14400 ? 14400 : 36000;
    const length = r.round ? 7200 : next === 14400 ? 14400 : 21600;
    const img = r.round ? "echo" : next === 14400 ? "queen" : "king";
    if (goal.dataset.img !== img) {
      goal.dataset.img = img;
      goal.firstElementChild.src = sprite(img).toDataURL();
      goal.children[1].textContent = r.round ? "下一轮" : next === 14400 ? "幽影蛛后" : "腐化树王";
    }
    goal.children[2].textContent = fmt(Math.ceil(Math.max(0, next - r.tick) / 60 / r.clockRate));
    goal.lastElementChild.style.width = pct(clamp(1 - (next - r.tick) / length, 0, 1));
  }
  let hint = "";
  if (performance.now() < displayUntil)
    hint = "清爽画面已" + (display.clear ? "开启" : "关闭") + (displayError ? " · 仅本页生效" : "");
  else if (display.hints && !boss && !r.sandbox) {
    if (r.level === 1 && r.t < 18) hint = "<kbd>WASD</kbd> 移动　·　自动攻击　·　靠近青色水晶升级";
    else if (r.t < 26) hint = "<kbd>空格</kbd> 冲刺躲避　·　<kbd>F1</kbd> 冒险指南";
    else if (r.t < 37) hint = "<kbd>Q</kbd> 能量满时释放大招　·　<kbd>H</kbd> 英雄天赋";
    else if (r.t >= 66 && r.t < 78) hint = "<kbd>V</kbd> 打开地图追踪　·　<kbd>E</kbd> 与地点互动";
    else if (r.t >= 84 && r.t < 95) hint = "<kbd>I</kbd> 查进化搭配　·　<kbd>N</kbd> 看元素共鸣";
  }
  tips.hidden = !hint || !event.hidden || !$("interact").hidden;
  if (tips.innerHTML !== hint) tips.innerHTML = hint;
}
