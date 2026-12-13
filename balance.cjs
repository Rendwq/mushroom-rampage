// Loaded by node test.cjs --balance. Same movement and card priorities in each comparison.
const fullTree = Object.fromEntries(talents.map((n) => [n.id, n.costs.length]));
const results = [];
function sample(
  group,
  seed,
  hero,
  mode,
  region,
  { flow = "", net = false, full = false, trial, stress = false } = {},
) {
  const oldRandom = Math.random;
  Math.random = tripRandom(seed);
  try {
    const r = trial
      ? trialRun(trial)
      : new Run(hero, 0, mode, net, region, full ? fullTree : undefined);
    if (!trial) {
      r.trip = freshTrip(region, seed);
      r.trip.sand += bonus(r.growth, "purse");
    }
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
    const end = (stress ? 1800 : mode === "endless" ? 1200 : 780) * 60;
    let first = 0,
      peak = 0,
      loot = 0,
      shots = 0,
      total = 0;
    const checkpoints = [];
    while (r.tick < end && r.state !== "lose" && r.state !== "win") {
      if (r.state === "relic") r.claim(0);
      while (r.state === "draft") {
        first ||= r.t;
        const missing = flow ? reactions[flow].pair.filter((k) => !r.l[k]) : [];
        while (
          missing.length &&
          !missing.some((k) => r.cards.includes(k)) &&
          r.rolls &&
          !artifactOffer(r)
        )
          r.reroll();
        const choices = [
          ...missing,
          ...r.cards.filter((k) => catalog[k].group === "进化"),
          ...(flow ? reactions[flow].pair : []),
          ...priority,
        ];
        const pick = choices.find((k) => r.cards.includes(k));
        r.take(Math.max(0, r.cards.indexOf(pick)));
        if (flow && reactions[flow].pair.every((k) => r.l[k])) r.focus = flow;
      }
      if (r.tick % 200 === 0) {
        keys.clear();
        keys.add(["KeyD", "KeyS", "KeyA", "KeyW"][(r.tick / 200) % 4]);
      }
      if (r.heroState.energy === fullCharge) castUltimate(r);
      if (stress) r.inv = 1; // Only the soak test suppresses incoming damage.
      assert.equal(r.state, "play");
      r.step();
      peak = Math.max(peak, r.enemies.length);
      loot = Math.max(loot, r.loot.length);
      shots = Math.max(shots, r.shots.length);
      total += r.enemies.length;
      if (stress && r.tick % 18000 === 0) {
        const raw = encodeRun(r, r.state);
        assert.equal(decodeRun(raw).tick, r.tick);
        checkpoints.push([r.tick / 3600, r.enemies.length, r.loot.length, Buffer.byteLength(raw)]);
      }
    }
    assert.ok(Number.isFinite(r.hp) && Number.isFinite(r.totalDamage) && peak <= 286);
    assert.ok(r.state === "win" || r.state === "lose" || r.mode === "endless", "unresolved game");
    if (stress) {
      assert.equal(r.tick, end);
      console.log(
        "stress [min,enemies,drops,bytes]",
        JSON.stringify(checkpoints),
        "mean enemies",
        Math.round(total / r.tick),
      );
    }
    const row = {
      group,
      seed,
      hero: r.hero,
      mode: r.mode,
      region: r.trip.region,
      flow,
      net: !!r.net,
      full,
      state: r.state,
      time: +r.elapsed.toFixed(2),
      level: r.level,
      first: +first.toFixed(2),
      bosses: r.bosses,
      kills: r.kills,
      gold: trial ? 0 : r.payout,
      combo: flow ? r.combos[flow] || 0 : 0,
      peak,
      loot,
      shots,
    };
    results.push(row);
    console.log(JSON.stringify(row));
  } finally {
    keys.clear();
    Math.random = oldRandom;
  }
}
// Adversarial load: keep a late endless wave alive by suppressing outgoing attacks.
if (process.argv.includes("--soak")) {
  const oldRandom = Math.random;
  Math.random = tripRandom(91);
  try {
    const r = new Run(0, 0, "endless", true);
    r.trip = freshTrip("forest", 91);
    r.tick = 36000;
    r.t = 600;
    r.wave = waves.length - 1;
    r.attack = () => {};
    let peak = 0,
      steps = 0;
    const start = performance.now();
    for (let i = 1; i <= 20 * 3600; i++) {
      if (i % 240 === 1) {
        keys.clear();
        keys.add(["KeyD", "KeyS", "KeyA", "KeyW"][Math.floor(i / 240) % 4]);
      }
      if (r.state === "relic") r.claim(0);
      while (r.state === "draft") r.take(0);
      r.inv = 1;
      r.step();
      peak = Math.max(peak, r.enemies.length);
      assert.ok(r.enemies.length <= 286 && r.effects.length <= 521);
      steps++;
      if (i % 18000 === 0) {
        const raw = encodeRun(r, r.state);
        assert.equal(decodeRun(raw).tick, 36000 + i);
        global.gc?.();
        console.log(
          "minute",
          r.t / 60,
          "mobs",
          r.enemies.length,
          "shots",
          r.shots.length,
          "snapshot bytes",
          Buffer.byteLength(raw),
          "heap MiB",
          (process.memoryUsage().heapUsed / 1048576).toFixed(2),
        );
      }
    }
    assert.ok(peak >= 280);
    console.log("Peak enemies", peak, "ms/step", ((performance.now() - start) / steps).toFixed(3));
  } finally {
    keys.clear();
    Math.random = oldRandom;
  }
  return;
}
for (const mode of ["easy", "normal", "hard", "nightmare"])
  for (let hero = 0; hero < 5; hero++)
    for (const [i, seed] of [1, 17, 91].entries()) sample(mode, seed, hero, mode, regionIds[i]);
for (const flow of Object.keys(reactions))
  for (const seed of [1, 17, 91]) sample(flow, seed, 0, "normal", "forest", { flow });
for (let i = 0; i < 5; i++) {
  sample("growth", 1, i, "normal", "forest", { full: true });
  sample("colony", 1, i, "normal", "forest", { net: true });
  sample("endless", 1, i, "endless", "forest");
}
for (let i = 7; i <= 13; i++)
  sample("daily", 1, 0, "normal", "forest", {
    trial: trialSpec("daily", "2026-12-" + String(i).padStart(2, "0")),
  });
for (const id of ["life", "speed", "rush"])
  sample(id, 1, 0, "normal", "forest", { trial: trialSpec(id) });
sample("stress", 1, 0, "endless", "forest", { net: true, stress: true });
for (const group of new Set(results.map((r) => r.group))) {
  const list = results.filter((r) => r.group === group);
  const mean = (k) => +(list.reduce((s, r) => s + r[k], 0) / list.length).toFixed(2);
  const timed = group === "endless" || group === "stress";
  console.log(
    group,
    timed ? "survived" : "won",
    list.filter((r) => r.state === (timed ? "play" : "win")).length + "/" + list.length,
    "mean seconds",
    mean("time"),
    "level",
    mean("level"),
    "gold",
    mean("gold"),
    "reactions",
    mean("combo"),
  );
}
