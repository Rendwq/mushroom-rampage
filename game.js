"use strict";
const W = 3200,
  H = 1800,
  STEP = 1 / 60,
  TAU = Math.PI * 2;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const keys = new Set();
const pools = {};
function add(arr, kind, fields) {
  const pool = (pools[kind] ??= []);
  const ob = pool.pop() || { kind };
  Object.assign(ob, fields);
  arr.push(ob);
  return ob;
}
function clean(arr, done) {
  let n = 0;
  for (const ob of arr)
    if (done(ob)) {
      if (pools[ob.kind].length < 1000) pools[ob.kind].push(ob);
    } else arr[n++] = ob;
  arr.length = n;
}
// 80px cells are rebuilt after movement. Queries never include a defeated enemy.
class Grid {
  cells = Array.from({ length: 40 * 23 }, () => []);
  occupied = [];
  rebuild(list) {
    for (const c of this.occupied) c.length = 0;
    this.occupied.length = 0;
    for (const e of list) {
      if (e.hp <= 0) continue;
      const cell = this.cells[Math.floor(e.y / 80) * 40 + Math.floor(e.x / 80)];
      if (!cell.length) this.occupied.push(cell);
      cell.push(e);
    }
  }
  near(p, r, fn) {
    const reach = r + 58;
    const left = Math.max(0, Math.floor((p.x - reach) / 80)),
      right = Math.min(39, Math.floor((p.x + reach) / 80));
    const top = Math.max(0, Math.floor((p.y - reach) / 80)),
      bottom = Math.min(22, Math.floor((p.y + reach) / 80));
    for (let j = top; j <= bottom; j++)
      for (let i = left; i <= right; i++)
        for (const e of this.cells[j * 40 + i])
          if (e.hp > 0 && distance2(p, e) <= (r + e.r) ** 2) fn(e);
  }
}
class Run {
  t = 0;
  tick = 0;
  enemies = [];
  shots = [];
  loot = [];
  effects = [];
  meteors = [];
  fog = [];
  grid = new Grid();
  level = 1;
  xp = 0;
  kills = 0;
  gold = 0;
  rolls = 3;
  wave = 0;
  spawnClock = 0;
  state = "play";
  uid = 0;
  hp = 0;
  inv = 0;
  dash = 0;
  cool = 0;
  shield = false;
  shieldCD = 0;
  usedLife = false;
  dir = 1;
  walk = false;
  x = W / 2;
  y = H / 2;
  dx = 1;
  dy = 0;
  shake = 0;
  hurt = 0;
  msg = "";
  until = 0;
  cards = [];
  cd = {};
  revision = 0;
  relics = Object.fromEntries(Object.keys(relics).map((id) => [id, 0]));
  totalDamage = 0;
  damageLog = {};
  bosses = 0;
  queenSlain = false;
  eliteKills = 0;
  webUntil = 0;
  hazards = [];
  shrines = 0;
  shrine = null;
  reward = [];
  curse = null;
  pulses = 0;
  heroState = freshHeroState();
  combos = {};
  focus = "";
  usedBud = false;
  defeated = [];
  newFinds = [];
  constructor(
    hero = 0,
    charm = 0,
    mode = "normal",
    network = false,
    region = "forest",
    growth,
    trial = null,
  ) {
    this.trial = trial;
    this.growth = readGrowth(growth);
    this.trip = freshTrip(region, trial?.seed);
    this.trip.sand += bonus(this.growth, "purse");
    this.rolls += bonus(this.growth, "foresight");
    chargeHero(this, 60 * bonus(this.growth, "awaken"));
    this.net = network ? newColony() : null;
    this.mode = mode;
    this.rules = modes[mode];
    this.kingScale = trial ? 1 : this.rules.kingScale ?? 1;
    this.charm = charm;
    this.hero = hero;
    this.l = Object.fromEntries(Object.keys(catalog).map((k) => [k, 0]));
    this.l.spore = this.l[heroes[hero].start] = 1;
    if (charm) this.l[charms[charm][2]] = 1;
    this.hp = this.maxHP;
    if (trial?.id === "rush") {
      Object.assign(this.l, { spore: 4, multi: 2, rapid: 2, power: 2, regen: 2 });
      rushDirector(this);
    } else for (let i = 0; i < 8; i++) this.spawn(0, false, 130 + i * 27, i * 2.4);
    this.grid.rebuild(this.enemies);
  }
  random() {
    if (!this.trial) return Math.random();
    // Only gameplay advances this stream. Camera shake and particles use Math.random.
    const t = this.trial;
    t.rng = (Math.imul(t.rng, 1664525) + 1013904223) >>> 0;
    return t.rng / 4294967296;
  }
  get singleLife() {
    return this.trial?.id === "life";
  }
  get tempo() {
    return this.sandbox?.speed || this.clockRate;
  }
  get clockRate() {
    return trialSpeed(this.trial?.id);
  }
  get elapsed() {
    return this.t / this.clockRate;
  }
  get maxHP() {
    return Math.round(
      (heroes[this.hero].hp +
        bonus(this.growth, "bark") +
        this.l.life * 20 +
        this.l.vital * 10 +
        this.relics.nectar * 25) *
        (this.l.pact ? 0.7 : 1),
    );
  }
  get speed() {
    return (
      225 *
      (this.webUntil > this.tick ? 0.68 : 1) *
      (this.l.moon ? 0.85 : 1) *
      (this.hero === 1 && this.heroState.left ? 1.25 : 1) *
      (1 + bonus(this.growth, "stride") / 100 + this.l.boots * 0.15 + (this.hero === 1 ? 0.1 : 0))
    );
  }
  get power() {
    return (
      (1 +
        bonus(this.growth, "might") / 100 +
        this.l.power * 0.2 +
        this.l.force * 0.1 +
        this.relics.sun * 0.25 +
        Math.max(0, this.relics.starfire - 4) * 0.2) *
      (this.trip.region === "forge" && inField(this) ? 1.35 : 1) *
      (this.l.pact ? 1.45 : 1) *
      (this.l.rage && this.hp < this.maxHP / 2 ? 2 : 1)
    );
  }
  get crit() {
    return Math.min(
      1,
      0.05 +
        0.35 * this.l.fangs +
        this.l.crit * 0.1 +
        (this.hero === 2 ? 0.1 : 0) +
        bonus(this.growth, "keen") / 100,
    );
  }
  get rate() {
    return (
      (1 + bonus(this.growth, "rhythm") / 100 + this.l.rapid * 0.15 + this.l.quick * 0.05) *
      (this.l.clockwork ? 1.45 : 1) *
      (this.net?.active ? 1.15 : 1)
    );
  }
  get size() {
    return (1 + this.l.size * 0.15) * (this.l.moon ? 1.45 : 1);
  }
  get need() {
    return Math.floor(14 + 3 * (this.level - 1) + 0.32 * (this.level - 1) ** 2);
  }
  get leaves() {
    return this.l.leaf * (1 + this.l.wheel) + (this.hero === 1 && this.heroState.counter ? 2 : 0);
  }
  get swarm() {
    return this.hero === 3 && this.heroState.left ? 5 : 0;
  }
  get allyPeriod() {
    return this.swarm ? 0.405 : 0.81;
  }
  get allies() {
    return (
      (this.focus === "spark" ? 2 : 0) +
      3 * this.l.hive +
      this.l.ally +
      4 * this.l.army +
      (this.hero === 3 ? gardenBonus(this) + this.swarm : 0)
    );
  }
  get round() {
    return this.mode === "endless" && this.t >= 600 ? 1 + Math.floor((this.t - 600) / 120) : 0;
  }
  get payout() {
    return Math.floor((this.gold * this.rules.coins * (100 + bonus(this.growth, "yield"))) / 100);
  }
  get critDamage() {
    return 2 + 0.5 * this.relics.fang;
  }
  get sporeBase() {
    return (12 + 9 * this.l.spore) * (this.l.prism ? 0.75 : 1);
  }
  get sporeCount() {
    return 1 + 2 * this.l.prism + this.l.multi + Math.min(4, this.relics.starfire);
  }
  get sporePeriod() {
    return 0.39 * (this.l.hive ? 1.5 : 1);
  }
  get regen() {
    if (this.l.fangs) return 0;
    return (
      (this.net?.active ? 1.5 : 0) +
      (this.mode === "easy" ? 1 : 0) +
      bonus(this.growth, "dew") +
      0.6 * this.l.regen +
      0.8 * this.relics.nectar
    );
  }
  get pickupRadius() {
    return (this.level === 1 ? 540 : 155) + bonus(this.growth, "reach") + 45 * this.l.range;
  }
  get dashCD() {
    return 3 + this.l.clockwork - this.l.haste * 0.5;
  }
  get reduction() {
    return this.l.armor * 0.1;
  }
  get xpRate() {
    return 1 + 0.05 * this.l.range;
  }
  get dropChance() {
    return 0.019 + this.l.luck * 0.015;
  }
  get camera() {
    return {
      x: Math.round(clamp(this.x - 640, 0, W - 1280)),
      y: Math.round(clamp(this.y - 360, 0, H - 720)),
    };
  }
  message(s) {
    this.msg = s;
    this.until = this.t + 2.3;
  }
  heal(n) {
    this.hp = Math.min(this.maxHP, this.hp + n);
  }
  upgrade() {
    if (this.sandbox?.auto) {
      this.xp = Math.min(this.xp, this.need);
      return;
    }
    if (this.xp < this.need) return;
    this.xp -= this.need;
    this.level++;
    this.state = "draft";
    this.cards = draft(this.l, [], this.hero, () => this.random(), this.singleLife);
    sound("up");
  }
  take(i) {
    if (this.state !== "draft" || !this.cards[i]) return;
    const id = this.cards[i];
    const artifact = artifactOffer(this);
    const previousFlow = this.focus;
    this.l[id]++;
    syncFlow(this);
    if (id === "pact") this.hp = Math.min(this.hp, this.maxHP);
    this.revision++;
    if (id === "life" || id === "vital") this.heal(id === "life" ? 20 : 10);
    if (id === "guard") this.shield = true;
    this.message(
      this.focus !== previousFlow
        ? "主流派 · " + reactions[this.focus].name + "　按 N 查看"
        : catalog[id].name + "  Lv." + this.l[id],
    );
    this.state = "play";
    this.inv = Math.max(0.45, this.inv);
    this.cards = [];
    sound("select");
    if (!artifact && offerArtifact(this)) return;
    this.upgrade();
  }
  declineArtifact() {
    if (!artifactOffer(this)) return;
    this.cards = [];
    this.state = "play";
    this.upgrade();
  }
  reroll() {
    if (this.state === "draft" && !artifactOffer(this) && this.rolls) {
      this.rolls--;
      this.cards = draft(this.l, this.cards, this.hero, () => this.random(), this.singleLife);
      sound("select");
    }
  }
  place(e, dist, angle) {
    for (let k = 0; k < 15; k++) {
      const a = angle ?? this.random() * TAU;
      e.x = clamp(this.x + Math.cos(a) * (dist ?? 705), 42, W - 42);
      e.y = clamp(this.y + Math.sin(a) * (dist ?? 435), 42, H - 42);
      if (distance2(this, e) > (dist ? dist * 0.65 : 390) ** 2) break;
    }
  }
  spawn(type, elite = false, dist, angle, affix = "") {
    const [id, name, hp, speed, r, dmg, xp] = types[type],
      boss = Object.hasOwn(bossPatterns, id);
    const depth = Math.max(0, this.round - 1);
    const scale =
      this.rules.hp *
      (id === "king" ? this.kingScale : 1) *
      (1 + 0.35 * depth + 0.05 * depth ** 2) *
      (boss ? 1 : (1 + Math.min(600, this.t) * 0.004) * (elite ? 6 : 1));
    let e = add(this.enemies, "mob", {
      uid: ++this.uid,
      type,
      id,
      name,
      boss,
      elite,
      hp: hp * scale,
      max: hp * scale,
      speed: speed * this.rules.speed * (boss ? 1 : 1 + Math.min(980, this.t) * 0.00072),
      r: elite ? r * 1.5 : r,
      dmg: dmg * (elite ? 1.6 : 1) * this.rules.damage * (1 + 0.15 * depth),
      xp: elite ? xp * 6 : xp,
      cd: 1 + this.random() * 2,
      slow: 0,
      frost: 0,
      flash: 0,
      poison: 0,
      marks: null,
      burnUntil: 0,
      infectionUntil: 0,
      pushX: 0,
      pushY: 0,
      blade: 0,
      charge: 0,
      wind: 0,
      ax: 0,
      ay: 0,
    });
    prepareEnemy(e, affix, () => this.random());
    this.place(e, dist, angle);
    if (boss || elite)
      this.message((boss ? "首领降临 · " : "精英 · " + affixes[e.affix].name + " ") + name);
    return e;
  }
  director() {
    if (this.trial?.id === "rush") return rushDirector(this);
    if (waves[this.wave + 1] && this.t >= waves[this.wave + 1][0]) {
      const [time] = waves[++this.wave];
      if (
        time === 120 ||
        time === 180 ||
        time === 360 ||
        time === 420 ||
        time === 480 ||
        time === 540
      ) {
        this.spawn({ 120: 3, 180: 4, 360: 10, 420: 12, 480: 4, 540: 7 }[time], true, 350);
        if (this.mode === "hard" || this.mode === "nightmare") this.spawn(6, true, 420);
      }
      if (time === 240 || time === 600) this.spawn(time === 240 ? 8 : 9, false, 355);
      if (time === 360 || time === 480) this.message(time === 360 ? "兽潮来袭！" : "最后的防线！");
    }
    let [, rate, list] = waves[this.wave];
    if (this.round) {
      list = waves[10][2];
      rate = Math.min(16, 7 + this.round);
      if (this.tick > 36000 && this.tick % 7200 === 0) {
        // A living boss enrages instead of accumulating copies off-screen.
        const boss = this.enemies.find((e) => e.boss && e.hp > 0);
        if (boss) {
          boss.dmg *= 1.25;
          boss.speed = Math.min(170, boss.speed + 10);
          this.message(boss.name + " · 狂暴！");
        } else this.spawn(this.round % 2 ? 9 : 8, false, 355);
      }
      if (this.tick % 3600 === 1800 && this.enemies.length < 285)
        this.spawn(
          choose([3, 4, 6, 7, 10, 11, 12], () => this.random()),
          true,
          360,
        );
    }
    this.spawnClock += rate * STEP * this.rules.spawn;
    while (this.spawnClock >= 1) {
      this.spawnClock--;
      if (this.enemies.length < 285) this.spawn(choose(list, () => this.random()));
    }
  }
  effect(type, p, color, life, r = 0, text = "", vx = 0, vy = 0) {
    if (this.effects.length > 520) return;
    add(this.effects, "fx", { type, x: p.x, y: p.y, color, life, total: life, r, text, vx, vy });
  }
  burst(p, color, n = 6) {
    for (let i = 0; i < n; i++)
      this.effect(
        "bit",
        p,
        color,
        0.16 + Math.random() * 0.26,
        2 + Math.random() * 5,
        "",
        Math.random() * 240 - 120,
        Math.random() * 240 - 120,
      );
  }
  ring(p, r, color) {
    this.effect("ring", p, color, 0.34, r);
  }
  drop(p, id, n = 1) {
    add(this.loot, "loot", { x: p.x, y: p.y, id, n, born: this.t, dead: false, pull: false });
  }
  die(e) {
    this.kills++;
    if (!this.defeated.includes(e.type)) this.defeated.push(e.type);
    chargeHero(this, e.boss ? 1200 : e.elite ? 300 : 30);
    this.trip.sand += Number(this.kills % 15 === 0) + (e.elite ? 4 : e.boss ? 10 : 0);
    if (this.net) nourish(this);
    endEnemySpells(this, e);
    if (e.boss) this.bosses++;
    if (e.type === 8) this.queenSlain = true;
    if (this.relics.shock && this.kills % 25 === 0) this.pulses++;
    this.burst(e, e.boss ? "#ffd662" : "#acff76", e.boss ? 40 : 5);
    this.gold += Number(this.kills % 15 === 0) + (e.elite ? 4 : 0) + (e.boss ? 30 : 0);
    this.drop(e, "xp", e.xp);
    if (e.elite || e.boss) this.drop(e, "chest");
    else if (this.random() < this.dropChance)
      this.drop(
        e,
        choose(["heart", "heart", "magnet", "guard", "bomb", "chest"], () => this.random()),
      );
    if (this.l.seed && this.kills % 15 === 0) this.heal(this.l.seed * 2);
    if (this.l.plague && e.poison > 0) this.cloud(e, 2);
    else if (this.net && this.l.gas && e.infectionUntil > this.tick && !(this.cd.infection > this.t)) {
      this.cloud(e, 1.5);
      this.cd.infection = this.t + 0.4;
    }
    if (e.boss && this.trial?.id === "rush") {
      rushDefeat(this);
    } else if (e.type === 9 && this.mode === "endless") {
      this.gold += 50;
      this.message("树王已倒下 · 无尽之夜仍在继续");
    } else if (e.type === 9 && this.state === "play") {
      this.state = "win";
      this.gold += 50;
      sound("up");
    }
  }
  hit(e, damage, proc = false, source = "spore") {
    if (e.hp <= 0) return;
    const crit = this.random() < this.crit,
      n = Math.ceil(
        damage *
          this.power *
          (crit ? this.critDamage : 1) *
          (e.affix === "shell" && e.hp > e.max / 2 ? 0.6 : 1),
      );
    const dealt = Math.min(n, e.hp);
    this.totalDamage += dealt;
    this.damageLog[source] = (this.damageLog[source] || 0) + dealt;
    e.hp -= n;
    e.flash = 0.09;
    if (
      this.hero === 2 &&
      crit &&
      source !== "talent" &&
      source !== "ultimate" &&
      ++this.heroState.counter === 4
    ) {
      this.heroState.counter = 0;
      this.heroState.pending++;
    }
    if (crit || e.boss || this.effects.length < 115)
      this.effect(
        "num",
        e,
        crit ? "#ffdc47" : "#fff8de",
        0.52,
        crit ? 23 : 16,
        n + (crit ? "!" : ""),
        Math.random() * 60 - 30,
        -63,
      );
    if (e.hp <= 0) this.die(e);
    if (elementPairs[source]) markElement(this, e, source);
    if (crit && proc && this.l.crystal) this.chain(e, this.l.crystal, 16, 300, "crystal");
  }
  area(p, r, damage, color, source) {
    this.ring(p, r, color);
    this.grid.near(p, r, (e) => this.hit(e, damage, false, source));
  }
  hurtBy(n) {
    if (this.sandbox?.god || this.inv > 0 || this.state !== "play") return;
    if (this.hero === 4) {
      if (this.heroState.left) return;
      this.heroState.pending++;
    }
    if (this.shield) {
      this.shield = false;
      this.shieldCD = this.l.guard === 1 ? 20 : 12;
      this.ring(this, 70, "#8ffaff");
    } else {
      this.hp -= n * (1 - this.reduction);
      this.hurt = 0.24;
      this.shake = 7;
      sound("hurt");
    }
    this.inv = 0.75;
    if (this.hp <= 0) {
      if (!this.singleLife && this.l.revive && !this.usedLife) {
        this.usedLife = true;
        this.hp = this.maxHP;
        this.inv = 4;
        this.message("不死之花 · 满血重生");
      } else if (!this.singleLife && this.growth.rebirth && !this.usedBud) {
        this.usedBud = true;
        this.hp = Math.ceil(this.maxHP * 0.3);
        this.inv = 3;
        this.message("新芽 · 恢复 30% 生命");
        this.ring(this, 130, "#90eea3");
      } else {
        this.hp = 0;
        this.state = "lose";
        sound("lose");
      }
    }
  }
  collect(o) {
    switch (o.id) {
      case "xp":
        this.xp += o.n * this.xpRate;
        sound("xp");
        return;
      case "heart":
        this.heal(30);
        break;
      case "magnet":
        for (const q of this.loot) if (q.id === "xp") q.pull = true;
        break;
      case "bomb": {
        const cam = this.camera;
        this.ring(this, 770, "#fff591");
        this.shake = 7;
        for (const e of this.enemies)
          if (e.hp > 0 && e.x >= cam.x && e.x <= cam.x + 1280 && e.y >= cam.y && e.y <= cam.y + 720)
            this.hit(e, e.boss || e.elite ? (e.max * 0.08) / this.power : e.hp + 1, false, "purge");
        break;
      }
      case "guard":
        this.inv = 8;
        break;
      case "chest":
        this.gold += 10;
        this.xp += this.need * 0.5;
        break;
    }
    this.message(this.trial && o.id === "chest" ? "宝箱 · 经验 +50%" : drops[o.id]);
    sound("select");
  }
  pickup() {
    const radius = this.pickupRadius;
    const sweep = this.tick % 1200 === 0;
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const o = this.loot[i];
      if (o.dead) continue;
      const reach = sweep && o.id === "xp" ? Math.max(560, radius) : radius;
      const d2 = distance2(this, o);
      if (!o.pull && d2 >= reach * reach) continue;
      const d = Math.sqrt(d2);
      if (d < 26) {
        o.dead = true;
        this.collect(o);
        continue;
      }
      if (d < reach) o.pull = true;
      if (o.pull) {
        let a = Math.min(1, (750 * STEP) / d);
        o.x += (this.x - o.x) * a;
        o.y += (this.y - o.y) * a;
      }
    }
    clean(this.loot, (o) => {
      if (o.dead) {
        o.dead = false;
        return true;
      }
      return false;
    });
  }
  move() {
    this.inv -= STEP;
    this.hurt -= STEP;
    this.cool -= STEP;
    this.dash -= STEP;
    this.shake = Math.max(0, this.shake - STEP * 28);
    if (this.l.guard && !this.shield && (this.shieldCD -= STEP) <= 0) this.shield = true;
    this.heal(this.regen * STEP);
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    let x = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
      y = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp"),
      d = Math.hypot(x, y);
    this.walk = d > 0;
    if (d && this.dash <= 0) {
      this.dx = x / d;
      this.dy = y / d;
      if (x) this.dir = x;
    }
    if (this.wantDash && this.cool <= 0) {
      this.cool = this.dashCD;
      if (this.hero === 1) this.heroState.counter = 180;
      if (this.relics.comet)
        this.area(this, 215 * this.size, 90 * this.relics.comet, "#ffe569", "comet");
      this.dash = 0.17;
      this.inv = Math.max(this.inv, 0.31);
      sound("dash");
    }
    this.wantDash = false;
    if (this.dash > 0 || d) {
      let step = STEP * (this.dash > 0 ? 920 : this.speed);
      this.x = clamp(this.x + step * this.dx, 108, W - 108);
      this.y = clamp(this.y + step * this.dy, 98, H - 98);
      if (this.dash > 0) this.burst(this, "#f8ffbc", 3);
    }
  }
  enemyStep(e) {
    if (e.hp <= 0) return;
    const d = Math.sqrt(distance2(this, e)) || 1;
    if (d > 1100 && !e.boss && !e.elite && !e.landing) {
      this.place(e);
      return;
    }
    let dx = (this.x - e.x) / d,
      dy = (this.y - e.y) / d;
    e.flash -= STEP;
    e.blade -= STEP;
    e.poison -= STEP;
    e.slow -= STEP;
    let mult = e.slow > 0 ? 1 - e.frost : 1;
    e.cd -= STEP * mult;
    let v = monsterMotion(this, e, d);
    if (e.affix === "swift") mult *= 1.42;
    if (e.type === 3) {
      if (e.wind > 0) {
        v = 0;
        e.wind -= STEP * mult;
        if (e.wind <= 0) e.charge = 0.52;
      } else if (e.charge > 0) {
        v = 550;
        dx = e.ax;
        dy = e.ay;
        e.charge -= STEP * mult;
      } else if (d < 365 && e.cd <= 0) {
        e.ax = dx;
        e.ay = dy;
        e.wind = 0.65;
        e.cd = 4;
      }
    }
    if (e.type === 5 || e.type === 7) {
      if (d < 285) v = d < 190 ? -60 : 0;
      if (e.cd <= 0 && d < 610) {
        const count = e.type === 7 ? 3 : 1;
        for (let i = 0; i < count; i++) {
          const a = Math.atan2(dy, dx) + (i - (count - 1) * 0.5) * 0.24;
          this.shoot(e, a, 190 + e.type * 6, e.dmg, "enemy", 7);
        }
        e.cd = 4.2;
      }
    }
    if (d < e.r + 14 && !e.landing) this.hurtBy(e.dmg);
    if (this.tick % 3 === e.uid % 3)
      this.grid.near(e, e.r, (b) => {
        if (b === e || e.boss) return;
        const s = Math.sqrt(distance2(e, b)) || 1;
        if (s < (e.r + b.r) * 0.86) {
          e.pushX += ((e.x - b.x) / s) * 29;
          e.pushY += ((e.y - b.y) / s) * 29;
        }
      });
    e.x = clamp(e.x + (dx * v * mult + e.pushX) * STEP, 38, W - 38);
    e.y = clamp(e.y + (dy * v * mult + e.pushY) * STEP, 38, H - 38);
    e.pushX *= 0.82;
    e.pushY *= 0.82;
  }
  nearest(p, limit = 680, ignore) {
    let best,
      dist = limit ** 2;
    for (const e of this.enemies)
      if (e.hp > 0 && (!ignore || !ignore.has(e.uid))) {
        const d = distance2(p, e);
        if (d < dist) {
          best = e;
          dist = d;
        }
      }
    return best;
  }
  shoot(p, a, speed, dmg, type, r, skip = 0, ember = false) {
    let b = add(this.shots, "shot", {
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      type,
      r,
      dmg,
      life: type === "enemy" ? 4 : 1.45,
      ember,
      left: type === "normal" ? this.l.pierce : 0,
    });
    (b.ids ??= new Set()).clear();
    if (skip) b.ids.add(skip);
  }
  bullet(b) {
    if (b.life <= 0) return;
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    b.life -= STEP;
    if (b.type === "enemy") {
      if (distance2(this, b) < (14 + b.r) ** 2) {
        this.hurtBy(b.dmg);
        b.life = 0;
      }
      return;
    }
    this.grid.near(b, b.r, (e) => {
      if (b.life <= 0 || b.ids.has(e.uid)) return;
      b.ids.add(e.uid);
      const l = this.l,
        normal = b.type === "normal";
      this.hit(
        e,
        b.dmg,
        normal,
        normal ? "spore" : b.type === "ally" ? "ally" : b.type === "swarm" ? "ultimate" : "split",
      );
      if (b.type === "swarm") markElement(this, e, "ally");
      if (b.ember) {
        b.ember = false;
        this.area(b, 92 * this.size, b.dmg * 1.5, heroes[0].color, "talent");
      }
      if (normal) {
        if (l.cold) this.slow(e, 0.12 * l.cold, 1);
        if (l.bomb) this.area(b, 56 * this.size, b.dmg * 0.25 * l.bomb, "#ff9c4a", "bomb");
        if (l.split)
          for (let i = -1; i <= 1; i++)
            this.shoot(b, Math.atan2(b.vy, b.vx) + i * 1.12, 470, b.dmg * 0.55, "mini", 5, e.uid);
        if (!e.boss) {
          e.pushX += b.vx * 0.25;
          e.pushY += b.vy * 0.25;
        }
        sound("hit");
      }
      if (b.left-- <= 0) b.life = 0;
    });
  }
  slow(e, pct, duration) {
    if (e.frost > pct && e.slow > 0) return;
    e.slow = duration;
    e.frost = e.boss ? Math.min(0.45, pct) : pct;
  }
  chain(p, count, dmg, range, source = "bolt") {
    const seen = new Set([p.uid]);
    for (let i = 0; i < count; i++) {
      const e = this.nearest(p, range, seen);
      if (!e) return;
      this.effect("arc", p, "#8ffbff", 0.19, 0, "", e.x, e.y);
      this.hit(e, dmg, false, source);
      seen.add(e.uid);
      p = e;
    }
  }
  orbit(i, ally = false) {
    const outer = ally && (i < this.swarm || i >= this.swarm + 10);
    const count = ally ? this.allies - this.swarm : this.leaves;
    const slots = outer ? this.swarm + Math.max(0, count - 10) : ally ? Math.min(count, 10) : count;
    const index = outer ? (i < this.swarm ? i : i - 10) : ally ? i - this.swarm : i;
    const a = (TAU * index) / slots + this.t * (outer ? -1 : ally ? 1.3 : 4.6);
    const r = ally ? (outer ? 85 : 55) : 86 * (1 + 0.5 * this.l.wheel) * this.size;
    return { x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r };
  }
  cloud(p, time) {
    if (this.fog.length < 70) add(this.fog, "fog", { x: p.x, y: p.y, life: time, r: 74 * this.size });
  }
  ready(id, period) {
    if (!(this.l[id] || (id === "ally" && this.allies)) || this.cd[id] > this.t) return false;
    this.cd[id] = this.t + period / this.rate;
    return true;
  }
  attack() {
    const l = this.l,
      target = this.nearest(this);
    if (this.pulses && target) {
      this.pulses--;
      this.chain(this, 8, this.relics.shock * 45, 760, "shock");
    }
    if (target && this.ready("spore", this.sporePeriod)) {
      const ember = this.hero === 0 && ++this.heroState.counter === 5;
      if (ember) this.heroState.counter = 0;
      for (let i = 0; i < this.sporeCount; i++)
        this.shoot(
          this,
          Math.atan2(target.y - this.y, target.x - this.x) + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.22,
          670,
          this.sporeBase,
          "normal",
          8 * this.size,
          0,
          ember && i === 0,
        );
    }
    if (target && this.ready("ally", this.allyPeriod)) {
      for (let i = 0; i < this.allies; i++) {
        const p = this.orbit(i, true),
          e = this.nearest(p) || target;
        this.shoot(
          p,
          Math.atan2(e.y - p.y, e.x - p.x),
          580,
          18,
          i < this.swarm ? "swarm" : "ally",
          6,
        );
      }
    }
    for (const [id, period] of [
      ["fire", 1.7],
      ["bolt", 2],
      ["thorn", 1.6],
    ]) {
      if (!target || !this.ready(id, period)) continue;
      const casts = 1 + Number(this.random() < l.echo * 0.3);
      for (let cast = 0; cast < casts; cast++) {
        if (id === "bolt")
          this.chain(this, 2 + l.bolt + l.storm * 10, 19 + l.bolt * 6, l.storm ? 1080 : 680);
        if (id === "fire" || id === "thorn") {
          const fire = id === "fire",
            count = fire ? 1 + 2 * l.meteor : l.thorn;
          const skip = new Set();
          for (let i = 0; i < count; i++) {
            const e = this.nearest(this, 660, skip) || this.nearest(this);
            if (!e) break;
            skip.add(e.uid);
            if (fire) {
              add(this.meteors, "meteor", {
                x: e.x,
                y: e.y,
                at: this.t + 0.2 + 0.22 * i,
                damage: 20 + 15 * l.fire,
                r: (94 + l.meteor * 55) * this.size,
              });
            } else {
              this.effect("thorn", e, "#d7ff57", 0.3, 20);
              this.area(e, 55 * this.size, 34 + 5 * l.thorn, "#cbff59", "thorn");
            }
          }
        }
      }
    }
    for (const m of this.meteors)
      if (m.at <= this.t) {
        this.area(m, m.r, m.damage, "#ff9537", "fire");
        this.burst(m, "#ffab38", 10);
      }
    clean(this.meteors, (m) => m.at <= this.t);
    if (this.ready("ice", 1.65)) {
      const radius = (128 + 20 * l.ice) * this.size;
      this.grid.near(this, radius, (e) => {
        this.slow(e, l.freeze ? 1 : 0.55, 1.15);
        this.hit(e, 9 + l.ice * 6, false, "ice");
      });
      this.ring(this, radius, "#6deaff");
    }
    for (let i = 0; i < this.leaves; i++)
      this.grid.near(this.orbit(i), 20 * this.size, (e) => {
        if (e.blade <= 0) {
          this.hit(e, 24 + 6 * l.leaf, false, "leaf");
          e.blade = 0.22;
        }
      });
    if (this.ready("gas", 0.55)) this.cloud(this, 4);
    for (const p of this.fog) {
      p.life -= STEP;
      if (this.tick % 24 === 0)
        this.grid.near(p, p.r, (e) => {
          if (e.poison < 0.81) {
            e.poison = 1;
            this.hit(e, 6 + 6 * l.gas, false, "gas");
          }
        });
    }
    clean(this.fog, (p) => p.life <= 0);
  }
  events() {
    if ((this.mode === "nightmare" || this.round >= 2) && this.tick % 420 === 120 && this.t >= 30)
      this.curse = { x: this.x, y: this.y, at: this.tick + 90, r: 106 };
    if (this.curse && this.tick >= this.curse.at) {
      if (distance2(this, this.curse) <= this.curse.r ** 2) this.hurtBy(26 * (1 + this.round * 0.12));
      this.ring(this.curse, this.curse.r, "#ff3452");
      this.curse = null;
      if (this.state !== "play") return;
    }
    if (
      !this.sandbox?.auto &&
      this.trial?.id !== "rush" &&
      this.tick % 6000 === 2700 &&
      (this.t < 600 || this.round)
    ) {
      const theta = (this.kills * 1.32 + this.t) * 2.4;
      let dx = Math.cos(theta) * 230,
        dy = Math.sin(theta) * 180;
      if (this.x + dx < 145 || this.x + dx > W - 145) dx *= -1;
      if (this.y + dy < 145 || this.y + dy > H - 145) dy *= -1;
      this.shrine = { x: this.x + dx, y: this.y + dy, r: 82, progress: 0, end: this.tick + 1200 };
      this.message("星辉祭坛出现了！进入金圈收集星光");
    }
    const s = this.shrine;
    if (s) {
      if (distance2(this, s) <= s.r ** 2) s.progress++;
      if (s.progress >= 180) {
        this.shrine = null;
        this.shrines++;
        this.state = "relic";
        const pool = Object.keys(relics);
        this.reward = Array.from(
          { length: 3 },
          () => pool.splice(Math.floor(this.random() * pool.length), 1)[0],
        );
        sound("up");
      } else if (this.tick >= s.end) {
        this.shrine = null;
        this.message("星光消散了");
      }
    }
    // Gather abandoned experience and retire expired consumables in long sessions.
    if (this.round && this.tick % 1800 === 0)
      for (const o of this.loot) {
        if (o.id === "xp") o.pull = true;
        else if (this.t - o.born > 120) o.dead = true;
      }
  }
  grantRelic(id) {
    this.relics[id]++;
    if (id === "nectar") this.heal(40);
    if (id === "sun") this.rolls++;
  }
  claim(i) {
    if (this.state !== "relic" || !this.reward[i]) return;
    const id = this.reward[i];
    this.grantRelic(id);
    this.revision++;
    this.inv = Math.max(this.inv, 1);
    this.reward = [];
    this.state = "play";
    this.message("星辉遗物 · " + relics[id].name);
    sound("select");
    this.upgrade();
  }
  step() {
    if (this.state !== "play") return;
    this.t = ++this.tick * STEP;
    this.director();
    this.move();
    tripStep(this);
    if (this.state !== "play") return;
    resolveHazards(this);
    if (this.state !== "play") return;
    for (const e of this.enemies) this.enemyStep(e);
    if (this.state !== "play") return;
    this.grid.rebuild(this.enemies);
    if (this.net) colonyStep(this);
    heroStep(this);
    this.attack();
    for (const b of this.shots) this.bullet(b);
    clean(this.shots, (b) => b.life <= 0);
    if (this.state === "play") this.pickup();
    const before = this.enemies.length;
    clean(this.enemies, (e) => e.hp <= 0);
    // Discard stale grid references before pooled enemies can be reused on the next tick.
    if (this.trial && before !== this.enemies.length) this.grid.rebuild(this.enemies);
    for (const fx of this.effects) {
      fx.life -= STEP;
      if (fx.type !== "arc" && fx.type !== "impact") {
        fx.x += fx.vx * STEP;
        fx.y += fx.vy * STEP;
      }
    }
    clean(this.effects, (fx) => fx.life <= 0);
    if (this.heroState.left) this.heroState.left--;
    if (this.hero === 1 && this.heroState.counter) this.heroState.counter--;
    if (this.state === "play") this.events();
    if (this.state === "play") this.upgrade();
  }
}
