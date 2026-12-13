"use strict";
// All sprites share a 24-pixel grid. The same atlas is used by the HUD and the simulation.
const sprites = {},
  urlCache = {};
function tile(w = 24, h = w) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function sprite(id, frame = 0) {
  const key = id + frame;
  if (sprites[key]) return sprites[key];
  const c = tile(),
    g = c.getContext("2d");
  const ink = "#20192b",
    cream = "#fff4ce",
    white = "#ffffef",
    tan = "#e59b68",
    red = "#ff413b",
    wine = "#a91b3b",
    gold = "#ffbd22",
    orange = "#f77623",
    lime = "#a2e837",
    jade = "#319552",
    sky = "#66f4ff",
    blue = "#267ccc",
    purple = "#9759df",
    pink = "#ff8598",
    grey = "#a7bacc",
    dark = "#524367";
  function r(x, y, w, h, k) {
    g.fillStyle = k;
    g.fillRect(x, y, w, h);
  }
  function oval(x, y, a, b, k) {
    for (let i = -b; i <= b; i++) {
      const j = Math.round(a * Math.sqrt(1 - (i * i) / (b + 0.25) ** 2));
      r(x - j, y + i, 2 * j + 1, 1, k);
    }
  }
  function line(x, y, X, Y, k, w = 1) {
    let n = Math.max(Math.abs(x - X), Math.abs(y - Y), 1);
    for (let i = 0; i <= n; i++)
      r(Math.round(x + ((X - x) * i) / n), Math.round(y + ((Y - y) * i) / n), w, w, k);
  }
  function gem(k, v) {
    for (let i = -9; i <= 9; i++) {
      let j = Math.floor((10 - Math.abs(i)) * 0.8);
      r(12 - j, 12 + i, j * 2 + 1, 1, v);
      r(12 - j, 12 + i, j + 1, 1, k);
    }
    line(7, 11, 11, 5, white, 2);
    line(13, 16, 13, 19, k);
  }
  function eyes(y, k = ink, d = 4) {
    for (let x of [11 - d, 11 + d]) {
      r(x, y, 2, 4, k);
      r(x, y, 1, 1, white);
    }
  }
  function orb(x, y, a, k, v) {
    oval(x, y, a, a, v);
    oval(x, y - 1, a - 1, a - 1, k);
    r(x - Math.ceil(a / 2), y - Math.ceil(a / 2), Math.ceil(a / 2), Math.ceil(a / 3), white);
  }
  function sprout(x, y) {
    line(x, y, x + 2, y - 4, jade, 2);
    oval(x + 4, y - 4, 3, 1, lime);
    oval(x - 2, y - 3, 2, 1, jade);
    r(x - 3, y - 4, 3, 1, lime);
  }
  function heart(x, y, k) {
    oval(x - 4, y, 5, 5, k);
    oval(x + 4, y, 5, 5, k);
    for (let i = 0; i <= 9; i++) r(x - 9 + i, y + 2 + i, 19 - i * 2, 1, k);
  }
  const f = frame % 2;
  switch (id) {
    case "comet":
      for (let i = 0; i < 15; i++) {
        const x = 7 - Math.floor(i * 0.33);
        r(x, 5 + i, 10 + Math.floor(i * 0.7), 1, wine);
        r(x + 2, 5 + i, 7 + Math.floor(i * 0.52), 1, red);
        r(x + 4, 5 + i, 3, 1, "#ff7b54");
      }
      r(6, 4, 12, 3, gold);
      orb(12, 7, 3, sky, blue);
      r(2, 19, 8, 2, gold);
      r(13, 19, 8, 2, gold);
      break;
    case "fang":
      oval(11, 12, 9, 9, blue);
      oval(11, 11, 8, 8, sky);
      g.globalCompositeOperation = "destination-out";
      oval(15, 8, 7, 8, ink);
      g.globalCompositeOperation = "source-over";
      r(5, 9, 2, 5, white);
      r(7, 14, 3, 2, white);
      r(16, 4, 2, 9, gold);
      r(13, 7, 8, 2, gold);
      r(16, 7, 2, 2, white);
      break;
    case "nectar":
      r(9, 2, 7, 7, tan);
      r(8, 3, 9, 2, gold);
      r(7, 6, 11, 2, jade);
      oval(12, 14, 8, 7, cream);
      oval(12, 15, 7, 6, orange);
      oval(12, 14, 6, 4, gold);
      r(6, 11, 2, 5, white);
      r(10, 13, 6, 2, cream);
      r(12, 11, 2, 6, cream);
      break;
    case "starfire":
      for (const [x, y, d] of [
        [9, 14, 6],
        [17, 6, 4],
        [19, 16, 3],
        [5, 4, 2],
      ]) {
        for (let i = -d; i <= d; i++) {
          const w = Math.floor((d - Math.abs(i)) ** 2 / d);
          r(x - w, y + i, w * 2 + 1, 1, gold);
        }
        r(x - 1, y - 1, 3, 3, white);
      }
      break;
    case "shock":
      r(4, 10, 16, 8, purple);
      oval(12, 18, 8, 2, gold);
      oval(12, 9, 8, 4, orange);
      oval(12, 8, 7, 3, cream);
      for (const x of [5, 10, 15]) {
        line(x, 12, x + 2, 17, gold);
        line(x + 2, 17, x + 4, 12, gold);
      }
      line(2, 3, 8, 8, tan, 2);
      line(20, 2, 16, 8, tan, 2);
      orb(8, 8, 2, pink, wine);
      orb(16, 8, 2, pink, wine);
      break;
    case "sun":
      for (let i = 0; i < 8; i++) {
        let a = (i * Math.PI) / 4;
        line(11, 11, 11 + Math.round(Math.cos(a) * 9), 11 + Math.round(Math.sin(a) * 9), gold, 2);
      }
      orb(12, 12, 7, gold, orange);
      orb(12, 12, 4, red, wine);
      r(12, 11, 1, 3, cream);
      break;
    case "hero":
    case "honey":
    case "rock":
    case "mint":
    case "star":
    case "size": {
      let [k, v] =
        id === "honey"
          ? [gold, "#c66418"]
          : id === "rock"
            ? ["#6289a5", "#384563"]
            : id === "mint"
              ? [sky, jade]
              : id === "star"
                ? [purple, dark]
                : [red, wine];
      r(6, 20 - f, 4, 3, "#994029");
      r(14, 19 + f, 4, 3, "#994029");
      oval(12, 17, 6, 4, tan);
      oval(12, 16, 5, 4, cream);
      line(6, 17, 2, 15 - f, gold, 2);
      r(6, 17, 12, 2, orange);
      r(6, 17, 11, 1, gold);
      oval(12, 10, 10, 5, v);
      oval(12, 9, 9, 6, k);
      r(5, 5, 4, 2, cream);
      r(4, 7, 3, 2, cream);
      r(11, 8, 3, 3, cream);
      r(17, 6, 3, 2, cream);
      r(18, 8, 3, 2, cream);
      oval(12, 14, 7, 3, tan);
      oval(12, 14, 6, 3, cream);
      eyes(12, ink, 3);
      r(6, 15, 2, 1, pink);
      r(17, 15, 2, 1, pink);
      r(11, 15, 2, 1, ink);
      if (id === "honey") {
        line(6, 4, 4, 1, wine);
        line(18, 4, 20, 1, wine);
        oval(4, 1, 1, 1, gold);
        oval(20, 1, 1, 1, gold);
        for (const x of [6, 16]) {
          r(x, 6, 2, 5, "#713d31");
          r(x + 1, 5, 2, 3, "#713d31");
        }
        r(8, 17, 8, 2, "#713d31");
        orb(12, 18, 2, gold, orange);
        r(11, 19, 3, 1, wine);
      } else if (id === "rock") {
        r(3, 9, 18, 2, dark);
        for (const x of [4, 10, 16]) {
          const y = x === 10 ? 1 : 3;
          r(x, y + 1, 5, 5, dark);
          r(x, y, 4, 5, grey);
          r(x, y, 4, 1, white);
        }
        orb(12, 8, 3, sky, blue);
        r(4, 16, 4, 3, dark);
        r(16, 16, 4, 3, dark);
        r(4, 16, 4, 1, grey);
        r(16, 16, 4, 1, grey);
      } else if (id === "star") {
        oval(12, 6, 4, 4, gold);
        oval(14, 5, 3, 3, purple);
        r(17, 2, 1, 5, white);
        r(16, 4, 3, 1, white);
      } else if (id === "mint") {
        for (const x of [3, 17]) {
          r(x, 3, 4, 4, jade);
          r(x, 3, 4, 2, lime);
          r(x + 1, 5, 2, 1, white);
        }
        sprout(12, 5);
      } else sprout(12, 5);
      break;
    }
    case "trader":
      r(3, 9, 18, 12, "#885036");
      r(5, 10, 14, 8, ink);
      r(3, 19, 18, 2, "#dc9147");
      r(5, 2, 14, 4, "#863a47");
      r(3, 5, 18, 3, wine);
      for (let j = 0; j < 5; j++) {
        const x = 2 + 4 * j;
        r(x, 6, 4, 4, j % 2 ? cream : red);
        r(x + 1, 10, 2, 1, j % 2 ? tan : wine);
      }
      oval(12, 15, 5, 4, tan);
      r(7, 12, 10, 4, "#4d2c37");
      eyes(12, cream, 2);
      r(2, 17, 20, 2, gold);
      r(4, 20, 16, 2, "#91422f");
      orb(18, 16, 2, gold, orange);
      break;
    case "sand":
      for (const [x, y] of [
        [8, 8],
        [16, 14],
        [6, 17],
      ]) {
        for (let i = -4; i <= 4; i++)
          r(x - 4 + Math.abs(i), y + i, 9 - 2 * Math.abs(i), 1, i < 0 ? cream : gold);
        r(x - 1, y - 2, 3, 4, orange);
      }
      break;
    case "relicStone":
      r(4, 20, 16, 3, dark);
      r(6, 18, 12, 3, grey);
      r(6, 6, 12, 13, dark);
      r(8, 3, 8, 16, "#674d93");
      r(9, 1, 6, 3, grey);
      r(7, 5, 10, 2, purple);
      r(7, 6, 2, 11, grey);
      for (let k = -4; k <= 4; k++)
        r(
          12 - Math.floor((4 - Math.abs(k)) * 0.77),
          11 + k,
          1 + 2 * Math.floor((4 - Math.abs(k)) * 0.77),
          1,
          "#fbb3ff",
        );
      r(12, 9, 1, 5, white);
      break;
    case "portal":
      oval(12, 12, 10, 11, dark);
      oval(12, 12, 8, 10, sky);
      oval(12, 12, 6, 8, blue);
      oval(12, 12, 5, 7, ink);
      r(9, 9, 7, 2, sky);
      r(14, 10, 2, 5, sky);
      r(11, 14, 4, 2, sky);
      r(10, 12, 2, 4, sky);
      r(2, 20, 20, 3, grey);
      r(4, 19, 16, 2, dark);
      break;
    case "geode":
      for (const [x, y, k, v] of [
        [5, 12, purple, "#eca7ff"],
        [18, 10, blue, sky],
        [11, 4, "#357fef", "#aaffff"],
      ]) {
        for (let j = y; j <= 20; j++) {
          const w = Math.min(4, j - y + 1, 22 - j);
          r(x - w, j, 2 * w, 1, k);
          r(x - w, j, w, 1, v);
        }
        r(x - 1, y, 2, 5, white);
      }
      break;
    case "furnace":
      r(2, 18, 20, 4, dark);
      r(5, 13, 14, 6, "#a44b35");
      r(3, 13, 18, 2, gold);
      for (const [x, y] of [
        [6, 7],
        [16, 5],
        [11, 1],
      ]) {
        for (let j = y; j < 14; j++) {
          const w = Math.min(4, j - y + 1);
          r(x - w, j, 2 * w, 1, red);
          r(x - w + 1, j, w, 1, orange);
        }
      }
      r(9, 8, 5, 6, gold);
      r(10, 10, 3, 4, cream);
      r(10, 16, 4, 3, orange);
      break;
    case "compass":
      oval(12, 12, 10, 10, gold);
      oval(12, 12, 8, 8, dark);
      line(12, 12, 16, 5, red, 2);
      line(12, 12, 8, 19, white, 2);
      r(10, 10, 5, 5, gold);
      break;
    case "slime":
      oval(12, 17, 10, 4, jade);
      oval(12, 14 + f, 9, 7 - f, lime);
      r(6, 10 + f, 4, 2, cream);
      eyes(13 + f);
      r(11, 17 + f, 2, 1, ink);
      break;
    case "bat":
      for (let i = 0; i < 7; i++) {
        r(1 + i, 4 + i + 6 * f, 1, 9 - (i % 3), purple);
        r(22 - i, 4 + i + 6 * f, 1, 9 - (i % 3), purple);
      }
      r(7, 6, 3, 5, dark);
      r(15, 6, 3, 5, dark);
      oval(12, 13, 6, 5, dark);
      eyes(11, red, 3);
      r(11, 16, 3, 2, cream);
      break;
    case "beetle":
      for (let y of [9, 13, 17]) r(2, y + f, 20, 2, ink);
      oval(12, 12, 8, 9, wine);
      oval(12, 10, 7, 6, red);
      r(8, 6, 3, 2, cream);
      r(12, 4, 1, 10, wine);
      oval(12, 17, 6, 4, ink);
      eyes(15, gold, 3);
      break;
    case "boar":
      r(5, 18 + f, 4, 4, ink);
      r(15, 18 - f, 4, 4, ink);
      r(4, 4, 4, 5, tan);
      r(16, 4, 4, 5, tan);
      oval(12, 12, 10, 8, "#8d4941");
      oval(12, 9, 7, 4, "#b96848");
      eyes(10, gold);
      r(8, 14, 9, 5, pink);
      r(10, 15, 1, 3, ink);
      r(14, 15, 1, 3, ink);
      r(4, 13, 2, 5, cream);
      r(18, 13, 2, 5, cream);
      break;
    case "king": {
      const bark = "#974835",
        wood = "#cb7444",
        base = "#592338",
        moss = frame >= 4 ? wine : frame >= 2 ? "#90444a" : "#1f6753",
        glow = frame >= 4 ? "#ffcf33" : "#ed3560";
      // Twisted branches, bark ridges and glowing heartwood.
      for (const x of [0, 1]) {
        g.save();
        if (x) {
          g.translate(24, 0);
          g.scale(-1, 1);
        }
        line(7, 14, 2, 10 + f, base, 3);
        r(2, 6 + f, 2, 6, bark);
        r(1, 8 + f, 3, 2, wood);
        line(6, 7, 4, 3, bark, 2);
        r(4, 3, 4, 1, wood);
        r(7, 1, 1, 3, bark);
        line(8, 17, 3, 20 - f, base, 3);
        line(8, 17, 3, 20 - f, bark, 2);
        r(1, 20 - f, 4, 2, base);
        r(2, 20 - f, 3, 1, wood);
        oval(4, 5 + f, 3, 2, moss);
        r(2, 3 + f, 4, 2, frame >= 4 ? orange : jade);
        r(3, 3 + f, 2, 1, lime);
        g.restore();
      }
      r(5, 6, 14, 13, base);
      r(6, 5, 12, 11, bark);
      r(7, 5, 2, 4, wood);
      r(10, 5, 1, 4, wood);
      r(15, 5, 1, 5, wood);
      r(6, 9, 12, 5, ink);
      r(11, 9, 2, 3, bark);
      for (const x of [7, 14]) {
        r(x, 10, 3, 2, glow);
        r(x + 1, 11, 2, 1, gold);
      }
      line(6, 8, 10, 10, wood);
      line(13, 10, 17, 8, wood);
      for (let i = 0; i < 5; i++) {
        let x = (6 + i * 2.5) | 0;
        r(x, 14, 2, 6 + (i % 2), bark);
        r(x, 14 + (i % 2), 1, 4, wood);
      }
      r(10, 15, 4, 5, base);
      r(11, 15, 2, 4, glow);
      r(10, 16, 4, 2, glow);
      r(11, 16, 2, 2, cream);
      oval(12, 5, 6, 2, moss);
      r(8, 4, 7, 2, jade);
      r(9, 2, 6, 3, orange);
      r(9, 1, 1, 3, gold);
      r(14, 1, 1, 3, gold);
      r(11, 1, 2, 3, gold);
      r(9, 4, 6, 1, gold);
      break;
    }
    case "golem": {
      for (let i of [1, 17]) {
        r(i, 9 + f, 6, 11, dark);
        r(i, 9 + f, 5, 7, "#748598");
        r(i, 9 + f, 4, 2, grey);
      }
      r(5, 6, 14, 15, dark);
      r(6, 4, 12, 11, "#748598");
      r(7, 4, 10, 3, grey);
      r(7, 9, 10, 4, ink);
      r(8, 10, 3, 2, red);
      r(14, 10, 3, 2, red);
      r(11, 15, 3, 4, sky);
      break;
    }
    case "ghost":
      oval(12, 11, 8, 8, "#b8a4ff");
      r(4, 11, 17, 7, "#b8a4ff");
      for (let x = 4; x < 20; x += 6) r(x, 17, 4, 3 + f, purple);
      oval(12, 12, 6, 5, dark);
      eyes(10, sky, 3);
      break;
    case "bloom":
      for (const x of [2, 15]) oval(x + 3, 18, 4, 2, jade);
      line(11, 21, 11, 13, lime, 2);
      for (let j = 0; j < 6; j++) {
        const angle = (j * Math.PI) / 3;
        const x = Math.round(12 + Math.cos(angle) * 7),
          y = Math.round(10 + Math.sin(angle) * (6 + f));
        oval(x, y, 3, 3, wine);
        oval(x, y - 1, 2, 2, red);
        r(x - 1, y - 2, 2, 1, pink);
      }
      oval(12, 10, 6, 6, orange);
      oval(12, 10, 5, 5, ink);
      for (const x of [9, 12, 15]) {
        r(x, 6, 1, 3, cream);
        r(x, 12, 1, 2, cream);
      }
      r(10, 10, 5, 1, lime);
      break;
    case "moth":
      for (const s of [-1, 1]) {
        const x = 12 + s * 6;
        oval(x, 8 + f * 3, 5, 5, "#317677");
        oval(x, 7 + f * 3, 4, 4, "#68efd6");
        oval(x + s, 7 + f * 3, 2, 2, cream);
        oval(x, 15, 3, 4, jade);
        r(x - 1, 14, 2, 3, lime);
        line(11, 7, 12 + s * 4, 2, cream);
      }
      oval(12, 11, 3, 7, dark);
      orb(12, 15, 4, "#e9ff83", jade);
      eyes(7, sky, 2);
      break;
    case "mole":
      oval(12, 13, 8, 8, "#73434a");
      oval(12, 11, 7, 6, tan);
      for (const x of [2, 17]) {
        oval(x + 2, 15 + f, 3, 4, "#ab5f3d");
        for (let j = 0; j < 3; j++) r(x + 2 * j, 16 + f, 1, 4 - (j % 2), cream);
      }
      r(5, 8, 15, 5, ink);
      eyes(9, gold, 4);
      oval(12, 14, 4, 2, pink);
      r(11, 14, 3, 1, wine);
      for (let i = 0; i < 5; i++) r(12 - i, 2 + i, 2 * i + 1, 1, i % 2 ? orange : gold);
      break;
    case "queen": {
      const trim = frame >= 4 ? orange : frame >= 2 ? pink : "#cf91ff";
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const y = 3 + j * 4 + (j % 2 ? f : -f);
          line(11, 12, 11 + s * 8, y, ink, 2);
          line(11 + s * 8, y, 11 + s * 10, y + 4, purple, 2);
          r(11 + s * 8, y, 2, 2, trim);
        }
      oval(12, 9, 7, 7, "#522057");
      oval(12, 9, 5, 6, wine);
      for (const x of [7, 11, 15]) r(x, 2, 2, 4, gold);
      r(7, 5, 10, 2, orange);
      orb(12, 8, 3, trim, purple);
      oval(12, 15, 7, 5, ink);
      eyes(13, red, 4);
      r(10, 14, 4, 2, gold);
      for (const x of [8, 15]) r(x, 18, 2, 4, cream);
      break;
    }
    case "spider":
      for (let x of [1, 21])
        for (let y of [5, 10, 15]) {
          line(11, 12, x, y + f, ink, 2);
          r(x, y + f, 2, 4, purple);
        }
      oval(12, 10, 7, 7, purple);
      r(10, 5, 4, 5, pink);
      oval(12, 15, 7, 5, ink);
      eyes(13, red);
      r(10, 14, 4, 2, gold);
      r(9, 19, 2, 3, cream);
      r(14, 19, 2, 3, cream);
      break;
    case "eyeMob":
    case "eye":
      oval(12, 12, 10, 9, purple);
      oval(12, 12, 8, 6, cream);
      orb(12, 12, 5, red, wine);
      r(12, 9, 2, 7, ink);
      break;
    case "play":
      for (let i = -8; i <= 8; i++) r(6, 12 + i, 14 - Math.floor(Math.abs(i) * 1.6), 1, cream);
      break;
    case "pause":
      r(5, 5, 5, 14, cream);
      r(14, 5, 5, 14, cream);
      break;
    case "full":
      for (let x of [3, 15])
        for (let y of [3, 15]) {
          r(x, y === 3 ? 3 : 18, 6, 3, cream);
          r(x === 3 ? 3 : 18, y, 3, 6, cream);
        }
      break;
    case "sound":
    case "mute":
      r(2, 9, 6, 6, cream);
      for (let i = 0; i < 7; i++) r(i + 5, 9 - i, 1, 6 + i * 2, cream);
      if (id === "sound") {
        r(14, 9, 2, 6, cream);
        r(19, 8, 2, 8, cream);
        r(17, 6, 2, 2, cream);
        r(17, 16, 2, 2, cream);
      } else {
        line(14, 9, 20, 15, pink, 2);
        line(14, 15, 20, 9, pink, 2);
      }
      break;
    case "book":
      r(3, 5, 18, 16, "#ab542f");
      r(4, 3, 16, 16, cream);
      r(4, 3, 7, 14, "#fad088");
      r(12, 3, 8, 14, "#ffecad");
      r(11, 5, 1, 14, tan);
      r(15, 3, 3, 9, red);
      r(6, 7, 4, 1, tan);
      r(6, 10, 4, 1, tan);
      break;
    case "coin":
      orb(12, 12, 9, gold, "#ca6219");
      oval(12, 12, 6, 7, orange);
      oval(12, 12, 5, 6, gold);
      r(11, 8, 3, 8, cream);
      break;
    case "cup":
      r(2, 5, 20, 7, gold);
      r(4, 7, 16, 3, ink);
      r(6, 4, 12, 8, orange);
      oval(12, 11, 5, 4, gold);
      r(6, 4, 11, 8, gold);
      r(7, 5, 3, 6, cream);
      r(10, 15, 4, 4, orange);
      r(7, 19, 10, 2, gold);
      break;
    case "heart":
      heart(12, 10, wine);
      heart(12, 8, red);
      r(6, 6, 4, 2, white);
      break;
    case "skull":
      oval(12, 10, 9, 8, cream);
      r(7, 14, 10, 6, cream);
      r(6, 9, 5, 5, ink);
      r(14, 9, 5, 5, ink);
      r(10, 18, 1, 3, ink);
      r(14, 18, 1, 3, ink);
      break;
    case "meteor":
      for (const [x, y, a] of [
        [4, 9, 2],
        [15, 16, 3],
        [8, 16, 5],
      ]) {
        line(x - 1, y - a, x + 6, y - a - 7, red, 3);
        line(x + 1, y - a + 2, x + 7, y - a - 5, gold, 2);
        orb(x, y, a, orange, red);
      }
      break;
    case "storm":
      oval(11, 9, 9, 4, blue);
      oval(8, 7, 4, 3, sky);
      oval(15, 7, 4, 4, purple);
      for (const x of [4, 12]) {
        line(x + 5, 10, x, 15, gold, 2);
        r(x, 15, 7, 2, cream);
        line(x + 4, 17, x, 21, gold, 2);
      }
      break;
    case "freeze":
      gem(blue, purple);
      for (let i = 0; i < 8; i++) {
        let a = (i * Math.PI) / 4;
        const x = Math.round(11 + 9 * Math.cos(a)),
          y = Math.round(11 + 9 * Math.sin(a));
        line(11, 11, x, y, sky, 2);
        r(x - 1, y - 1, 3, 3, white);
      }
      r(10, 10, 4, 4, white);
      break;
    case "wheel":
      for (let i = 0; i < 4; i++) {
        g.save();
        g.translate(12, 12);
        g.rotate((i * Math.PI) / 2);
        line(-1, -4, 4, -8, jade, 3);
        line(4, -8, 8, -5, lime, 2);
        line(-2, -4, 3, -9, lime, 2);
        r(3, -9, 3, 1, cream);
        g.restore();
      }
      orb(12, 12, 4, gold, orange);
      break;
    case "plague":
      for (const [x, y] of [
        [6, 9],
        [12, 6],
        [18, 9],
        [7, 15],
        [17, 15],
      ])
        orb(x, y, 4, purple, dark);
      oval(12, 11, 6, 5, lime);
      r(8, 14, 8, 4, lime);
      r(8, 10, 3, 3, ink);
      r(13, 10, 3, 3, ink);
      r(10, 16, 1, 2, jade);
      r(13, 16, 1, 2, jade);
      break;
    case "army":
      for (const [x, y, k] of [
        [5, 15, sky],
        [18, 15, purple],
        [12, 10, red],
      ]) {
        oval(x, y + 2, 3, 4, cream);
        r(x - 2, y + 2, 1, 2, ink);
        r(x + 1, y + 2, 1, 2, ink);
        oval(x, y - 1, 5, 3, k);
        r(x - 3, y - 2, 2, 2, cream);
        r(x + 1, y - 3, 2, 2, cream);
      }
      r(8, 4, 8, 2, gold);
      for (const x of [8, 11, 14]) r(x, 2, 2, 3, gold);
      break;
    case "spore":
      orb(12, 12, 8, gold, orange);
      r(10, 10, 5, 5, cream);
      break;
    case "fire":
      for (let i = 0; i < 11; i++) r((11 - i * 0.5) | 0, 2 + i, 1 + i, 1, red);
      oval(12, 14, 8, 7, red);
      oval(12, 15, 6, 5, orange);
      oval(12, 17, 3, 4, gold);
      r(11, 14, 2, 5, cream);
      break;
    case "bolt":
    case "dash":
      for (let i = 0; i < 10; i++) {
        r((10 - i * 0.6) | 0, 2 + i, 8, 1, gold);
        r((10 + i * 0.1 - i * 0.3) | 0, 12 + i, 10 - i, 1, gold);
      }
      r(8, 10, 12, 3, cream);
      break;
    case "ice":
    case "cold":
      for (let a = 0; a < 6; a++) {
        const x = 12 + Math.round(9 * Math.cos((a * Math.PI) / 3)),
          y = 12 + Math.round(9 * Math.sin((a * Math.PI) / 3));
        line(11, 11, x - 1, y - 1, sky, 2);
        r(x - 1, y - 1, 3, 3, white);
      }
      orb(12, 12, 4, id === "ice" ? sky : blue, blue);
      break;
    case "leaf":
    case "feather":
    case "seed":
      for (let i = 0; i < 16; i++) {
        let a = Math.min(5, i, 15 - i);
        r(19 - i - a, 4 + i, 1 + 2 * a, 1, id === "feather" ? sky : lime);
      }
      line(4, 20, 16, 8, jade, 2);
      if (id === "seed") orb(8, 16, 5, tan, orange);
      break;
    case "gas":
      for (let x of [6, 12, 18]) orb(x, x === 12 ? 8 : 14, 5, purple, dark);
      r(8, 13, 9, 4, purple);
      break;
    case "thorn":
    case "pierce":
      for (let i = 0; i < 16; i++) r(12 - (i >> 2), 3 + i, 1 + (i >> 2) * 2, 1, cream);
      r(6, 17, 13, 2, gold);
      r(11, 19, 3, 3, tan);
      if (id === "thorn") {
        line(8, 17, 3, 9, lime, 2);
        line(15, 17, 20, 9, lime, 2);
      }
      break;
    case "bomb":
      orb(11, 14, 7, red, wine);
      line(11, 7, 15, 3, tan, 2);
      r(15, 2, 5, 4, gold);
      break;
    case "crystal":
      gem(sky, blue);
      break;
    case "xp":
      gem("#64ffef", "#139bce");
      break;
    case "boots":
      r(10, 3, 9, 15, orange);
      r(4, 14, 15, 6, tan);
      r(4, 18, 15, 3, wine);
      r(9, 4, 11, 3, gold);
      r(10, 10, 5, 2, cream);
      break;
    case "power":
      r(9, 3, 7, 8, cream);
      r(8, 3, 9, 3, tan);
      orb(12, 15, 7, red, wine);
      break;
    case "light":
      r(8, 2, 8, 6, tan);
      r(10, 3, 4, 4, ink);
      r(5, 7, 14, 13, orange);
      r(7, 9, 10, 10, gold);
      r(9, 10, 6, 7, cream);
      r(5, 6, 14, 2, tan);
      r(5, 19, 14, 2, tan);
      break;
    case "bell":
      r(11, 3, 3, 5, jade);
      oval(12, 12, 6, 7, gold);
      r(4, 16, 17, 3, orange);
      r(11, 19, 3, 2, gold);
      break;
    case "drop":
      orb(12, 14, 7, sky, blue);
      line(12, 3, 8, 12, sky, 3);
      break;
    case "guard":
    case "armor":
      for (let i = 0; i < 18; i++) {
        let w = Math.min(8, 18 - i);
        r(12 - w, i + 3, 2 * w, 1, id === "guard" ? blue : orange);
        r(12 - w, i + 3, w, 1, id === "guard" ? sky : tan);
      }
      r(11, 6, 2, 10, cream);
      r(8, 9, 8, 2, cream);
      break;
    case "flower":
    case "luck":
      for (let x of [8, 16])
        for (let y of [8, 16]) orb(x, y, 5, id === "luck" ? lime : pink, id === "luck" ? jade : wine);
      orb(12, 12, 3, gold, orange);
      break;
    case "multi":
    case "split":
      orb(6, 14, 5, gold, orange);
      orb(17, 14, 5, gold, orange);
      if (id === "split") orb(12, 6, 4, cream, orange);
      break;
    case "echo":
      for (let i = -7; i <= 7; i++) r(12 - Math.abs(i), 12 + i, 1 + 2 * Math.abs(i), 1, sky);
      r(4, 3, 17, 3, gold);
      r(4, 19, 17, 3, gold);
      break;
    case "colony":
      for (let i = 0; i < 3; i++) {
        const x = [5, 18, 11][i],
          y = [12, 10, 6][i],
          s = i === 2 ? 6 : 4;
        line(x, y + 1, x, 18, "#65f8d5", 2);
        line(x, 18, 12, 21, "#30bea8", 2);
        oval(x, y, s, s - 2, ink);
        oval(x, y - 1, s - 1, s - 3, "#24bb9c");
        r(x - s + 2, y - s + 2, s, 2, "#c5ffae");
        r(x + 1, y - 1, 2, 2, cream);
      }
      break;
    case "prism":
    case "pact":
    case "clockwork":
    case "moon":
    case "fangs":
    case "hive": {
      const tint = { prism: sky, pact: red, clockwork: gold, moon: purple, fangs: lime, hive: orange }[
        id
      ];
      for (const k of [-1, 1]) {
        line(11, 2, 11 + k * 9, 11, gold, 2);
        line(11 + k * 9, 11, 11, 20, orange, 2);
        r(11 + k * 9, 10, 3, 3, cream);
      }
      oval(12, 12, 7, 7, ink);
      if (id === "prism") {
        for (let i = -5; i <= 5; i++)
          r(7 + Math.abs(i), 12 + i, 11 - 2 * Math.abs(i), 1, i < 1 ? sky : blue);
        line(12, 7, 10, 12, white, 2);
      } else if (id === "pact" || id === "moon") {
        oval(12, 12, 5, 5, tint);
        oval(14, 10, 4, 4, ink);
        if (id === "moon") line(5, 15, 18, 9, cream, 1);
        else r(14, 9, 2, 3, pink);
      } else if (id === "fangs") {
        oval(12, 12, 6, 4, tint);
        r(11, 8, 3, 9, ink);
        r(10, 10, 2, 2, white);
      } else if (id === "clockwork") {
        oval(12, 12, 5, 5, tint);
        r(11, 8, 2, 5, ink);
        r(12, 12, 4, 2, ink);
      } else {
        r(7, 11, 11, 5, tint);
        for (const x of [7, 11, 16]) r(x, 8, 2, 5, gold);
        r(11, 12, 3, 3, cream);
      }
      r(11, 1, 3, 3, cream);
      break;
    }
    case "crown":
      r(3, 10, 18, 9, gold);
      for (let x of [3, 10, 17]) r(x, 5, 4, 6, gold);
      r(10, 12, 4, 4, red);
      break;
    case "magnet":
      r(4, 5, 5, 13, red);
      r(15, 5, 5, 13, red);
      r(6, 16, 12, 4, red);
      r(4, 5, 5, 4, white);
      r(15, 5, 5, 4, white);
      break;
    case "chest":
      r(3, 6, 18, 14, "#aa512c");
      r(3, 7, 18, 5, tan);
      r(3, 11, 18, 2, gold);
      r(5, 6, 2, 14, gold);
      r(17, 6, 2, 14, gold);
      r(10, 11, 4, 5, gold);
      break;
  }
  const out = tile(),
    o = out.getContext("2d");
  for (let [x, y] of [
    [1, 0],
    [0, 1],
    [0, -1],
    [-1, 0],
  ])
    o.drawImage(c, x, y);
  o.globalCompositeOperation = "source-in";
  o.fillStyle = ink;
  o.fillRect(0, 0, 24, 24);
  o.globalCompositeOperation = "source-over";
  o.drawImage(c, 0, 0);
  return (sprites[key] = out);
}
function icon(id) {
  return '<img draggable="false" alt="" src="' + (urlCache[id] ??= sprite(id).toDataURL()) + '">';
}
function flash(id, f) {
  const key = id + f + "hit";
  if (sprites[key]) return sprites[key];
  const c = tile(),
    g = c.getContext("2d");
  g.drawImage(sprite(id, f), 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#fffbdc";
  g.fillRect(0, 0, 24, 24);
  return (sprites[key] = c);
}
