// Run with "node test.cjs" in the project folder. No browser or npm packages required.
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const source = [
  "data.js",
  "heroes.js",
  "monsters.js",
  "expedition.js",
  "game.js",
  "resonance.js",
  "growth.js",
  "trials.js",
  "checkpoint.js",
  "panels.js",
  "journal.js",
]
  .map((file) => fs.readFileSync(__dirname + "/" + file, "utf8"))
  .join("\n");
if (process.argv.includes("--balance") || process.argv.includes("--soak")) {
  // Run the full matrix with native built-ins. The driver only sees the local game sources.
  const driver = fs.readFileSync(__dirname + "/balance.cjs", "utf8");
  vm.compileFunction(source + "\n" + driver, ["assert", "sound"])(assert, () => {});
} else vm.runInNewContext(source + "\n" + [trialChecks, tests, simulate].join("\n") + "\ntests()", {
  assert,
  console,
  sound() {},
  extended: process.argv.includes("--heroes"),
});
function trialChecks() {
  const day = "2026-12-13",
    spec = trialSpec("daily", day);
  assert.equal(trialDay(new Date(2026, 11, 13, 0, 1)), day);
  assert.deepEqual(spec, trialSpec("daily", day));
  assert.notEqual(spec.seed, trialSpec("daily", "2026-12-14").seed);
  assert.throws(() => trialSpec("daily", "2026-02-31"));
  const original = Math.random;
  function replay(stride, restore) {
    let r = trialRun(spec);
    for (let i = 0; i < 8500; i++) {
      if (i % stride === 0) for (let j = 0; j < 5; j++) Math.random();
      if (i % 200 === 0) {
        keys.clear();
        keys.add(["KeyD", "KeyS", "KeyA", "KeyW"][(i / 200) % 4]);
      }
      if (i % 263 === 0) r.wantDash = true;
      if (restore && (i % 789 === 0 || r.state === "draft")) r = decodeRun(encodeRun(r, r.state));
      while (r.state === "draft") {
        r.reroll();
        r.take(0);
      }
      if (r.state === "relic") r.claim(0);
      if (r.heroState.energy === fullCharge) castUltimate(r);
      r.step();
    }
    keys.clear();
    assert.equal(r.tick, 8500);
    return JSON.parse(encodeRun(r, r.state));
  }
  const baseline = replay(1, false);
  assert.deepEqual(replay(4, true), baseline);
  Math.random = original;
  const bad = JSON.parse(JSON.stringify(baseline));
  bad.data.trial.seed++;
  assert.throws(() => decodeRun(JSON.stringify(bad)));
  const colonyDay = Array.from({ length: 28 }, (_, i) =>
    trialSpec("daily", "2026-12-" + String(i + 1).padStart(2, "0")),
  ).find((s) => s.net);
  const netRun = trialRun(colonyDay);
  for (let i = 0; i < 180; i++) netRun.step();
  const netCopy = decodeRun(encodeRun(netRun, "play"));
  // Empty cells are sparse in memory and represented by null in JSON.
  assert.equal(JSON.stringify(netCopy.net), JSON.stringify(netRun.net));
  assert.equal(netCopy.random(), netRun.random());
  const relicRun = trialRun(spec);
  relicRun.shrine = { x: relicRun.x, y: relicRun.y, r: 82, progress: 179, end: 900 };
  relicRun.events();
  const relicCopy = decodeRun(encodeRun(relicRun, "relic"));
  assert.deepEqual(relicRun.reward, relicCopy.reward);
  assert.equal(relicRun.random(), relicCopy.random());
  const legacy = JSON.parse(encodeRun(new Run(), "play"));
  legacy.version = 6;
  delete legacy.data.trial;
  assert.equal(decodeRun(JSON.stringify(legacy)).trial, null);

  const life = trialRun(trialSpec("life"));
  for (let i = 0; i < 500; i++)
    assert.ok(
      !draft(life.l, [], life.hero, () => life.random(), life.singleLife).includes("revive"),
    );
  life.l.revive = life.growth.rebirth = 1;
  life.hurtBy(9999);
  assert.equal(life.state, "lose");
  assert.ok(!life.usedLife && !life.usedBud);
  const speed = trialRun(trialSpec("speed"));
  assert.equal(speed.tempo, 2);
  speed.tick = 2700;
  speed.t = speed.tick * STEP;
  speed.events();
  assert.equal(speed.elapsed, 22.5);
  assert.equal((speed.shrine.end - speed.tick) / 60 / speed.clockRate, 10);
  Object.assign(speed, speed.trip.fields[0]);
  tripStep(speed);
  assert.equal((speed.trip.fields[0].ready - speed.tick) / 60 / speed.clockRate, 7);
  for (const [tick, type] of [
    [14400, 8],
    [36000, 9],
  ]) {
    speed.tick = tick;
    speed.t = tick * STEP;
    speed.wave = waves.findIndex((w) => w[0] === speed.t) - 1;
    speed.director();
    assert.ok(speed.enemies.some((e) => e.type === type));
    assert.equal(speed.elapsed, type === 8 ? 120 : 300);
  }
  let rush = trialRun(trialSpec("rush"));
  for (const [i, type] of [8, 9, 8, 9].entries()) {
    const boss = rush.enemies.find((e) => e.boss && e.hp > 0);
    assert.equal(boss.type, type);
    rush.hit(boss, 1e6);
    assert.equal(rush.state, i === 3 ? "win" : "play");
    if (i === 3) break;
    rush = decodeRun(encodeRun(rush, "play"));
    rush.tick += 239;
    rush.director();
    assert.ok(!rush.enemies.some((e) => e.hp > 0));
    rush.tick++;
    rush.director();
  }
  const memory = new Map([
    [slotKey, "adventure"],
    ["mushrun.v1", "profile"],
  ]);
  globalThis.localStorage = {
    getItem: (k) => memory.get(k),
    setItem: (k, v) => memory.set(k, v),
    removeItem: (k) => memory.delete(k),
  };
  const r = (globalThis.run = trialRun(spec));
  r.state = "pause";
  assert.ok(writeSlot());
  const resumed = readSlot(trialSlotKey);
  assert.equal(resumed.trial.day, day);
  assert.equal(resumed.state, "play");
  assert.equal(discover({}, resumed), false);
  r.state = "end";
  assert.equal(recordTrial(r), null);
  r.state = "lose";
  assert.equal(recordTrial(r).rank, 1);
  resumed.state = "lose";
  assert.equal(recordTrial(resumed), null);
  assert.equal(readSlot(trialSlotKey), null);
  for (const [i, [win, tick, kills, bosses]] of [
    [false, 900, 15, 0],
    [false, 800, 10, 1],
    [true, 950, 21, 2],
    [true, 950, 22, 2],
    [true, 950, 22, 2],
    [true, 900, 21, 2],
  ].entries()) {
    const a = trialRun(spec, i + 2);
    Object.assign(a, { state: win ? "win" : "lose", tick, kills, bosses });
    assert.equal(recordTrial(a).first, i === 2);
    assert.equal(recordTrial(a), null);
  }
  assert.deepEqual(
    readBoard(spec).rows.map((row) => row.attempt),
    [7, 5, 6, 4, 3],
  );
  assert.equal(readBoard(trialSpec("daily", "2026-12-14")).count, 0);
  assert.equal(readBoard(trialSpec("speed")).count, 0);
  const lab = new Run();
  lab.sandbox = {};
  globalThis.run = lab;
  assert.equal(writeSlot(), false);
  assert.equal(recordTrial(lab), null);
  clearSlot(trialSlotKey);
  assert.equal(memory.get(slotKey), "adventure");
  assert.equal(memory.get("mushrun.v1"), "profile");
  delete globalThis.run;
  delete globalThis.localStorage;
  console.log("Trial replay, checkpoints, rules and rankings passed.");
}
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
  assert.ok(
    easy.enemies[0].hp < hard.enemies[0].hp && hard.enemies[0].dmg < nightmare.enemies[0].dmg,
  );
  assert.equal(easy.regen, 1);
  for (const g of [easy, hard, nightmare]) {
    const base = types[9][2] * modes[g.mode].hp;
    assert.ok(Math.abs(g.spawn(9).max - base * (modes[g.mode].kingScale || 1)) < 1e-6);
    const raw = JSON.parse(encodeRun(g, "play"));
    assert.equal(decodeRun(JSON.stringify(raw)).kingScale, g.kingScale);
    raw.version = 7;
    delete raw.data.kingScale;
    assert.equal(decodeRun(JSON.stringify(raw)).spawn(9).max, base);
    g.enemies.pop();
  }
  const classic = trialRun(trialSpec("life"));
  assert.equal(classic.spawn(9).max, types[9][2] * modes.hard.hp);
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
    assert.ok(
      values.length > 0 && values.every((x) => x != null && !/NaN|undefined/.test(String(x))),
    );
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
  // V0.6: independent world generation, bounded resource exchange, and exact stock recovery.
  for (const region of regionIds)
    for (let seed = 1; seed <= 40; seed++) {
      const t = freshTrip(region, seed);
      assert.deepEqual(t, freshTrip(region, seed));
      assert.ok(validTrip({ trip: t, state: "play" }));
      const sites = t.nodes;
      assert.equal(sites.filter((n) => n.kind === "trader").length, 2);
      assert.equal(sites.filter((n) => n.kind === "cache").length, 4);
      assert.equal(new Set(sites.filter((n) => n.kind === "story").map((n) => n.story)).size, 6);
      for (const n of sites) {
        assert.ok(n.x >= 108 && n.x < W - 108 && n.y >= 98 && n.y < H - 98);
        assert.ok(sites.every((other) => other === n || distance2(n, other) > 200 ** 2));
        assert.ok(t.fields.every((f) => distance2(n, f) > (100 + FIELD_RADIUS) ** 2));
      }
    }
  const visit = (r, n) => {
    r.x = n.x;
    r.y = n.y;
    openNode(r);
  };
  for (const mode of Object.keys(modes))
    for (const region of regionIds) {
      const r = new Run(1, 0, mode, true, region);
      r.trip = freshTrip(region, 432);
      const t = r.trip,
        c = t.nodes.find((n) => n.kind === "cache"),
        m = t.nodes.find((n) => n.kind === "trader"),
        gate = t.nodes.find((n) => n.kind === "gate");
      r.hp = 20;
      visit(r, c);
      visit(r, c);
      assert.equal(t.opened, 1);
      assert.equal(t.sand, 22);
      assert.equal(r.hp, 40);
      visit(r, gate);
      assert.ok(distance2(r, gate) > 2000 ** 2);
      const dest = r.x;
      openNode(r);
      assert.equal(r.x, dest);
      r.tick += 180;
      openNode(r);
      assert.equal(r.x, gate.x);
      visit(r, m);
      assert.ok(takeVisit(r, 2));
      assert.equal(t.sand, 0);
      const restoredVisit = decodeRun(encodeRun(r, "visit"));
      assert.deepEqual(restoredVisit.trip, r.trip);
      assert.equal(restoredVisit.relics[m.stock[2]], 1);
      assert.equal(takeVisit(restoredVisit, 1), false);
      restoredVisit.trip.sand = 100;
      assert.equal(takeVisit(restoredVisit, 2), false);
      assert.ok(takeVisit(restoredVisit, 1));
      assert.ok(takeVisit(restoredVisit, 0));
      assert.equal(restoredVisit.state, "play");
      assert.equal(restoredVisit.gold, 0);
      if (mode === "endless") {
        restoredVisit.tick = 43200;
        restoredVisit.t = 720;
        tripStep(restoredVisit);
        assert.equal(restoredVisit.trip.nodes.find((n) => n.kind === "trader").done, false);
      }
    }
  for (let s = 0; s < stories.length; s++)
    for (const choice of [0, 1]) {
      const r = new Run();
      r.hp = 62;
      const n = r.trip.nodes.find((n) => n.story === s);
      visit(r, n);
      const { price, blood } = visitChoices(r)[choice];
      if (blood) {
        r.hp = blood;
        assert.ok(!takeVisit(r, choice));
        r.hp = 62;
      }
      if (price) {
        r.trip.sand = price - 1;
        assert.ok(!takeVisit(r, choice));
      }
      r.trip.sand = 60;
      const copy = decodeRun(encodeRun(r, "visit"));
      assert.ok(takeVisit(copy, choice));
      assert.equal(copy.trip.completed, 1);
      assert.equal(copy.state, "play");
      openNode(copy);
      assert.equal(copy.state, "play");
      if (price) assert.equal(copy.trip.sand, 60 - price);
      if (blood) assert.equal(copy.hp, 62 - blood);
      if (s === 4 && choice === 0) assert.ok(copy.trip.nodes.every((n) => n.seen));
    }
  // Same map and starting budget: detouring to a cache funds a relic, buying early funds a boost.
  const route = (detour) => {
    const r = new Run(0, 0, "normal", true, "cave");
    r.trip = freshTrip("cave", 56);
    const trader = r.trip.nodes.find((n) => n.kind === "trader");
    if (detour)
      visit(
        r,
        r.trip.nodes.find((n) => n.kind === "cache"),
      );
    visit(r, trader);
    if (!detour) assert.ok(!takeVisit(r, 2));
    const expected = trader.stock[detour ? 2 : 1];
    assert.ok(takeVisit(r, detour ? 2 : 1));
    assert.equal(detour ? r.relics[expected] : r.l[expected], detour ? 1 : wares[expected][4]);
    assert.equal(r.trip.sand, (detour ? 22 : 12) - wares[expected][2]);
    assert.equal(r.gold, 0);
    closeNode(r);
    colonyStep(r);
    travelTo(
      r,
      r.trip.nodes.find((n) => n.kind === "gate"),
    );
    colonyStep(r);
    assert.equal(r.net.cells[r.net.last].parent, -1);
  };
  route(true);
  route(false);
  const hot = new Run(0, 0, "normal", false, "forge");
  const vent = hot.trip.fields[0];
  hot.tick = 480;
  hot.x = vent.x;
  hot.y = vent.y;
  assert.equal(hot.power, 1.35);
  tripStep(hot);
  assert.equal(hot.hp, 96);
  hot.x += 150;
  assert.equal(hot.power, 1);
  const cave = new Run(0, 0, "normal", false, "cave"),
    spring = cave.trip.fields[0];
  cave.x = spring.x;
  cave.y = spring.y;
  tripStep(cave);
  assert.equal(cave.inv, 3);
  cave.inv = 0;
  cave.tick = 839;
  tripStep(cave);
  assert.equal(cave.inv, 0);
  cave.tick++;
  tripStep(cave);
  assert.equal(cave.inv, 3);
  const old5 = JSON.parse(encodeRun(hot, "play"));
  old5.version = 3;
  delete old5.data.trip;
  assert.equal(decodeRun(JSON.stringify(old5)).trip.region, "forest");
  assert.equal(recordKey("normal", true, "forest"), "normal.net");
  // V0.7: each hero has a passive and a timed, manually triggered ultimate.
  assert.equal(heroes.length, 5);
  for (let i = 0; i < heroes.length; i++) {
    const g = new Run(i),
      h = heroes[i];
    assert.equal(g.maxHP, h.hp);
    assert.equal(g.l[h.start], 1);
    assert.equal(castUltimate(g), false);
    assert.equal(g.heroState.energy, 3600);
    g.hit(g.enemies[7], 9999);
    assert.equal(g.heroState.energy, 3630);
    chargeHero(g, fullCharge);
    g.state = "draft";
    assert.equal(castUltimate(g), false);
    g.state = "play";
    assert.ok(castUltimate(g));
    assert.equal(castUltimate(g), false);
    assert.equal(g.heroState.casts, 1);
    if (i === 0) {
      g.shoot(g, 0, 0, 10, "enemy", 5);
      g.step();
      assert.equal(g.hp, g.maxHP);
      assert.ok(!g.shots.some((b) => b.type === "enemy"));
    } else g.step();
    assert.equal(g.heroState.energy, 0);
    const left = h.seconds * 60 - 1;
    g.state = "pause";
    g.step();
    assert.equal(g.heroState.left, left);
    const restored = decodeRun(encodeRun(g, "play"));
    assert.deepEqual(restored.heroState, g.heroState);
    assert.equal(restored.hero, i);
    for (let j = 0; j < 24; j++) restored.step();
    assert.ok(restored.damageLog.ultimate > 0, h.name);
    restored.heroState.left = 1;
    restored.step();
    assert.equal(restored.heroState.left, 0);
    restored.step();
    assert.ok(restored.heroState.energy >= 2);
    let normal = 0,
      favored = 0;
    for (let n = 0; n < 1400; n++) {
      const count = (ids) => ids.filter((id) => h.picks.includes(id)).length;
      normal += count(draft(g.l));
      const cards = draft(g.l, [], i);
      assert.equal(new Set(cards).size, 3);
      assert.ok(cards.some((id) => catalog[id].attack));
      favored += count(cards);
    }
    assert.ok(favored > normal, h.name);
    console.log(h.name, "recommended picks", normal, "->", favored);
  }
  {
    const g = new Run();
    g.l.multi = 2;
    g.enemies[0].hp = g.enemies[0].max = 500;
    g.heroState.counter = 4;
    g.attack();
    assert.equal(g.shots.filter((b) => b.ember).length, 1);
    const copy = decodeRun(encodeRun(g, "play"));
    for (let j = 0; j < 15; j++) copy.step();
    assert.ok(copy.damageLog.talent > 0);
    const obj = JSON.parse(encodeRun(g, "play"));
    obj.data.heroState.energy = fullCharge + 1;
    assert.throws(() => decodeRun(JSON.stringify(obj)));
    obj.version = 4;
    delete obj.data.heroState;
    assert.deepEqual(decodeRun(JSON.stringify(obj)).heroState, freshHeroState());
  }
  {
    const g = new Run(1),
      before = g.speed;
    g.wantDash = true;
    g.step();
    assert.equal(g.leaves, 3);
    assert.equal(g.heroState.counter, 179);
    g.heroState.counter = 1;
    g.step();
    assert.equal(g.leaves, 1);
    chargeHero(g, fullCharge);
    castUltimate(g);
    assert.ok(Math.abs(g.speed - before * 1.25) < 1e-8);
    heroStep(g);
    assert.ok(g.enemies.some((e) => e.slow > 0));
  }
  {
    const g = new Run(2),
      target = g.enemies[0];
    g.l.crit = 9;
    target.hp = 5000;
    for (let n = 0; n < 4; n++) g.hit(target, 1);
    assert.equal(g.heroState.pending, 1);
    heroStep(g);
    assert.ok(g.damageLog.talent > 0);
    assert.equal(g.heroState.counter, 0);
    const boss = g.spawn(8, false, 400);
    assert.equal(starTarget(g), boss);
  }
  {
    const g = new Run(3);
    assert.equal(g.allies, 2);
    g.l.life = g.l.seed = 1;
    assert.equal(g.allies, 3);
    const period = g.allyPeriod;
    chargeHero(g, fullCharge);
    castUltimate(g);
    assert.equal(g.allies, 8);
    assert.equal(g.allyPeriod, period / 2);
    g.heroState.left = 0;
    assert.equal(g.allies, 3);
  }
  {
    const g = new Run(4);
    g.shield = true;
    g.hurtBy(10);
    assert.equal(g.shield, false);
    heroStep(g);
    assert.ok(g.damageLog.talent > 0);
    g.inv = 0;
    g.hurtBy(10);
    assert.ok(g.hp < g.maxHP);
    const hp = g.hp;
    g.shield = true;
    g.inv = 0;
    chargeHero(g, fullCharge);
    castUltimate(g);
    g.hurtBy(9999);
    assert.equal(g.hp, hp);
    assert.ok(g.shield);
  }
  // V0.8: balance, prerequisites, snapshotted bonuses, collection and refund invariants.
  const profile = { money: 2250 };
  initGrowth(profile);
  assert.equal(talents.length, 12);
  assert.equal(growthPoints(profile.growth), 0);
  assert.equal(buyTalent(profile, "keen"), false);
  assert.equal(buyTalent(profile, "awaken"), false);
  assert.equal(buyTalent({ ...profile, money: 39 }, "might"), false);
  assert.equal(profile.money, 2250);
  for (const n of talents) {
    if (n.pos === 2) assert.equal(buyTalent(profile, talents[n.tree * 4 + 3].id), false);
    for (const price of n.costs) {
      const before = profile.money;
      assert.ok(buyTalent(profile, n.id));
      assert.equal(before - profile.money, price);
    }
    assert.equal(buyTalent(profile, n.id), false);
  }
  assert.equal(profile.money, 0);
  assert.equal(growthSpent(profile.growth), 2250);
  assert.equal(growthPoints(profile.growth), 24);
  const fullyGrown = readGrowth(profile.growth);
  {
    const g = new Run(0, 0, "normal", false, "cave", activeGrowth(profile));
    assert.equal(g.hp, 144);
    assert.equal(g.regen, 0.6);
    assert.ok(Math.abs(g.speed - 243) < 1e-7);
    assert.equal(g.power, 1.12);
    assert.equal(g.rate, 1.1);
    assert.equal(g.crit, 0.11);
    assert.equal(g.heroState.energy, 6000);
    assert.equal(g.rolls, 5);
    assert.equal(g.trip.sand, 20);
    assert.equal(g.pickupRadius, 590);
    g.l.fangs = 1;
    assert.equal(g.regen, 0);
    g.gold = 100;
    assert.equal(g.payout, 115);
    g.l.revive = 1;
    g.hurtBy(9999);
    assert.ok(g.usedLife && !g.usedBud);
    g.inv = 0;
    g.hurtBy(9999);
    assert.ok(g.usedBud && g.hp === 44 && g.inv === 3);
    const raw = encodeRun(g, "play");
    profile.growthOff = true;
    assert.equal(growthPoints(activeGrowth(profile)), 0);
    assert.equal(growthPoints(profile.growth), 24);
    assert.ok(refundGrowth(profile));
    assert.equal(refundGrowth(profile), false);
    assert.equal(profile.money, 2250);
    assert.equal(growthPoints(g.growth), 24);
    const copy = decodeRun(raw);
    assert.ok(copy.usedBud);
    assert.equal(copy.rolls, 5);
    assert.equal(copy.trip.sand, 20);
    assert.deepEqual(copy.growth, fullyGrown);
    copy.inv = 0;
    copy.hurtBy(9999);
    assert.equal(copy.state, "lose");
    const malformed = JSON.parse(raw);
    malformed.data.growth.might = 0;
    assert.throws(() => decodeRun(JSON.stringify(malformed)));
    const old = JSON.parse(encodeRun(new Run(), "play"));
    old.version = 5;
    for (const k of ["growth", "defeated", "newFinds", "usedBud"]) delete old.data[k];
    assert.equal(growthPoints(decodeRun(JSON.stringify(old)).growth), 0);
  }
  {
    const p = { money: 0 },
      g = new Run();
    initGrowth(p);
    assert.equal(collectionList.length, 73);
    assert.equal(new Set(collectionList.map((c) => c.key)).size, 73);
    g.sandbox = {};
    assert.equal(discover(p, g), false);
    delete g.sandbox;
    g.cards = ["fire", "bolt", "ice"];
    assert.ok(discover(p, g));
    assert.deepEqual(g.newFinds, ["piece.spore"]);
    assert.ok(!p.collection["piece.fire"]);
    g.cards = [];
    g.hit(g.enemies[0], 999);
    const copy = decodeRun(encodeRun(g, "play"));
    assert.ok(discover(p, copy));
    assert.ok(p.collection["mob.slime"]);
    assert.deepEqual(copy.newFinds, ["piece.spore", "mob.slime"]);
    assert.equal(discover(p, copy), false);
    assert.equal(claimGift(p, 10), false);
    for (let i = 0; i < heroes.length; i++) {
      const r = new Run(i, 0, "normal", false, regionIds[i % 3]);
      r.state = "win";
      for (const id in catalog) r.l[id] = 1;
      for (const id in relics) r.grantRelic(id);
      for (const id in reactions) r.combos[id] = 1;
      r.defeated = types.map((_, j) => j);
      discover(p, r);
    }
    assert.equal(Object.keys(p.collection).length, 73);
    assert.equal(claimGift(p, 73), false);
    for (const [n] of giftLevels) {
      assert.ok(claimGift(p, n));
      initGrowth(p);
      assert.equal(claimGift(p, n), false);
    }
    assert.equal(p.money, 880);
    assert.equal(availableGift(p), null);
    const legacyProfile = {
      wins: 1,
      badges: ["hunt"],
      records: { "normal.net.forge": { wins: 1 } },
    };
    initGrowth(legacyProfile);
    assert.deepEqual(Object.keys(legacyProfile.collection).sort(), [
      "mob.king",
      "mob.queen",
      "region.forge",
    ]);
  }
  trialChecks();
  if (extended)
    for (const id of trialIds) {
      const r = trialRun(trialSpec(id, "2026-12-13"));
      const sample = simulate(1, false, "forest", 0, true, null, r);
      console.log(id, sample.state, r.elapsed, r.level, r.bosses, r.kills);
      assert.equal(sample.state, "win");
      assert.equal(r.bosses, id === "rush" ? 4 : 2);
    }
  for (const region of ["cave", "forge"]) {
    const sample = simulate(1, false, region);
    console.log(region, sample.state, sample.time, sample.level);
    assert.equal(sample.state, "win");
  }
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
  if (extended)
    for (let i = 0; i < heroes.length; i++) {
      const sample = simulate(1, false, "forest", i, true);
      console.log(heroes[i].name, sample.state, sample.time, sample.level, sample.casts);
      assert.equal(sample.state, "win", heroes[i].name);
      assert.ok(sample.casts > 0 && sample.level >= 26 && sample.level <= 36);
    }
  if (extended) {
    const max = simulate(1, false, "forest", 0, true, fullyGrown);
    console.log("Max talents", max.state, max.time, max.level, max.casts);
    assert.equal(max.state, "win");
  }
  console.log("All checks passed.");
}
function simulate(
  seed,
  network = false,
  region = "forest",
  hero = 0,
  useSkill = false,
  growth,
  trial,
) {
  const layoutSeed = seed;
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const g = trial || new Run(hero, 0, "normal", network, region, growth),
    timeline = [],
    reward = [],
    bosses = new Set();
  if (!trial) {
    g.trip = freshTrip(region, layoutSeed);
    g.trip.sand += bonus(g.growth, "purse");
  }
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
    if (useSkill && g.heroState.energy === fullCharge) castUltimate(g);
    g.step();
    for (const e of g.enemies) if (e.boss) bosses.add(e.id);
    if (t % 3600 === 0) timeline.push(g.level);
  }
  keys.clear();
  return {
    casts: g.heroState.casts,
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
