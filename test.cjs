// Run with "node test.cjs" in the project folder. No browser or npm packages required.
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const source = ["data.js", "game.js", "checkpoint.js", "panels.js", "journal.js"]
  .map((file) => fs.readFileSync(__dirname + "/" + file, "utf8"))
  .join("\n");
vm.runInNewContext(source + "\n" + tests.toString() + "\n" + simulate.toString() + "\ntests()", {
  assert,
  console,
  sound() {},
});
function tests() {
  let seed = 7;
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  assert.equal(skills.length + items.length + specials.length, 30);
  for (let i = 0; i < 500; i++) {
    const levels = {};
    for (const c of Object.values(catalog))
      if (isFinite(c.max)) levels[c.id] = i === 0 ? c.max : Math.floor(Math.random() * (c.max + 1));
    const cards = draft(levels);
    assert.equal(new Set(cards).size, 3);
    assert.ok(cards.some((id) => catalog[id].attack));
    assert.ok(cards.every((id) => !levels[id] || levels[id] < catalog[id].max));
  }
  for (const [id, , a, b] of recipes) {
    const r = new Run();
    r.l[a] = r.l[b] = 1;
    r.xp = r.need;
    r.upgrade();
    assert.equal(r.cards[0], id);
    for (let i = 0; i < 4; i++) r.reroll();
    assert.equal(r.rolls, 0);
    r.take(0);
    assert.equal(r.l[id], 1);
    assert.ok(!draft(r.l).includes(id));
    if (id === "freeze") r.enemies[0].hp = 300;
    r.step();
    r.step();
    if (id === "meteor") assert.equal(r.meteors.length, 3);
    if (id === "storm") assert.ok(r.effects.filter((e) => e.type === "arc").length > 3);
    if (id === "freeze") assert.ok(r.enemies.some((e) => e.frost === 1));
    if (id === "wheel") assert.equal(r.leaves, 2);
    if (id === "army") assert.equal(r.allies, 5);
    if (id === "plague") {
      const e = r.enemies[0];
      e.poison = 1;
      r.hit(e, 999);
      assert.ok(r.fog.length >= 2);
    }
  }
  const r = new Run();
  r.xp = 52;
  r.upgrade();
  r.step();
  assert.equal(r.t, 0);
  for (let i = 0; i < 3; i++) {
    assert.equal(r.state, "draft");
    r.take(0);
  }
  assert.equal(r.state, "play");
  assert.equal(r.level, 4);
  r.hp = 1;
  r.collect({ id: "heart" });
  assert.equal(r.hp, 31);
  r.collect({ id: "guard" });
  r.hurtBy(500);
  assert.equal(r.hp, 31);
  r.collect({ id: "bomb" });
  assert.ok(r.kills > 0);
  r.collect({ id: "magnet" });
  assert.ok(r.loot.some((e) => e.pull));
  r.collect({ id: "chest" });
  assert.equal(r.gold, 10);
  r.inv = 0;
  r.l.revive = 1;
  r.hurtBy(500);
  assert.equal(r.hp, r.maxHP);
  r.inv = 0;
  r.hurtBy(500);
  assert.equal(r.state, "lose");
  // V0.2: combat readouts, scaling, independent states and rewards.
  const easy = new Run(0, 0, "easy"),
    hard = new Run(0, 0, "hard"),
    nightmare = new Run(0, 0, "nightmare");
  assert.ok(easy.enemies[0].hp < hard.enemies[0].hp && hard.enemies[0].dmg < nightmare.enemies[0].dmg);
  assert.equal(easy.regen, 1);
  nightmare.gold = 75;
  assert.equal(nightmare.payout, 150);
  nightmare.tick = 1799;
  nightmare.step();
  assert.ok(nightmare.curse);
  nightmare.tick += 89;
  nightmare.step();
  assert.ok(nightmare.hp < nightmare.maxHP);
  const shrine = new Run();
  shrine.tick = 2699;
  shrine.step();
  assert.ok(shrine.shrine);
  shrine.x = shrine.shrine.x;
  shrine.y = shrine.shrine.y;
  shrine.inv = 30;
  for (let k = 0; k < 180; k++) shrine.step();
  assert.equal(shrine.state, "relic");
  assert.equal(new Set(shrine.reward).size, 3);
  shrine.xp = shrine.need;
  shrine.claim(0);
  assert.equal(shrine.state, "draft");
  shrine.take(0);
  assert.equal(shrine.state, "play");
  const relicRun = new Run();
  for (const id of Object.keys(relics)) {
    relicRun.state = "relic";
    relicRun.reward = [id];
    relicRun.claim(0);
  }
  assert.equal(relicRun.maxHP, 145);
  assert.equal(relicRun.critDamage, 2.5);
  assert.equal(relicRun.sporeCount, 2);
  assert.equal(relicRun.power, 1.25);
  assert.equal(relicRun.rolls, 4);
  relicRun.kills = 24;
  relicRun.wantDash = true;
  relicRun.step();
  assert.ok(relicRun.damageLog.comet > 0 && relicRun.damageLog.shock > 0);
  assert.equal(
    relicRun.totalDamage,
    Object.values(relicRun.damageLog).reduce((a, b) => a + b, 0),
  );
  const endless = new Run(0, 0, "endless");
  endless.wave = 10;
  endless.tick = 35999;
  endless.step();
  const tree = endless.enemies.find((e) => e.type === 9);
  assert.ok(tree);
  endless.hit(tree, 999999);
  assert.equal(endless.state, "play");
  assert.equal(endless.round, 1);
  assert.equal(endless.bosses, 1);
  endless.tick = 43199;
  endless.step();
  assert.equal(endless.round, 2);
  assert.ok(endless.enemies.some((e) => e.type === 8));
  assert.equal(endless.damageLog.spore, tree.max);
  const sheet = new Run(2, 2);
  for (const id of [...Object.keys(catalog), ...Object.keys(relics)]) {
    const upgraded = withRank(sheet, id, 1);
    const values = Object.values(measures(upgraded, id));
    assert.ok(values.length > 0 && values.every((x) => x != null && !/NaN|undefined/.test(String(x))));
    assert.ok(!/NaN|undefined/.test(nextEffect(upgraded, id)));
  }
  assert.equal(measures(sheet, "spore")["单枚伤害"], 26);
  assert.equal(measures(withRank(sheet, "fang", 2), "fang")["暴击伤害"], "300%");
  assert.equal(sheet.relics.fang, 0);
  const held = new Run(1, 2, "endless");
  held.shoot(held, 0, 200, 5, "normal", 7, 42);
  held.queenSlain = true;
  held.xp = held.need;
  held.upgrade();
  held.reroll();
  const restored = decodeRun(encodeRun(held, "draft"));
  assert.deepEqual(restored.cards, held.cards);
  assert.ok(restored.queenSlain && restored.shots[0].ids.has(42));
  assert.equal(restored.grid.cells.flat().length, held.enemies.length);
  assert.equal(restored.rolls, 2);
  restored.take(0);
  restored.step();
  assert.throws(() => decodeRun('{"version":1,"data":{}}'));
  assert.throws(() => decodeRun(encodeRun(held, "play")));
  const full = simulate(1);
  console.log(full);
  assert.equal(full.state, "win");
  assert.ok(full.bosses.length === 2);
  assert.ok(full.first > 0 && full.first <= 15);
  assert.ok(full.level >= 26 && full.level <= 36);
  console.log("All checks passed.");
}
function simulate(seed) {
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const g = new Run(),
    timeline = [],
    reward = [],
    bosses = new Set();
  let first = 0;
  const priority = [
    "revive",
    "multi",
    "power",
    "regen",
    "armor",
    "spore",
    "crit",
    "rapid",
    "fire",
    "bolt",
    "leaf",
    "split",
    "bomb",
    "crystal",
    "seed",
    "ice",
    "guard",
    "gas",
  ];
  for (let t = 0; t < 45000; t++) {
    if (t % 200 === 0) {
      keys.clear();
      keys.add(["KeyD", "KeyS", "KeyA", "KeyW"][Math.floor(t / 200) % 4]);
    }
    if (g.state === "relic") g.claim(0);
    if (g.state === "draft") {
      if (!first) first = g.t;
      const i = g.cards.findIndex((id) => catalog[id].group === "进化");
      const pick = i < 0 ? g.cards.indexOf(priority.find((id) => g.cards.includes(id))) : i;
      reward.push(g.cards[Math.max(0, pick)]);
      g.take(Math.max(0, pick));
    }
    if (g.state === "lose" || g.state === "win") break;
    g.step();
    for (const e of g.enemies) if (e.boss) bosses.add(e.id);
    if (t % 3600 === 0) timeline.push(g.level);
  }
  keys.clear();
  return {
    state: g.state,
    time: g.t,
    first,
    level: g.level,
    kills: g.kills,
    bosses: [...bosses],
    timeline,
    reward,
  };
}
