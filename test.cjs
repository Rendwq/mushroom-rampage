// Run with "node test.cjs" in the project folder. No browser or npm packages required.
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const source = [
  "data.js",
  "monsters.js",
  "game.js",
  "resonance.js",
  "checkpoint.js",
  "panels.js",
  "journal.js",
]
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
  // V0.4: reaction order, locks, cooldowns and independent damage sources.
  for (const [id, flow] of Object.entries(reactions)) {
    for (const [a, b] of [flow.pair, flow.pair.slice().reverse()]) {
      const g = new Run(),
        target = g.enemies[0];
      target.hp = target.max = 5000;
      g.l[a] = g.l[b] = 1;
      syncFlow(g);
      assert.equal(g.focus, id);
      g.hit(target, 1, false, a);
      g.hit(target, 1, false, b);
      assert.equal(g.combos[id], 1);
      assert.ok(g.damageLog[id] > 0);
      g.hit(target, 1, false, b);
      assert.equal(g.combos[id], 1);
      g.tick += 130;
      g.hit(target, 1, false, a);
      assert.equal(g.combos[id], 1);
      g.hit(target, 1, false, b);
      assert.equal(g.combos[id], 2);
    }
  }
  const plain = new Run();
  plain.step();
  assert.equal(plain.net, null);
  for (const mode of Object.keys(modes)) {
    const g = new Run(0, 0, mode, true);
    g.step();
    assert.ok(!g.net.active);
    const first = g.net.last;
    g.tick += 90;
    colonyStep(g);
    assert.ok(g.net.active && g.rate > 1);
    g.x += 60;
    colonyStep(g);
    assert.ok(!g.net.active && g.net.cells[g.net.last].parent === first);
    for (let i = 0; i < 13; i++) g.hit(g.spawn(0), 5000);
    assert.equal(g.net.sprouts, 1);
    assert.equal(g.net.food, 3);
    g.l.gas = g.l.bolt = g.l.fire = 1;
    syncFlow(g);
    const t = g.enemies[1];
    t.hp = t.max = 5000;
    t.x = g.x;
    t.y = g.y;
    g.grid.rebuild(g.enemies);
    g.tick = 120;
    g.t = 2;
    colonyStep(g);
    assert.ok(
      g.damageLog.mycelium > 0 &&
        t.poison &&
        t.burnUntil > g.tick &&
        t.infectionUntil > g.tick &&
        g.combos.flashfire,
    );
    const copy = decodeRun(encodeRun(g, "play"));
    assert.equal(JSON.stringify(copy.net), JSON.stringify(g.net));
    assert.equal(copy.focus, g.focus);
    copy.step();
  }
  for (const level of artifactLevels) {
    const g = new Run();
    g.level = level - 1;
    g.xp = 10000;
    g.upgrade();
    g.take(0);
    assert.ok(artifactOffer(g));
    g.reroll();
    assert.equal(g.rolls, 3);
    for (let i = 0; i < 3; i++) {
      const copy = decodeRun(encodeRun(g, "draft")),
        key = copy.cards[i];
      copy.take(i);
      assert.equal(copy.l[key], 1);
      assert.equal(copy.level, level + 1);
      assert.equal(copy.state, "draft");
      assert.ok(copy.hp <= copy.maxHP);
      assert.ok(!artifactOffer(copy));
    }
    g.declineArtifact();
    assert.equal(g.level, level + 1);
  }
  const legacy = JSON.parse(encodeRun(plain, "play"));
  legacy.version = 1;
  for (const key of ["focus", "net", "combos"]) delete legacy.data[key];
  for (const [key] of artifacts) delete legacy.data.l[key];
  const old = decodeRun(JSON.stringify(legacy));
  old.step();
  assert.equal(old.net, null);
  assert.equal(old.sporeBase, 21);
  // Three distinct movesets, deterministic telegraphs, and checkpoint timing.
  for (const type of [8, 9]) {
    const g = new Run(),
      e = g.spawn(type, false, 330);
    const moves = new Set();
    for (const [phase, fraction] of [
      [1, 1],
      [2, 0.6],
      [3, 0.27],
    ]) {
      e.hp = e.max * fraction;
      bossMotion(g, e, 330);
      assert.equal(e.phase, phase);
      for (let i = 0; i < 3; i++) {
        e.cd = 0;
        bossMotion(g, e, 330);
        moves.add(e.cast);
        assert.ok(e.finishAt > g.tick);
        const copy = decodeRun(encodeRun(g, "play"));
        assert.deepEqual(copy.hazards, g.hazards);
        assert.equal(copy.enemies.at(-1).cast, e.cast);
        g.tick = e.finishAt;
        bossMotion(g, e, 330);
        assert.equal(e.cast, "");
        g.hazards = [];
      }
    }
    assert.deepEqual([...moves].sort(), [...new Set(bossPatterns[e.id].flat())].sort());
    assert.ok(g.shots.length);
  }
  for (const [distance, dash, hit] of [
    [0, false, false],
    [100, false, true],
    [120, true, false],
    [240, false, false],
  ]) {
    const g = new Run(),
      boss = g.spawn(9, false, 320);
    const h = markDanger(g, boss, "hollow", g.x + distance, g.y, 235, 79, 91);
    g.tick = h.at - 1;
    g.t = g.tick * STEP;
    const copy = decodeRun(encodeRun(g, "play"));
    copy.wantDash = dash;
    copy.step();
    assert.equal(copy.hp < copy.maxHP, hit);
    assert.equal(copy.hazards.length, 0);
  }
  for (const affix of Object.keys(affixes)) {
    const g = new Run(),
      e = g.spawn(4, true, 300, 0, affix);
    assert.equal(e.affix, affix);
    e.nextSpell = 0;
    const before = e.x;
    g.enemyStep(e);
    if (affix === "swift") assert.ok(before - e.x > e.speed * STEP);
    if (affix === "thunderous") assert.equal(g.hazards[0].kind, "stormbolt");
    if (affix === "shell") {
      const roll = Math.random;
      Math.random = () => 0.5;
      g.hit(e, 100);
      Math.random = roll;
      assert.equal(e.max - e.hp, 60);
    }
    g.hit(e, 999999);
    assert.equal(g.eliteKills, 1);
    assert.equal(g.hazards.length, affix === "volatile" ? 1 : 0);
  }
  const mobRun = new Run();
  for (const type of [10, 11, 12]) {
    const e = mobRun.spawn(type, false, 280, 0);
    assert.ok(!e.boss);
    e.cd = 0;
    const target = mobRun.spawn(4, false, 300, 0);
    target.hp = 1;
    mobRun.grid.rebuild(mobRun.enemies);
    mobRun.enemyStep(e);
    if (type === 10) assert.ok(mobRun.hazards.some((h) => h.kind === "pollen"));
    if (type === 11) assert.ok(target.hp > 1);
    if (type === 12) assert.ok(e.landing > 0);
  }
  // Crossing a health threshold while casting must not move the announced paths.
  const volleyRun = new Run(),
    caster = volleyRun.spawn(8, false, 300, 0);
  caster.turn = 1;
  openCast(volleyRun, caster);
  const warning = volleyAngles(caster);
  caster.hp = caster.max * 0.25;
  bossMotion(volleyRun, caster, 300);
  assert.deepEqual(volleyAngles(caster), warning);
  volleyRun.tick = caster.finishAt;
  bossMotion(volleyRun, caster, 300);
  assert.equal(volleyRun.shots.length, warning.length);
  // Each build has enough time to sidestep the opening pattern while returning fire.
  for (const flow of Object.values(reactions))
    for (const type of [8, 9]) {
      const g = new Run();
      g.enemies = [];
      const enemy = g.spawn(type, false, 300, 0);
      g.grid.rebuild(g.enemies);
      for (const skill of flow.pair) g.l[skill] = 3;
      syncFlow(g);
      enemy.cd = 0;
      g.step();
      assert.ok(enemy.cast);
      keys.add("KeyW");
      for (let tick = 0; tick < 80; tick++) g.step();
      keys.clear();
      assert.equal(g.hp, g.maxHP);
      assert.ok(enemy.hp < enemy.max);
    }
  const webRun = new Run();
  const web = markDanger(webRun, webRun.spawn(8), "web", webRun.x, webRun.y, 82);
  webRun.tick = web.at;
  resolveHazards(webRun);
  assert.ok(webRun.webUntil > webRun.tick);
  webRun.tick = web.expires;
  resolveHazards(webRun);
  assert.equal(webRun.hazards.length, 0);
  const colony = simulate(1, true);
  console.log("Colony", colony);
  assert.equal(colony.state, "win");
  assert.ok(colony.sprouts > 0 && colony.coverage > 0);
  const full = simulate(1);
  console.log(full);
  assert.equal(full.state, "win");
  assert.ok(full.bosses.length === 2);
  assert.ok(full.first > 0 && full.first <= 15);
  assert.ok(full.level >= 26 && full.level <= 36);
  console.log("All checks passed.");
}
function simulate(seed, network = false) {
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const g = new Run(0, 0, "normal", network),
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
    sprouts: g.net?.sprouts,
    coverage: g.net?.count,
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
