import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const m = await import(process.env.MODEL ?? new URL("./mods/drowned-bells/model.js", import.meta.url).href);
const agent = (address, status, more = {}) => ({ address, status, pane: "p" + address, app: "claude", ...more });
const live = (address, status, more = {}) => ({ address, status, state: "live", ...more });
const space = (id, active) => ({ id, name: "space " + id, active, tabs: [] });
const two = [space("a", true), space("b", false)];
const one = { scale: 1, x: 0, y: 0 };
const crewOf = (status, n) => Array.from({ length: n }, (_, i) => ({ address: "t" + i, status, away: false, since: null }));
const placeOf = status => Object.keys(m.places).find(k => m.places[k].states.includes(status));

test("each state has exactly one place, and the place tells what the person must do", () => {
  for (const status of Object.keys(m.labels)) assert.equal(Object.values(m.places).filter(p => p.states.includes(status)).length, 1, status);
  assert.equal(placeOf("working"), "pier");
  assert.equal(placeOf("blocked"), "tower"); assert.equal(placeOf("error"), "tower");
  assert.equal(placeOf("done"), "boat"); assert.equal(placeOf("idle"), "ship");
});
test("a terminal error wins over the agent's own status, so failures are never hidden", () => {
  assert.equal(m.collect([agent("t1", "idle")], [live("t1", "error")])[0].status, "error");
});
test("dead terminals and unknown statuses leave the harbor", () => {
  assert.deepEqual(m.collect([agent("t1", "idle"), agent("t2", "odd")], [{ address: "t1", state: "exited" }]), []);
});
test("helpers show, at any depth, only when an agent started them", () => {
  const crew = m.collect([agent("t1", "working")], [live("t1", "working"), live("t2", "idle", { parent: "t1" }),
    live("t3", "blocked", { parent: "t2" }), live("t4", "idle"), live("t5", "idle", { parent: "t9" })]);
  assert.deepEqual(crew.map(c => [c.address, c.pane]), [["t1", "pt1"], ["t2", null], ["t3", null]]);
});
test("a parent cycle ends", () => {
  assert.deepEqual(m.collect([], [live("a", "idle", { parent: "b" }), live("b", "idle", { parent: "a" })]), []);
});
test("the space is named only for agents of other spaces", () => {
  const label = (id, spaces) => m.collect([agent("t1", "idle", { space: id, pane_name: "A" })], [], spaces)[0].label;
  assert.equal(label("a", two), "A");
  assert.equal(label("b", two), "A \u00b7 space b");
  assert.equal(label("gone", two), "A");
  assert.equal(label("b", [space("a", false), space("b", false)]), "A");
});
test("other spaces fade, but never an agent that needs the person", () => {
  const faded = (status, id) => m.collect([agent("t1", status, { space: id })], [], two)[0].faded;
  for (const s of ["idle", "working", "done"]) { assert.equal(faded(s, "a"), false); assert.equal(faded(s, "b"), true, s); }
  assert.equal(faded("blocked", "b"), false);
  assert.equal(m.collect([agent("t1", "idle", { space: "b" })], [live("t1", "error")], two)[0].faded, false);
});
test("a helper belongs to the space of the agent that started it", () => {
  const crew = m.collect([agent("t1", "working", { space: "b" })], [live("t1", "working"), live("t2", "idle", { parent: "t1", name: "h" })], two);
  assert.equal(crew[1].label, "h \u00b7 space b");
});
test("a given name beats the live title, and empty titles fall back to the program", () => {
  const name = (more, tab) => m.collect([agent("t1", "idle", { tab: "b1", program: { name: "Claude Code", key: "claude" }, ...more })], [],
    [{ id: "s1", name: "work", active: true, tabs: [{ id: "b1", ...tab }] }])[0].name;
  assert.equal(name({ title: "* Fixing tests" }, { named: true, name: "FIX-1024" }), "FIX-1024");
  assert.equal(name({ title: "* Fixing tests" }, { named: false, name: "2" }), "Fixing tests");
  for (const title of ["", undefined, "~/x", "me@host", "claude"]) assert.equal(name({ title }, { named: false, name: "2" }), "Claude Code");
});

const who = (address, status, since = null, away = false) => ({ address, status, since, away });
test("the captain calls for the agent that has waited longest", () => {
  const c = m.captain([who("t1", "working", 1), who("t2", "blocked", 50), who("t3", "blocked", 20), who("t4", "blocked")]);
  assert.equal(c.mood, "blocked"); assert.equal(c.target.address, "t3");
});
test("blocked is louder than error, and error louder than everything else", () => {
  assert.equal(m.captain([who("t1", "error", 1), who("t2", "blocked", 9)]).target.address, "t2");
  const c = m.captain([who("t1", "working", 1), who("t2", "error", 9), who("t3", "done", 2)]);
  assert.equal(c.mood, "error"); assert.equal(c.target.address, "t2");
});
test("with nobody waiting, the captain points at the newest result", () => {
  const c = m.captain([who("t1", "done", 5), who("t2", "done", 9), who("t3", "done"), who("t4", "working", 99)]);
  assert.equal(c.mood, "working"); assert.equal(c.target.address, "t2");
});
test("the captain rests without crew or work, and has nowhere to go", () => {
  for (const crew of [[], [who("t1", "idle", 3)]]) assert.deepEqual(m.captain(crew), { mood: "resting", target: null });
});

test("a full place keeps the ones that matter: urgent, then this space, then longest waiting", () => {
  const crew = [who("e", "error", 1), ...Array.from({ length: 5 }, (_, i) => who("b" + i, "blocked", 100 - i)), who("far", "blocked", 1, true)];
  const { placed, extra } = m.arrange(crew, one);
  assert.equal(extra.tower, 1);
  assert.ok(!placed.some(p => p.agent.address === "e"));
  const front = placed.filter(p => p.foot === Math.max(...placed.map(q => q.foot))).sort((a, b) => a.x - b.x);
  assert.deepEqual(front.map(p => p.agent.address), ["b4", "b3", "b2"]);
});
test("the whole scene stays visible and centred in wide and tall blocks", () => {
  for (const [w, h] of [[2000, 400], [300, 900], [1244, 605], [832, 288]]) {
    const b = m.place(m.fit(w, h), { x: m.scene.left, y: 0, w: m.scene.width, h: m.scene.height });
    assert.ok(b.x >= -1e-6 && b.y >= -1e-6 && Math.abs(2 * b.x + b.w - w) < 1e-6 && Math.abs(2 * b.y + b.h - h) < 1e-6);
  }
});
test("the picture fills the block in the usual sizes, so no dark bands show", () => {
  for (const [w, h] of [[1244, 247], [1244, 400], [1244, 605], [1500, 250]]) {
    const b = m.place(m.fit(w, h), m.picture);
    assert.ok(b.x <= 0 && b.y <= 0 && b.x + b.w >= w && b.y + b.h >= h, `${w} x ${h}`);
  }
});
test("one agent's feet land on the floor whatever the scale", () => {
  const frame = { scale: 2, x: 10, y: 20 };
  for (const status of Object.keys(m.labels)) {
    const p = m.places[placeOf(status)], [q] = m.arrange(crewOf(status, 1), frame).placed;
    if (p.seats) continue;
    const k = 2 * (p.size ?? 1), floor = p.sit ? m.arrange(crewOf(status, 1), one).placed[0].foot : p.foot;
    assert.ok(Math.abs(q.x + m.sprite.anchor[0] * k - (10 + p.solo * 2)) < 1e-6);
    assert.ok(Math.abs(q.y + m.sprite.anchor[1] * k - (20 + floor * 2)) < 1e-6);
  }
});
test("every group size stays inside the scene, in distinct spots, and overflow is counted", () => {
  for (const status of Object.keys(m.labels)) for (let n = 1; n <= 14; n++) {
    const { placed, extra } = m.arrange(crewOf(status, n), one);
    assert.equal(placed.length + extra[placeOf(status)], n);
    assert.equal(placed.length, Math.min(n, m.capacity(m.places[placeOf(status)])));
    assert.equal(new Set(placed.map(p => p.x + "," + p.y)).size, placed.length);
    for (const p of placed) assert.ok(p.x >= m.scene.left && p.y >= 0 && p.x + p.w <= 512 && p.y + p.h <= 288, `${status} ${n}: ${p.x + p.w}`);
  }
});
test("nobody stands on the captain's platform", () => {
  const boss = m.stand(one, m.captainSpot.x, m.captainSpot.foot);
  for (const status of Object.keys(m.labels)) for (let n = 1; n <= 6; n++)
    for (const p of m.arrange(crewOf(status, n), one).placed) assert.ok(p.x > boss.x + boss.w || p.x + p.w < boss.x || p.y + p.h < boss.y, `${status} ${n}`);
});
test("front row is drawn last so it overlaps the back row", () => {
  const feet = m.arrange(crewOf("done", 6), one).placed.map(p => p.foot);
  assert.deepEqual(feet, [...feet].sort((a, b) => a - b)); assert.notEqual(feet[0], feet[5]);
});
const tagged = Object.keys(m.labels).filter(s => s !== "idle");
const tagsAt = (w, h, crew) => { const f = m.fit(w, h); const { placed, extra } = m.arrange(crew, f); return m.tags(placed, f, w, h, extra); };
const onTower = status => placeOf(status) === "tower";
test("every agent in a group of up to three is named inside the block", () => {
  for (const h of [260, 410, 440, 900]) for (const status of tagged) for (const n of [1, 2, 3]) {
    if (onTower(status) && n > 2) continue; // two names and a number
    const list = tagsAt(1244, h, crewOf(status, n));
    assert.deepEqual(list.flatMap(g => g.agents.map(a => a.address)).sort(), crewOf(status, n).map(a => a.address));
    for (const g of list) assert.ok(g.x >= 0 && g.width > 0 && g.x + g.width <= 1244 && g.y + g.agents.length * 17 <= h, `${status} ${n} at ${h}`);
  }
});
test("a crowd of four to six is still fully named, inside the block", () => {
  for (const h of [209, 260, 410]) for (const status of tagged) for (const n of [4, 5, 6]) {
    if (onTower(status)) continue;
    if (h === 410 && !m.places[placeOf(status)].seats) continue; // no sea beside the scene
    const list = tagsAt(1244, h, crewOf(status, n));
    assert.deepEqual(list.flatMap(g => g.agents.map(a => a.address)).sort(), crewOf(status, n).map(a => a.address), `${status} ${n} at ${h}`);
    for (const g of list) assert.ok(g.x >= 0 && g.x + g.width <= 1244 && g.y >= 0 && g.y + g.agents.length * 17 <= h, `${status} ${n} at ${h}`);
  }
});
test("names of the tower and the boat never cover each other", () => {
  for (const h of [209, 247, 260]) for (let n = 1; n <= 8; n++) for (let k = 2; k <= 6; k++) {
    const boxes = tagsAt(1244, h, [...crewOf("blocked", n), ...crewOf("done", k).map(a => ({ ...a, address: "i" + a.address }))]);
    const [tower, boat] = [boxes.filter(b => b.agents[0].status === "blocked"), boxes.filter(b => b.agents[0].status === "done")];
    assert.equal(boat.flatMap(b => b.agents).length, k);
    for (const a of tower) for (const b of boat) assert.ok(a.x + a.width <= b.x || a.y + a.agents.length * 17 <= b.y, `${n} and ${k} at ${h}`);
  }
});
test("the tower names the two most urgent agents and counts everyone else", () => {
  const crew = [who("e", "error", 1), who("new", "blocked", 90), who("old", "blocked", 10), who("mid", "blocked", 50)];
  for (const h of [209, 247, 410, 900]) {
    const [tag, ...others] = tagsAt(1244, h, crew); assert.deepEqual(others, []);
    assert.deepEqual([tag.agents.map(a => a.address), tag.more], [["old", "mid"], 2], `at ${h}`);
    assert.ok(tag.y + 2 * 17 <= h);
  }
  const six = [30, 10, 60, 20, 50, 40].map(since => who("s" + since, "blocked", since)); // two rows: the leftmost is not the most urgent
  assert.deepEqual(tagsAt(1244, 247, six)[0].agents.map(a => a.address), ["s10", "s20"]);
  for (const n of [3, 6, 7, 11]) { const [tag] = tagsAt(1244, 247, crewOf("blocked", n)); assert.equal(tag.agents.length + tag.more, n, "nobody is lost"); }
  for (const n of [1, 2]) for (const tag of tagsAt(1244, 247, crewOf("blocked", n))) assert.ok(!tag.more);
  assert.equal(tagsAt(1244, 247, crewOf("done", 3)).flatMap(g => g.agents).length, 3);
});
test("names give way when the harbor is tiny or there is no sea beside a crowd", () => {
  assert.deepEqual(tagsAt(1244, 150, crewOf("done", 1)), []);
  assert.deepEqual(tagsAt(700, 390, crewOf("done", 4)), []);
});

const seats = (...panes) => panes.map(p => ({ address: "t" + p, pane: p, status: "idle" }));
test("six agents get six different members, and twins start at the seventh", () => {
  const six = m.cast(seats("1", "2", "3", "4", "5", "6")).crew;
  assert.equal(new Set(six.map(a => a.who)).size, 6);
  const all = m.cast(seats(..."abcdefghijkl")).crew;
  for (const k of Object.keys(m.members)) assert.equal(all.filter(a => a.who === k).length, 2, k);
  assert.equal(new Set(all.map(a => a.whoName)).size, 12);
});
test("a pane keeps its member when others come, go, or the app restarts", () => {
  const first = m.cast(seats("1", "2", "3"));
  const kept = Object.fromEntries(first.crew.map(a => [a.pane, a.who]));
  const restart = JSON.parse(JSON.stringify(first.saved));
  assert.equal(m.cast(seats("3"), restart).crew[0].who, kept["3"]);
  const away = m.cast(seats("9", "3"), restart);
  assert.equal(away.crew[1].who, kept["3"]);
  assert.equal(m.cast(seats("1", "9", "3"), away.saved).crew[0].who, kept["1"]);
});
test("a newcomer gets the least used member, not one already on deck", () => {
  const saved = { 1: "tobb", 2: "isolde", 3: "brine", 4: "nix" };
  assert.equal(m.cast(seats("1", "2", "3", "4", "5"), saved).crew[4].who, "ladle");
});
test("broken or old saved data never breaks the harbor", () => {
  for (const bad of ["wick", "", null, 7, "toString"]) assert.ok(Object.hasOwn(m.members, m.cast(seats("1"), { 1: bad }).crew[0].who), String(bad));
  assert.deepEqual(m.cast([], {}), { crew: [], saved: {} });
});
test("helpers get a member but are not remembered, and the memory stays small", () => {
  const helper = m.cast([{ address: "t9", pane: null, status: "idle" }]);
  assert.ok(helper.crew[0].who); assert.deepEqual(helper.saved, {});
  const old = Object.fromEntries(Array.from({ length: 300 }, (_, i) => ["old" + i, "nix"]));
  const { saved } = m.cast(seats("new"), old);
  assert.ok(Object.keys(saved).length <= 200 && saved.new);
});
test("every member's feet land on the floor, in every place and size, inside the scene", () => {
  for (const who of Object.keys(m.members)) for (const status of Object.keys(m.labels)) for (let n = 1; n <= 6; n++)
    for (const p of m.arrange(crewOf(status, n).map(a => ({ ...a, who })), one).placed) {
      assert.ok(Math.abs(p.y + m.members[who].anchor[1] * p.h / 64 - p.foot) < 1e-6);
      assert.ok(p.x >= m.scene.left && p.x + p.w <= 512 && p.y >= 0 && p.y + p.h <= 288, `${who} ${status} ${n}: ${p.x + p.w}`);
    }
});
test("Nix is smaller than the grown-ups", () => {
  const tall = who => m.arrange([{ address: "t1", status: "working", who }], one).placed[0].h;
  assert.ok(tall("nix") < tall("tobb"));
});

const everyone = Object.keys(m.members);
const workers = (...names) => names.map((who, i) => ({ address: "w" + i, status: "working", away: false, since: i, who }));
const right = b => b.x + b.w;
const spot = p => [p.x, p.y, p.w];
test("a working pirate stands in the same spot, alone or with others", () => {
  const all = m.arrange(workers(...everyone), one).placed;
  for (const who of everyone) {
    const alone = m.arrange(workers(who), one).placed[0];
    assert.deepEqual(spot(alone), spot(all.find(p => p.agent.who === who)), who);
  }
});
test("a newcomer never changes the crew that is already there", () => {
  const before = m.cast(seats("1", "2", "3", "4", "5")), after = m.cast(seats("1", "2", "3", "4", "5", "6"), before.saved);
  assert.deepEqual(after.crew.slice(0, 5).map(a => a.who), before.crew.map(a => a.who)); assert.equal(after.crew[5].who, "hodd");
});
test("Hodd works at the right end of the long pier, with the box on the planks, and the twin as well", () => {
  for (const p of m.arrange(workers("hodd", "hodd"), one).placed) {
    const b = m.pose(p, m.look("hodd", "pier").box);
    assert.ok(b.x >= 260 && right(b) <= 372, `${b.x} ${right(b)}`);
  }
});
test("all six work side by side on the long pier, with nobody behind another", () => {
  const all = m.arrange(workers(...everyone), one).placed.sort((a, b) => a.centre - b.centre);
  assert.equal(new Set(all.map(p => p.foot)).size, 1);
  for (const p of all) assert.ok(p.centre - 24 >= 18 && p.centre + 24 <= 372, p.agent.who);
  assert.equal(all.at(-1).agent.who, "hodd");
  for (let i = 1; i < 6; i++) assert.ok(all[i].centre - all[i - 1].centre >= 64 * 0.8);
});
// Five pirates, one of them this one, and room for a twin.
const withFive = who => [who, ...everyone.filter(other => other !== who).slice(0, 4)];
test("a twin stands behind and never takes or moves anyone's spot", () => {
  for (const twin of everyone) {
    const five = withFive(twin), before = m.arrange(workers(...five), one).placed, after = m.arrange(workers(...five, twin), one).placed;
    for (const p of before) assert.deepEqual(spot(after.find(q => q.agent.address === p.agent.address)), spot(p));
    const extra = after.find(p => p.agent.address === "w5");
    assert.ok(extra.foot < before[0].foot); assert.equal(after[0], extra);
  }
  assert.equal(new Set(m.arrange(workers(...Array(6).fill("nix")), one).placed.map(p => p.x)).size, 6);
});
test("twelve agents are twelve pirates on the pier and on the ship, and only then come numbers", () => {
  for (const status of ["working", "idle"]) {
    const crew = n => m.cast(Array.from({ length: n }, (_, i) => ({ address: "t" + i, pane: "p" + i, status, since: i, away: false }))).crew;
    const spots = list => new Map(list.map(p => [p.agent.address, spot(p)])), six = spots(m.arrange(crew(6), one).placed);
    for (const n of [7, 10, 12]) {
      const { placed, extra } = m.arrange(crew(n), one), all = spots(placed);
      assert.equal(placed.length, n); assert.equal(extra[placeOf(status)], 0); assert.equal(new Set([...all.values()].map(String)).size, n);
      for (const [id, at] of six) assert.deepEqual(all.get(id), at, "the first six stay where they are");
    }
    assert.equal(m.arrange(crew(13), one).extra[placeOf(status)], 1);
    for (const who of everyone) assert.equal(new Set(m.arrange(crew(12).map(a => ({ ...a, who })), one).placed.map(p => String(spot(p)))).size, 12, who);
  }
  for (const n of [4, 8]) assert.equal(m.arrange(crewOf("blocked", n), one).placed.length, Math.min(n, 6));
});
test("names on the pier sit under their own pirate and never cover each other", () => {
  for (const h of [209, 260, 410, 900]) for (const names of [["nix"], ["tobb", "isolde"], everyone, [...withFive("brine"), "brine"], [...withFive("hodd"), "hodd"], Array(6).fill("ladle"), [...everyone, ...everyone.slice(0, 4)], [...everyone, ...everyone]]) {
    const f = m.fit(1244, h), placed = m.arrange(workers(...names), f).placed, list = m.tags(placed, f, 1244, h);
    for (const g of list) assert.ok(Math.abs(g.x + g.width / 2 - placed.find(p => p.agent === g.agents[0]).centre) < 1e-6);
    for (const a of list) for (const b of list) if (a !== b)
      assert.ok(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + 17 <= b.y || b.y + 17 <= a.y, `${names} at ${h}`);
  }
});

test("four in one place stand side by side, so nobody is hidden behind another", () => {
  for (const status of ["blocked", "error", "done"]) {
    const { placed } = m.arrange(crewOf(status, 4), one);
    if (status !== "done") assert.equal(new Set(placed.map(p => p.foot)).size, 1, status); // the boat's edge is curved
    const x = placed.map(p => p.x).sort((a, b) => a - b);
    for (let i = 1; i < 4; i++) assert.ok(x[i] - x[i - 1] >= placed[0].w * 0.8, status);
  }
});
test("the sidebar groups everyone by ship, what needs the person first, and loses nobody", () => {
  const on = (home, address, status, since = null) => ({ ...who(address, status, since), home }), three = [space("a", false), space("b", true), space("c", false)];
  const crew = [on("a", "t1", "idle"), on("a", "t2", "done"), on("a", "t3", "working"), on("c", "t4", "error"), on("c", "t5", "blocked"), on("c", "t6", "blocked", 5), on(null, "t7", "idle")];
  const list = m.decks(crew, three);
  assert.deepEqual(list.map(s => [s.id, s.members.map(a => a.address)]), [["c", ["t6", "t5", "t4"]], ["a", ["t3", "t2", "t1"]], ["b", []], [null, ["t7"]]]);
  assert.deepEqual(list.map(s => s.active), [false, false, true, false]); assert.equal(list[0].name, "space c");
  assert.deepEqual(m.decks(crew.filter(a => a.home === "a"), three).map(s => s.id), ["a", "b", "c"], "nobody calls: the order of the workspaces");
  assert.equal(m.decks([on("c", "t1", "error")], three)[0].id, "c"); assert.deepEqual(m.decks([], []), []);
});
test("the captain's line says who needs the person, else what is going on and what is new", () => {
  const line = (...s) => m.report(s.map((x, i) => who("t" + i, x)));
  assert.equal(line("blocked", "working"), "1 needs you");
  assert.equal(line("blocked", "error", "idle"), "2 need you");
  assert.equal(line("working", "working", "idle"), "2 working"); assert.equal(line("working", "done", "done"), "1 working \u00b7 2 new results");
  assert.equal(line("blocked", "done"), "1 needs you");
  assert.equal(line("idle", "done"), "1 new result"); assert.equal(line("idle", "idle"), "All resting");
  assert.equal(line(), "Waiting for a crew");
});
test("waiting time is short to read, also at the edges", () => {
  const min = 60000;
  assert.deepEqual([-5, 0, min - 1, min, 59 * min, 60 * min, 23 * 60 * min, 24 * 60 * min].map(m.age), ["<1m", "<1m", "<1m", "1m", "59m", "1h", "23h", "1d"]);
});
test("a card knows its space and whether it is the open one", () => {
  const [a, b] = m.collect([agent("t1", "idle", { space: "a", focused: true }), agent("t2", "idle", { space: "gone" })], [], two);
  assert.equal(a.space, "space a"); assert.equal(a.focused, true);
  assert.equal(b.space, null); assert.equal(b.focused, false);
});

test("a helper never takes the plain name of a real tab", () => {
  const { crew } = m.cast([{ address: "t1", pane: null, status: "idle" }, ...seats("2", "3", "4", "5", "6", "7")], { 2: "tobb" });
  assert.equal(crew.find(a => a.pane === "2").whoName, "Tobb");
  const real = crew.filter(a => a.pane).map(a => a.whoName);
  assert.ok(real.every(n => !/\d$/.test(n)), real.join());
  assert.match(crew[0].whoName, / 2$/); assert.equal(crew[0].address, "t1");
});

const box = (address, place) => ({ agent: { address }, place });
const was = (...list) => new Map(list.map(p => [p.agent.address, p]));
test("changing place starts the mist, changing only the state does not", () => {
  const old = box("t1", "pier");
  const moves = m.track(was(old), [box("t1", "tower")], new Map(), 1000);
  assert.deepEqual(moves.get("t1"), { from: old, at: 1000 });
  assert.equal(m.track(was(box("t1", "boat")), [box("t1", "boat")], new Map(), 1000).size, 0);
  assert.equal(m.track(new Map(), [box("t1", "boat")], new Map(), 1000).size, 0);
});
test("the mist ends by itself, and leaves with its agent", () => {
  const moves = new Map([["t1", { from: box("t1", "pier"), at: 0 }]]), here = [box("t1", "tower")];
  assert.equal(m.track(was(...here), here, moves, m.mistEnd - 1).size, 1);
  assert.equal(m.track(was(...here), here, moves, m.mistEnd).size, 0);
  assert.equal(m.track(was(...here), [], moves, 10).size, 0);
});
test("a second change while vanishing goes straight to the newest place", () => {
  const start = box("t1", "pier"), moves = new Map([["t1", { from: start, at: 0 }]]), tower = was(box("t1", "tower"));
  assert.deepEqual(m.track(tower, [box("t1", "boat")], moves, 200).get("t1"), { from: start, at: 0 });
  assert.equal(m.track(tower, [box("t1", "pier")], moves, 200).size, 0);
  assert.equal(m.track(tower, [box("t1", "boat")], moves, 600).get("t1").from.place, "tower");
});
test("the old ghost is gone before the new one shows, so nobody is ever seen twice", () => {
  for (let t = 0; t < m.mistEnd; t += 10) { const s = m.mistAt(t); assert.ok(!(s.old && s.fresh), String(t)); }
  assert.deepEqual([m.mistAt(0).old, m.mistAt(m.mistEnd - 1).fresh, m.mistAt(m.mistEnd - 1).to], [1, 1, 0]);
  assert.equal(m.mistAt(m.mistEnd), null); assert.equal(m.mistAt(-5).old, 1);
});

test("the ship's lights stay in the side sea, away from the captain and the crew", () => {
  const wreck = m.lamps.filter(([x]) => x < 0), pier = m.lamps.filter(([x]) => x >= 0);
  assert.equal(wreck.length, 3); assert.equal(pier.length, 5);
  for (const [x, y, r] of wreck) assert.ok(x + r <= 0 && x - r >= -512 && y + r <= 288);
  for (const [x, , r] of pier) assert.ok(x - r >= 16 && x + r <= 384);
});

test("everyone works on the pier, calls at the tower and rests everywhere else, and every picture exists", () => {
  for (const who of Object.keys(m.members)) {
    assert.equal(m.look(who, "pier"), m.acts[who].work); assert.equal(m.look(who, "tower"), m.acts[who].call);
    for (const place of ["boat", "ship", "far-0", "far-4"]) assert.equal(m.look(who, place), m.acts[who].rest, who + place);
    assert.deepEqual(m.look(who), { file: `${who}.png`, box: [0, 0, 64, 64] });
    assert.equal(new Set(["pier", "tower", "boat"].map(place => m.look(who, place).file)).size, 3, who);
  }
  for (const who of ["maren", "constructor"]) assert.deepEqual(m.look(who, "pier"), { file: `${who}.png`, box: [0, 0, 64, 64] });
  for (const who of [...Object.keys(m.members), "maren"]) for (const place of Object.keys(m.places))
    assert.ok(existsSync(new URL("./mods/drowned-bells/assets/" + m.look(who, place).file, import.meta.url)), who);
});
test("cannon smoke never reaches the next pirate", () => {
  const placed = m.arrange(workers("tobb", "isolde"), one).placed, of = who => placed.find(p => p.agent.who === who);
  const isoldeStarts = of("isolde").x + of("isolde").w * 13 / 64; // first drawn column of isolde.png
  assert.ok(right(m.pose(of("tobb"), m.look("tobb", "pier").box)) <= isoldeStarts);
});

const resting = (...names) => workers(...names).map(a => ({ ...a, status: "idle" }));
test("resting pirates keep their own spot on the ship, and Nix keeps lookout above everyone", () => {
  const all = m.arrange(resting(...everyone), one).placed;
  for (const who of everyone) {
    const alone = m.arrange(resting(who), one).placed[0];
    assert.equal(alone.place, "ship"); assert.deepEqual(spot(alone), spot(all.find(p => p.agent.who === who)), who);
  }
  const nix = all.find(p => p.agent.who === "nix");
  for (const p of all) if (p !== nix) assert.ok(nix.foot < p.y, p.agent.who);
  const deck = all.filter(p => p !== nix).sort((a, b) => a.centre - b.centre);
  for (let i = 1; i < deck.length; i++) assert.ok(deck[i].centre - deck[i - 1].centre >= 64 * 0.72 * 0.7);
});
test("every ship spot has the rail or the nest in front of the feet", () => {
  const b = m.shipFront;
  for (const s of [...m.places.ship.seats.front, ...m.places.ship.seats.back]) assert.ok(s[0] > b.x && s[0] < b.x + b.w && s[1] > b.y && s[1] < b.y + b.h, String(s));
});
test("resting pirates have no name tag, and the others keep theirs", () => {
  const crew = [...resting(...everyone), ...["working", "done", "blocked", "error"].map((status, i) => ({ address: "n" + i, status, who: "tobb", away: false, since: i }))];
  for (const h of [209, 260, 605]) assert.deepEqual(tagsAt(1244, h, crew).flatMap(g => g.agents.map(a => a.address)).sort(), ["n0", "n1", "n2", "n3"]);
});
test("a twin on the ship is drawn first, so it never covers anyone", () => {
  for (const twin of everyone) assert.equal(m.arrange(resting(...withFive(twin), twin), one).placed[0].agent.address, "w5", twin);
});

const named = (status, ...labels) => everyone.slice(0, labels.length).map((who, i) => ({ address: "w" + i, status, away: false, since: i, who, label: labels[i] }));
const long = "customer_account.go Kafka KYB status";
test("long names take free room, but never another name's", () => {
  for (const [w, h] of [[1244, 209], [1244, 247], [1244, 605]]) for (const status of ["working"])
    for (const labels of [[long, long, long, long, long], ["a", long, "a", long, "a"], [long, "a", long, "a", long]]) {
      const f = m.fit(w, h), placed = m.arrange(named(status, ...labels), f).placed, list = m.tags(placed, f, w, h);
      for (const a of list) {
        const feet = placed.find(p => p.agent === a.agents[0]).centre;
        assert.ok(a.x >= 2 && a.x + a.width <= w - 2 && a.x <= feet && a.x + a.width >= feet, `${status} at ${h}`);
        for (const b of list) if (a !== b) assert.ok(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y !== b.y, `${status} at ${h}`);
      }
    }
});
test("a long name at the end of the pier stays below Hodd", () => {
  for (const h of [209, 247, 605]) {
    const f = m.fit(1244, h), placed = m.arrange(workers("hodd").map(a => ({ ...a, label: long })), f).placed, [tag] = m.tags(placed, f, 1244, h);
    assert.ok(tag.x >= 2 && tag.x < placed[0].centre - 20 && tag.x + tag.width > placed[0].centre + 20, `${h}: ${tag.x} ${placed[0].centre}`);
  }
});
test("two usual tab names side by side are not cut in a short panel", () => {
  const f = m.fit(1244, 247), crew = named("working", "Eldritch-herdr layout", "FIX-1034 checkout-ui");
  const list = m.tags(m.arrange(crew, f).placed, f, 1244, 247);
  for (const g of list) assert.ok(g.width >= g.agents[0].label.length * 6, g.agents[0].label);
});
test("on the boat the near side hides the legs of everyone in front, and nothing above them", () => {
  const b = m.boatFront, file = fileURLToPath(new URL("./mods/drowned-bells/assets/boat-front.png", import.meta.url));
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-f", "rawvideo", "-pix_fmt", "rgba", "-"]);
  assert.equal(raw.length, b.w * 2 * b.h * 2 * 4);
  const solid = (x, y) => raw[(Math.floor((y - b.y) * 2) * b.w * 2 + Math.floor((x - b.x) * 2)) * 4 + 3] > 0;
  for (const who of everyone) for (let n = 1; n <= 4; n++) for (const p of m.arrange(crewOf("done", n).map(a => ({ ...a, who })), one).placed) {
    const x = p.x + p.w * m.members[who].anchor[0] / 64;
    let rim = p.foot; while (solid(x, rim - 0.5)) rim -= 0.5;
    const hidden = (p.foot - rim) / p.h;
    assert.ok(hidden > 0.2 && hidden < 0.36, `${who} ${n}: ${hidden}`);
    assert.ok(solid(x, p.foot), `${who} ${n}: feet below the boat`);
  }
});
test("names on the boat never cover a pirate", () => {
  for (const h of [209, 260, 410]) for (let n = 2; n <= 3; n++) {
    const f = m.fit(1244, h), placed = m.arrange(named("done", ...Array(n).fill("FIX-1024")), f).placed, list = m.tags(placed, f, 1244, h);
    assert.equal(list.flatMap(g => g.agents).length, n);
    for (const g of list) for (const p of placed) assert.ok(g.x >= p.x + p.w || g.y >= p.y + p.h * 0.7, `${n} at ${h}`); // the legs are hidden anyway
  }
  const f = m.fit(700, 390), crew = named("done", "a", "b");
  assert.equal(m.tags(m.arrange(crew, f).placed, f, 700, 390).flatMap(g => g.agents).length, 2);
});
test("a second row on the boat is drawn behind the first", () => {
  for (const n of [5, 6]) assert.deepEqual(m.arrange(crewOf("done", n), one).placed.slice(0, n - 3).map(p => p.agent.address).sort(), ["t3", "t4", "t5"].slice(0, n - 3));
});
test("on the boat everyone fits under the roof", () => {
  const roof = 207; // underside of the roof in harbor.png
  for (const who of everyone) for (let n = 1; n <= 4; n++)
    for (const p of m.arrange(crewOf("done", n).map(a => ({ ...a, who })), one).placed) assert.ok(p.y + p.h * 2 / 64 >= roof, `${who} ${n}: ${p.y}`);
});

const opened = f => {
  const url = path => fileURLToPath(new URL(path, import.meta.url)), raw = path => execFileSync("ffmpeg", ["-v", "error", "-i", url(path), "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 1 << 28 });
  const px = raw("./mods/drowned-bells/assets/" + f), b = readFileSync(url("./mods/drowned-bells/assets/" + f));
  return { px, w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};
// Where the first frame touches the floor, in sprite pixels. Floor: the lowest 4 pixels of the still picture.
const footprint = (f, [x0, y0, wide], bottom) => {
  const { px, w } = opened(f), seen = [];
  for (let y = bottom - 3; y <= bottom; y++) for (let x = 0; x < wide; x++) if (px[(((y - y0) * 4 + 1) * w + x * 4 + 1) * 4 + 3]) seen.push(x + x0);
  return { heel: Math.min(...seen), toe: Math.max(...seen) };
};
test("every animation keeps its true shape, keeps moving, and stands on the same feet as the still picture", { skip: !!process.env.MODEL && !process.env.PICTURES }, () => {
  for (const [who, own] of Object.entries(m.acts)) for (const { file, box } of Object.values(own)) {
    const b = readFileSync(new URL("./mods/drowned-bells/assets/" + file, import.meta.url)), size = at => b.readUIntLE(at, 3) + 1;
    assert.equal(b.toString("latin1", 12, 16), "VP8X", file); assert.ok(b[20] & 2, file + " is not animated");
    assert.deepEqual([size(24), size(27)], [box[2] * 4, box[3] * 4], file);
    if (["nix-scrub.webp", "nix-call.webp"].includes(file)) continue; // kneels, jumps
    const edge = file === "hodd-rest.webp" ? "toe" : "heel"; // sits on a box that reaches out behind the heel
    const still = footprint(`${who}.png`, [0, 0, 64, 64], m.members[who].anchor[1])[edge];
    assert.ok(Math.abs(footprint(m.strip(file), box, m.members[who].anchor[1])[edge] - still) <= 4, `${file} ${still}`);
  }
});
test("a picture that sticks out keeps the pirate at the same size and place", () => {
  assert.deepEqual(m.pose({ x: 100, y: 50, w: 32, h: 32 }, [0, 0, 64, 64]), { x: 100, y: 50, w: 32, h: 32 });
  assert.deepEqual(m.pose({ x: 100, y: 50, w: 32, h: 32 }, [4, -24, 64, 88]), { x: 102, y: 38, w: 32, h: 44 });
});
test("on a card nothing sticks out at the top, and the feet stay on one line", () => {
  for (const own of Object.values(m.acts)) for (const { file, box } of Object.values(own)) {
    const b = m.cardBox(30, box), feet = b.y + (64 - box[1]) * b.h / box[3];
    assert.ok(b.y >= -1e-9 && b.x >= 0 && right(b) <= 38, file); assert.ok(Math.abs(feet - 30) < 1e-9, file);
    assert.ok(Math.abs(b.w / b.h - box[2] / box[3]) < 1e-9, file);
  }
  assert.deepEqual(m.cardBox(30, [0, 0, 64, 64]), { x: 0, y: 0, w: 30, h: 30 });
});
test("the call of every pirate is loaded ahead", () => {
  for (const own of Object.values(m.acts)) for (const ready of [m.standby([]), m.cardStandby([])]) assert.ok(ready.includes(own.call.file), own.call.file);
});
test("Nix scrubs on the deck, not past its end", () => {
  const [p] = m.arrange(workers("nix"), one).placed;
  assert.ok(right(m.pose(p, m.look("nix", "pier").box)) <= 372);
});

test("the captain shouts exactly while someone needs the person, and the pictures fit the box", () => {
  const pose = (...s) => m.captainLook(m.captain(s.map((x, i) => who("t" + i, x))).mood);
  assert.equal(pose("working", "blocked", "error"), "maren-shout-blocked.webp"); assert.equal(pose("done", "error"), "maren-shout-error.webp");
  for (const calm of [[], ["idle"], ["done"], ["working", "done"]]) assert.equal(pose(...calm), "maren-watch.webp", calm.join());
  const b = m.captainBox(one);
  for (const mood of ["blocked", "error", "resting"]) {
    const file = readFileSync(new URL("./mods/drowned-bells/assets/" + m.captainLook(mood), import.meta.url));
    assert.ok(file[20] & 2, mood); assert.ok(Math.abs((file.readUIntLE(24, 3) + 1) / (file.readUIntLE(27, 3) + 1) - b.w / b.h) < 1e-9, mood);
  }
});
test("the captain with the raised staff stands on the small pier and reaches nobody", () => {
  const b = m.captainBox(one);
  assert.ok(Math.abs(b.y + 84 * m.captainSpot.size - m.captainSpot.foot) < 1e-9); assert.ok(b.x + 33 * m.captainSpot.size > -62 && b.x + b.w <= 17 + 24);
  for (const n of everyone) for (const p of m.arrange(workers(n, n), one).placed) assert.ok(p.centre - 16 >= b.x + b.w - 18, n);
});

test("cards show the same animation as the harbor", () => {
  for (const who of everyone) {
    for (const [status, act] of [["working", "work"], ["blocked", "call"], ["error", "call"], ["done", "rest"], ["idle", "rest"]]) assert.equal(m.portrait(who, status), m.acts[who][act], who + status);
    assert.equal(m.portrait(who, "unknown").file, `${who}.png`);
  }
});

test("the crew wears night colors, and the ghost light in the eyes stays at full strength", { skip: !!process.env.MODEL }, () => {
  const pixels = path => execFileSync("ffmpeg", ["-v", "error", "-i", fileURLToPath(new URL(path, import.meta.url)), "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 1 << 26 });
  for (const who of ["maren", ...everyone]) {
    const now = pixels(`./mods/drowned-bells/assets/${who}.png`), before = pixels(`./bright/${who}.png`);
    assert.equal(now.length, before.length, who);
    let light = 0, was = 0, glow = 0;
    for (let i = 0; i < now.length; i += 4) {
      assert.equal(now[i + 3], before[i + 3], who);
      if (!before[i + 3]) continue;
      const [r, g, b] = before.subarray(i, i + 3);
      if (g - r > 70 && b - r > 50 && 0.3 * r + 0.59 * g + 0.11 * b > 111) { glow++; assert.deepEqual([...now.subarray(i, i + 3)], [r, g, b], who); continue; }
      light += now[i] + now[i + 1] + now[i + 2]; was += r + g + b;
    }
    assert.ok(light < was * 0.9, `${who}: ${light / was}`); assert.ok(glow > 0, who);
  }
});

test("the captain's card shows the same mood as the harbor, in the same shape and speed", () => {
  for (const mood of ["blocked", "error", "working", "resting"]) {
    assert.equal(m.captainCard(mood), `card-${m.captainLook(mood)}`);
    const [harbor, card] = [m.captainLook(mood), m.captainCard(mood)].map(f => execFileSync("webpmux", ["-info", fileURLToPath(new URL("./mods/drowned-bells/assets/" + f, import.meta.url))]).toString());
    const shape = s => [s.match(/Canvas size: .*/)[0], [...s.matchAll(/^\s*\d+:\s+(?:\S+\s+){5}(\d+)/gm)].reduce((sum, r) => sum + Number(r[1]), 0)];
    assert.ok(shape(card)[1] > 0); assert.deepEqual(shape(card), shape(harbor), mood);
    for (const sail of m.sails) {
      const file = m.captainCard(mood, sail); assert.equal(file, sail === "grey" ? m.captainCard(mood) : `card-${sail}-${m.captainLook(mood)}`);
      assert.deepEqual(shape(execFileSync("webpmux", ["-info", fileURLToPath(new URL("./mods/drowned-bells/assets/" + file, import.meta.url))]).toString()), shape(harbor), file);
    }
  }
});

const ids = map => [...map.keys()].sort();
const crewNow = (...names) => names.map(address => ({ address }));
test("a pirate sinks when the agent is gone, and only then", () => {
  const drawn = was(box("t1", "pier"), box("t2", "ship"), box("t3", "boat"));
  assert.deepEqual(ids(m.lost(drawn, crewNow("t1", "t2", "t3"), new Map(), 5)), []);
  assert.deepEqual(ids(m.lost(drawn, crewNow("t2"), new Map(), 5)), ["t1", "t3"]);
  assert.deepEqual(m.lost(drawn, crewNow("t2", "t3"), new Map(), 5).get("t1"), { from: drawn.get("t1"), at: 5 });
  assert.deepEqual(ids(m.lost(new Map(), crewNow("t1"), new Map(), 5)), []);
});
test("giving up a spot in a full harbor is not sinking", () => {
  const crew = crewOf("blocked", 9), { placed } = m.arrange(crew, one);
  assert.ok(placed.length < crew.length);
  const drawn = new Map(crew.map(a => [a.address, { agent: a, place: "tower" }]));
  assert.equal(m.lost(drawn, crew, new Map(), 5).size, 0);
});
test("the sinking runs once, ends by itself, and stops when the agent is back", () => {
  const sinks = m.lost(was(box("t1", "pier")), [], new Map(), 1000);
  assert.equal(m.lost(new Map(), [], sinks, 1500).get("t1"), sinks.get("t1"));
  assert.equal(m.lost(new Map(), [], sinks, 1000 + m.sinkEnd - 1).size, 1); assert.equal(m.lost(new Map(), [], sinks, 1000 + m.sinkEnd).size, 0);
  assert.equal(m.lost(new Map(), crewNow("t1"), sinks, 1500).size, 0);
});
test("a sinking pirate starts whole and dry, only goes down, and leaves nothing behind", () => {
  const s = m.sinking, last = s.at(-1);
  assert.deepEqual(m.sinkAt(0), { at: 0, down: 0, show: 1, water: 0, rise: 0 }); assert.deepEqual([last.down, last.show, last.water], [1, 0, 0]);
  for (let i = 1; i < s.length; i++) assert.ok(s[i].at > s[i - 1].at && s[i].down >= s[i - 1].down && s[i].show <= s[i - 1].show);
  assert.ok(m.sinkEnd - last.at >= 500); assert.equal(m.sinkAt(m.sinkEnd), null); assert.equal(m.sinkAt(-5).down, 0);
});
test("the water moves at the feet, or at the edge that hides the legs", () => {
  const b = { x: 10, y: 100, w: 40, h: 40 }, at = place => { const w = m.waterBox({ ...b, place }); return w.y + w.h * 0.7; };
  assert.ok(at("pier") > b.y + b.h * 0.9 && at("tower") <= b.y + b.h); for (const p of ["ship", "boat"]) assert.ok(at(p) < b.y + b.h * 0.8);
  for (const f of ["ripple.webp", "bubbles.png"]) assert.ok(existsSync(new URL("./mods/drowned-bells/assets/" + f, import.meta.url)));
});

test("the moving water covers the line where the ship is cut off, and really moves", () => {
  const w = m.onShip(m.bigBerth, m.parts.wake), line = m.shipDeck.y + m.shipDeck.h;
  assert.ok(w.y < line - 4 && w.y + w.h > line + 4 && w.x <= m.shipFront.x && w.x + w.w <= 0 && w.y + w.h <= m.scene.height);
  for (const [f, shape] of [["wake.webp", w.w / w.h], ["ripple.webp", 2]]) {
    const b = readFileSync(new URL("./mods/drowned-bells/assets/" + f, import.meta.url));
    assert.ok(b[20] & 2, f); assert.equal((b.readUIntLE(24, 3) + 1) / (b.readUIntLE(27, 3) + 1), shape, f);
  }
});
test("the whole ship, its lights and its crew fit in the part that sinks", () => {
  const d = m.shipDeck, f = m.shipFront;
  assert.ok(f.x >= d.x && f.y >= d.y && f.x + f.w <= d.x + d.w && f.y + f.h <= d.y + d.h);
  for (const [x, y, r] of m.lamps.filter(([x]) => x < 0)) assert.ok(x - r >= d.x && x + r <= d.x + d.w && y + r <= d.y + d.h);
  for (const who of everyone) for (const p of m.arrange(resting(who, who), one).placed) assert.ok(p.x >= d.x && p.y >= d.y && p.x + p.w <= d.x + d.w, who);
});
test("sea, ship, water and boat together are the whole harbor", { skip: !!process.env.MODEL }, () => {
  const art = name => fileURLToPath(new URL("./mods/drowned-bells/assets/" + name, import.meta.url)), p = m.picture;
  const raw = args => execFileSync("ffmpeg", ["-v", "error", ...args, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 27 });
  const layers = [["ship", m.shipDeck], ["ship-front", m.shipFront], ["ship-water", m.shipWater], ["boat-rope", m.boatBox], ["boat", m.boatBox]];
  const now = raw(["-i", art("sea.png"), ...layers.flatMap(([name]) => ["-i", art(name + ".png")]), "-filter_complex",
    layers.map(([, b], i) => `[${i ? "s" + i : 0}][${i + 1}]overlay=${(b.x - p.x) * 2}:${(b.y - p.y) * 2}:format=gbrp${i < 4 ? `[s${i + 1}]` : ""}`).join(";")]);
  assert.ok(now.equals(raw(["-i", art("harbor.png")])));
});

const harbor3 = [space("a", true), space("b", false), space("c", false)];
const at3 = (home, status, i, who = "tobb") => ({ address: home + i, status, who, home, away: home !== "a", since: i, label: home + i });
const wideFrame = m.fit(1244, 247);
test("idle pirates rest on their own workspace's ship, and the shared places stay shared", () => {
  const crew = ["a", "b", "c"].flatMap(h => ["idle", "working", "blocked", "done"].map((s, i) => at3(h, s, i)));
  const near = m.arrange(crew, wideFrame).placed, { ships } = m.fleet(harbor3, crew, m.ports(wideFrame, 1244)), far = m.farCrew(ships, wideFrame);
  assert.deepEqual(near.filter(p => p.place === "ship").map(p => p.agent.home), ["a"]);
  for (const place of ["pier", "tower", "boat"]) assert.deepEqual(near.filter(p => p.place === place).map(p => p.agent.home).sort(), ["a", "b", "c"], place);
  assert.deepEqual(far.map(p => [p.place, p.agent.home]), [["far-0", "b"], ["far-1", "c"]]);
  const seen = [...near, ...far].map(p => p.agent.address); assert.equal(new Set(seen).size, crew.length); assert.equal(seen.length, crew.length);
});
test("agents carry the id of their workspace, helpers too", () => {
  const list = m.collect([agent("t1", "idle", { space: "a" }), agent("t2", "working", { space: "b" })], [live("t1", "idle"), live("t2", "working"), live("t3", "working", { parent: "t2" })], two);
  assert.deepEqual(list.map(a => [a.address, a.home, a.away]), [["t1", "a", false], ["t2", "b", true], ["t3", "b", true]]);
});
test("every other workspace has a ship or a name, also without agents", () => {
  const six = ["a", "b", "c", "d", "e", "f"].map((id, i) => space(id, i === 2));
  for (const [w, h] of [[1244, 247], [1244, 150], [900, 300], [500, 900], [1244, 410]]) {
    const { ships, rest } = m.fleet(six, [], m.ports(m.fit(w, h), w, false, 5));
    assert.deepEqual([...ships, ...rest].map(s => s.id), ["a", "b", "d", "e", "f"], `${w}x${h}`);
    for (const s of ships) { const b = m.farBox(m.fit(w, h), s.port); assert.ok(b.x >= 0 && b.x + b.w <= w, `${w}x${h}`); }
  }
  assert.equal(m.ports(wideFrame, 1244).length, 3); assert.equal(m.ports(m.fit(800, 500), 800).length, 0);
  assert.deepEqual(m.fleet([], [], []), { ships: [], rest: [] }); assert.deepEqual(m.fleet([space("a", false)], [], [{}]).ships, []);
});
test("small ships never touch the big ship, the tower, each other, or a long list of names", () => {
  for (const [w, h] of [[1244, 247], [1300, 247], [1700, 247], [1244, 209]]) {
    const f = m.fit(w, h), list = m.ports(f, w), box = p => [p.x, p.x + m.farShip.w * p.size];
    for (const p of list) { const [l, r] = box(p); assert.ok(r <= m.shipDeck.x || l >= 500, `${w}x${h} ${l}`); for (const q of list) if (q !== p) { const [l2, r2] = box(q); assert.ok(r <= l2 || r2 <= l); } }
    assert.ok(m.ports(f, w, true).every(p => p.x < 0));
  }
});
test("a small ship tells who needs the person, who works, and what a click does", () => {
  const of = (...states) => m.fleet(harbor3, states.map((s, i) => at3("b", s, i)), m.ports(wideFrame, 1244)).ships[0];
  assert.deepEqual([of("idle").busy, of("working").busy, of("working").calls], [false, true, null]);
  assert.equal(of("error", "blocked").calls, "blocked"); assert.equal(of("error").calls, "error");
  assert.equal(of("working", "working", "idle").about, "space b \u00b7 2 working, 1 idle \u00b7 go there"); assert.equal(of().about, "space b \u00b7 no agents \u00b7 go there");
});
test("a workspace keeps its sail color, and new ones get a free color", () => {
  const first = m.hoist(harbor3); assert.equal(new Set(first.sails.values()).size, 3);
  const saved = JSON.parse(JSON.stringify(first.saved)), later = m.hoist([space("c", true), space("d", false), space("a", false)], saved);
  assert.equal(later.sails.get("c"), first.sails.get("c")); assert.equal(later.sails.get("a"), first.sails.get("a"));
  assert.equal(new Set(later.sails.values()).size, 3); assert.equal(later.saved.b, saved.b);
  assert.ok(m.sails.includes(m.hoist([space("x", true)], { x: "pink" }).sails.get("x")));
  for (const s of m.sails) for (const kind of ["ship", "far"]) assert.ok(existsSync(new URL(`./mods/drowned-bells/assets/${kind}-${s}.png`, import.meta.url)), s);
});
test("changing the workspace makes no mist, but coming home from the pier does", () => {
  for (const [from, to] of [["ship", "far-0"], ["far-1", "ship"], ["far-1", "far-0"]]) assert.equal(m.track(was(box("t1", from)), [box("t1", to)], new Map(), 5).size, 0, from + to);
  for (const [from, to] of [["pier", "far-0"], ["boat", "ship"], ["far-0", "tower"]]) assert.equal(m.track(was(box("t1", from)), [box("t1", to)], new Map(), 5).size, 1, from + to);
});
test("a captain on board stands at the front of the ship, in front of the crew and clear of it", () => {
  const b = m.captainBox(one, m.captainDeck), d = m.shipDeck;
  assert.ok(b.x >= d.x && b.x + b.w <= d.x + d.w && b.y >= 0); assert.ok(m.captainDeck.x < m.lamps.at(-1)[0] - 45);
  for (const p of m.arrange(resting(...everyone), one).placed) assert.ok(p.y + p.h < b.y || p.x + p.w * 0.85 <= b.x + b.w * 0.2, p.agent.who);
});

const berths = (...list) => new Map(list);
const front = m.bigBerth, portside = m.farBerth({ x: -600, y: 96, size: 1 }), starboard = m.farBerth({ x: 640, y: 84, size: 1 });
test("both pictures of a ship lie exactly where the still ship lies", () => {
  assert.deepEqual(m.onShip(front, m.parts.big), m.shipDeck); assert.deepEqual(m.onShip(front, m.parts.bigFront), m.shipFront);
  for (const size of [1, 0.75]) { const port = { x: -600, y: 96, size }; assert.deepEqual(m.onShip(m.farBerth(port), m.parts.far), m.farBox(one, port)); }
});
test("ships keep their place, and the two that change swap places", () => {
  const list = ids => active => ids.map(id => space(id, id === active)), abc = list(["a", "b", "c"]);
  const start = m.moorings(abc("a"), new Map(), 3); assert.deepEqual([...start], [["a", "big"], ["b", 0], ["c", 1]]);
  const toC = m.moorings(abc("c"), start, 3); assert.deepEqual([toC.get("c"), toC.get("a"), toC.get("b")], ["big", 1, 0]);
  const closed = m.moorings(list(["a", "c"])("a"), start, 3); assert.equal(closed.get("c"), 1);
  const full = m.moorings(list(["d", "a", "b"])("b"), new Map([["a", "big"], ["b", 0], ["d", null]]), 1); assert.deepEqual([full.get("a"), full.get("d")], [0, null]);
  assert.equal(m.moorings([space("a", false)], new Map(), 3).size, 0);
});
test("a switch sends both ships on their way, and nothing else moves", () => {
  const was = berths(["a", front], ["b", portside], ["c", starboard]), now = berths(["a", portside], ["b", front], ["c", starboard]);
  const out = m.voyages(was, now, new Map(), 100); assert.deepEqual(ids(out), ["a", "b"]);
  assert.deepEqual([out.get("a").kind, out.get("a").from, out.get("a").to, out.get("a").at], ["move", front, portside, 100]);
  assert.equal(m.voyages(now, now, out, 200).get("a"), out.get("a")); assert.equal(m.voyages(now, now, out, 100 + m.trips.move.over).size, 0);
  assert.equal(m.voyages(null, now, new Map(), 5).size, 0);
});
test("a ship beyond the pier comes through the mist, never across the pier", () => {
  const out = m.voyages(berths(["a", front], ["c", starboard]), berths(["a", starboard], ["c", front]), new Map(), 0);
  assert.deepEqual([out.get("a").kind, out.get("c").kind], ["mist", "mist"]);
  const png = readFileSync(new URL("./mods/drowned-bells/assets/fogbank.png", import.meta.url)); // as large as a ship, so it is never stretched
  assert.equal(png.readUInt32BE(16) / png.readUInt32BE(20), m.parts.far.w / m.parts.far.h);
});
test("a closed workspace sinks after its crew, and the next ship waits until the front is free", () => {
  const out = m.voyages(berths(["a", front], ["b", portside]), berths(["b", front]), new Map(), 0), sink = out.get("a"), next = out.get("b");
  assert.equal(sink.kind, "sink"); assert.ok(sink.at >= 900); assert.ok(next.at + m.trips.move.go + m.sailTime > sink.at + m.depthTime, "they would lie on each other");
  const small = m.voyages(berths(["a", front], ["b", portside]), berths(["a", front]), new Map(), 0); assert.deepEqual(ids(small), ["b"]); assert.equal(small.get("b").kind, "sink");
});
test("a new workspace rises, and one that only had a name comes out of the mist", () => {
  const out = m.voyages(berths(["a", front], ["d", null]), berths(["a", front], ["b", portside], ["d", starboard]), new Map(), 0);
  assert.deepEqual([...out].map(([id, t]) => [id, t.kind]), [["b", "rise"], ["d", "mist"]]);
  assert.deepEqual([out.get("d").from, out.get("d").to], [null, starboard]);
  const opened = m.voyages(berths(["a", front]), berths(["a", portside], ["n", front]), new Map(), 0);
  assert.equal(opened.get("n").kind, "rise"); assert.ok(opened.get("n").at > opened.get("a").at);
  const was = berths(["a", front], ["b", portside]), now = berths(["a", front], ["b", null]), gone = m.voyages(was, now, new Map(), 0);
  assert.deepEqual([...gone], [["b", { kind: "mist", from: portside, to: null, at: 0 }]]);
  assert.equal(m.voyages(now, now, gone, 500).get("b"), gone.get("b"), "the next redraw does not stop it"); assert.equal(m.voyages(now, now, new Map(), 5).size, 0);
});
test("switching back half way turns the ships around without a stop", () => {
  const was = berths(["a", front], ["b", portside]), now = berths(["a", portside], ["b", front]), out = m.voyages(was, now, new Map(), 0);
  const back = m.voyages(now, was, out, 900); assert.equal(m.stage(back.get("a"), 900).go, true); assert.equal(back.get("a").to, front);
  assert.equal(m.stage(m.voyages(now, was, out, 100).get("a"), 100).go, false);
});
test("every trip has its moments in order, and ends after the ship has arrived", () => {
  for (const [kind, plan] of Object.entries(m.trips)) { const ms = Object.values(plan); assert.deepEqual(ms, [...ms].sort((a, b) => a - b), kind); }
  assert.ok(m.trips.move.go + m.sailTime <= m.trips.move.land); assert.ok(m.trips.rise.go + m.depthTime <= m.trips.rise.land); assert.ok(m.trips.sink.go + m.depthTime <= m.trips.sink.over);
});

test("a ship's name starts with the ship, sails with it, and lands with it", () => {
  const trip = { kind: "move", from: front, to: portside, at: 100 }, at = ms => m.plates(portside, trip, 100 + ms);
  assert.deepEqual(at(0).map(p => [p.berth, p.show, p.sails]), [[front, 1, true]]);
  assert.equal(at(m.trips.move.go - 1)[0].berth, front); assert.equal(at(m.trips.move.go)[0].berth, portside); assert.equal(at(m.trips.move.go)[0].sails, true);
  const rest = m.plates(portside, undefined, 9999); assert.deepEqual(rest.map(p => [p.key, p.berth, p.show]), [["in", portside, 1]]);
  assert.equal(at(0)[0].key, rest[0].key); assert.ok(!rest[0].sails, "a resting name must not lag when the panel changes size");
});
test("in the mist the old name goes before the new one comes", () => {
  const trip = { kind: "mist", from: front, to: starboard, at: 0 }, at = ms => m.plates(starboard, trip, ms).map(p => [p.key, p.berth, p.show]);
  assert.deepEqual(at(0), [["out", front, 1]]);
  assert.deepEqual(at(m.trips.mist.go), [["out", front, 0], ["in", starboard, 0]]);
  assert.deepEqual(at(m.trips.mist.come), [["out", front, 0], ["in", starboard, 1]]);
});
test("a name rises and sinks with its ship", () => {
  const show = (kind, ms) => m.plates(null, { kind, from: portside, to: portside, at: 1000 }, ms).map(p => [p.berth, p.show]);
  assert.deepEqual(show("rise", 500), [[portside, 0]]); assert.deepEqual(show("rise", 1040), [[portside, 1]]);
  assert.deepEqual(show("sink", 500), [[portside, 1]]); assert.deepEqual(show("sink", 1040), [[portside, 0]]);
});
test("names hang under their ship and stay inside the panel", () => {
  for (const [w, h] of [[1244, 247], [1244, 209], [1700, 247]]) {
    const f = m.fit(w, h), big = m.plateBox(f, front, h); assert.ok(big.y + 16 <= h && big.y > m.place(f, m.shipDeck).y);
    for (const port of [3, 5].flatMap(n => m.ports(f, w, false, n))) { const b = m.plateBox(f, m.farBerth(port), h), ship = m.farBox(f, port); assert.ok(b.w >= 92 && b.y >= ship.y + ship.h, "the name does not cover the water at the hull"); assert.ok(b.x === 2 || Math.abs(b.x + b.w / 2 - ship.x - ship.w / 2) < 1e-6); assert.ok(b.x >= 0 && b.x + b.w <= w && b.y + 16 <= h); }
  }
});

test("each captain calls only for the own crew, while the bell rings for all", () => {
  const crew = [at3("a", "working", 1), at3("b", "blocked", 2), at3("c", "error", 3)], mood = id => m.captainOf(crew, id).mood;
  assert.deepEqual(["a", "b", "c"].map(mood), ["working", "blocked", "error"]); assert.equal(m.captain(crew).mood, "blocked");
  assert.equal(m.captainOf(crew, "b").target.address, "b2"); assert.deepEqual(m.captainOf(crew, "x"), { mood: "resting", target: null });
  for (const ship of m.fleet(harbor3, crew, m.ports(wideFrame, 1244)).ships) assert.equal(mood(ship.id), ship.calls, "name color and captain agree");
});
test("the near captain stands on the small pier, the others at the same spot on board, as large as their ship", () => {
  assert.deepEqual(m.captainAt(front), m.captainSpot);
  for (const size of [1, 0.75]) {
    const port = { x: -600, y: 96, size }, berth = m.farBerth(port), b = m.captainBox(wideFrame, m.captainAt(berth)), ship = m.farBox(wideFrame, port);
    const near = m.captainBox(wideFrame, m.captainDeck), deck = m.place(wideFrame, m.onShip(front, { x: 0, y: 0, w: 352, h: 232 }));
    for (const [v, w] of [["x", "w"], ["y", "h"]]) assert.ok(Math.abs((b[v] - ship[v]) / ship[w] - (near[v] - deck[v]) / deck[w]) < 1e-9);
    assert.ok(Math.abs(b.h / ship.h - near.h / deck.h) < 1e-9);
    const resting3 = { slot: 0, port, resting: [0, 1, 2].map(i => at3("b", "idle", i, ["tobb", "ladle", "brine"][i])) };
    for (const p of m.farCrew([resting3], wideFrame)) assert.ok(p.x + p.w * 0.85 <= b.x + b.w * 0.2, "the captain hides nobody");
  }
});
test("a captain keeps the coat color when the ship comes forward", () => {
  const size = f => { const b = readFileSync(new URL("./mods/drowned-bells/assets/" + f, import.meta.url)); assert.ok(b[20] & 2, f); return (b.readUIntLE(24, 3) + 1) / (b.readUIntLE(27, 3) + 1); };
  for (const mood of ["blocked", "error", "working", "resting"]) {
    const look = m.captainLook(mood);
    for (const sail of m.sails) {
      const near = m.shipCaptain({ ...front, sail }, mood), far = m.shipCaptain({ ...portside, sail }, mood);
      assert.equal(far, `far-${sail}-${look}`); assert.equal(near, sail === "grey" ? look : `near-${sail}-${look}`);
      for (const f of [near, far]) assert.equal(size(f), 80 / 88, f);
    }
  }
});
test("a captain is called by name, and the workspace stands next to it", () => {
  assert.equal(m.captainShort("Corin Redwake"), "Capt. Redwake");
  assert.equal(m.captainTitle("Corin Redwake", "lantern-dock"), "Captain Corin Redwake \u00b7 lantern-dock");
  assert.equal(m.captainTitle(), "Captain Maren Saltmarrow", "without a ship, the oldest captain waits on the pier");
});
test("twelve workspaces have twelve captains, each in the own coat", () => {
  const all = Object.values(m.captains).flat(); assert.deepEqual(Object.keys(m.captains), m.sails);
  assert.equal(new Set(all.map(m.captainShort)).size, all.length, "short names tell captains apart");
  const { sails } = m.hoist(Array.from({ length: 12 }, (_, i) => space("s" + i, i === 0))), { names } = m.enlist(sails);
  assert.equal(new Set(names.values()).size, 12); for (const [id, name] of names) assert.ok(m.captains[sails.get(id)].includes(name), name);
  assert.equal(names.get("s0"), "Maren Saltmarrow");
  const more = m.enlist(new Map([["a", "red"], ["b", "red"], ["c", "red"]])).names; assert.ok(m.captains.red.includes(more.get("c")));
});
test("a workspace keeps its captain when others close, open or restart", () => {
  const first = m.enlist(new Map([["a", "red"], ["b", "red"]])), saved = JSON.parse(JSON.stringify(first.saved)), second = first.names.get("b");
  assert.notEqual(first.names.get("a"), second);
  assert.equal(m.enlist(new Map([["b", "red"]]), saved).names.get("b"), second);
  const later = m.enlist(new Map([["new", "red"], ["b", "red"]]), saved);
  assert.equal(later.names.get("b"), second); assert.notEqual(later.names.get("new"), second); assert.equal(later.saved.a, saved.a);
  const odd = m.enlist(new Map([["a", "blue"], ["b", "red"], ["c", "red"]]), { a: "Corin Redwake", b: "Corin Redwake", c: "Corin Redwake" }).names;
  assert.ok(m.captains.blue.includes(odd.get("a")), "a new coat brings a new captain"); assert.notEqual(odd.get("b"), odd.get("c"));
  const full = Object.fromEntries(Array.from({ length: 70 }, (_, i) => ["old" + i, "Corin Redwake"])), kept = m.enlist(new Map([["z", "red"]]), full).saved;
  assert.equal(Object.keys(kept).length, 60); assert.ok(kept.z);
});

test("six workspaces all have a ship, three left and two right, and the seventh is a name", () => {
  const list = n => Array.from({ length: n }, (_, i) => space("s" + i, i === 0));
  for (const [w, h] of [[1244, 209], [1244, 247], [1250, 260], [1700, 247]]) {
    const f = m.fit(w, h), five = m.ports(f, w, false, 5), box = p => [p.x, p.x + m.farShip.w * p.size];
    assert.deepEqual([five.filter(p => p.x < 0).length, five.filter(p => p.x > 0).length], [3, 2], `${w}x${h}`);
    for (const p of five) {
      const [l, r] = box(p), b = m.farBox(f, p), name = m.plateBox(f, m.farBerth(p), h); assert.ok(b.x >= 0 && b.x + b.w <= w && name.y + 16 <= h);
      assert.ok(r <= -315.9 || l >= 500); for (const q of five) if (q !== p) { const [l2, r2] = box(q); assert.ok(r <= l2 + 1e-6 || r2 <= l + 1e-6, `${w}x${h}`); }
    }
    assert.equal(new Set(m.hoist(list(6)).sails.values()).size, 6);
    assert.equal(m.fleet(list(6), [], five).rest.length, 0); assert.deepEqual(m.fleet(list(7), [], m.ports(f, w, false, 6)).rest.map(s => s.id), ["s6"]);
    const large = m.ports(f, w); assert.ok(large.length >= 2);
    for (let n = 0; n <= large.length; n++) assert.deepEqual(m.ports(f, w, false, n), large, "ships keep their size as long as they fit");
  }
  assert.equal(m.ports(wideFrame, 1244, true, 2).length, 3, "a long list on the right: the ships move over to the left");
  assert.equal(m.ports(m.fit(800, 500), 800, false, 5).length, 0);
});
test("a ship without a place fades with its name, and the name does not come back", () => {
  const go = { kind: "mist", from: front, to: null, at: 0 }, come = { kind: "mist", from: null, to: front, at: 0 }, at = (trip, ms) => m.plates(trip.to ?? trip.from, trip, ms).map(p => [p.key, p.berth, p.show]);
  assert.deepEqual(at(go, 0), [["out", front, 1]]); assert.deepEqual(at(go, m.trips.mist.come), [["out", front, 0]]);
  assert.deepEqual(at(come, 0), []); assert.deepEqual(at(come, m.trips.mist.come), [["in", front, 1]]);
});

test("every small ship floats in open water, not in the ruins on the horizon", () => {
  for (const [w, h] of [[1244, 209], [1244, 247], [1250, 260], [1700, 247]]) for (const listed of [false, true]) for (let n = 1; n <= 6; n++)
    for (const p of m.ports(m.fit(w, h), w, listed, n)) {
      const line = p.y + m.farShip.water * p.size; assert.ok(line >= 165 && line < m.shipDeck.y + m.shipDeck.h, `${line}`);
      const foam = m.onShip(m.farBerth(p), m.parts.wake); assert.ok(foam.y < line && foam.y + foam.h > line, "the foam covers the cut");
    }
});
test("the names of ships, tower and boat never cover each other", () => {
  for (const [w, h] of [[1244, 209], [1244, 247], [1250, 260]]) for (const others of [2, 3, 5]) for (let n = 0; n <= 6; n++) for (let k = 0; k <= 6; k++) {
    const f = m.fit(w, h), { placed, extra } = m.arrange([...crewOf("blocked", n), ...crewOf("done", k).map(a => ({ ...a, address: "i" + a.address }))], f);
    const list = m.tags(placed, f, w, h, extra), ports = m.ports(f, w, list.some(tag => tag.agents.length > 2), others);
    for (const b of ports.map(p => m.plateBox(f, m.farBerth(p), h))) for (const a of list)
      assert.ok(a.x + a.width <= b.x || b.x + b.w <= a.x || a.y + a.agents.length * 17 <= b.y || b.y + 16 <= a.y, `${n} calling, ${k} done, ${others} ships, ${w}x${h}`);
  }
});

test("every picture a call needs is loaded before the call", () => {
  const berths = m.sails.flatMap(sail => [{ ...front, sail }, { ...portside, sail }]), ready = m.standby([...berths, null]);
  for (const mood of ["blocked", "error"]) {
    for (const f of [m.bellLook(mood), `glow-${mood}.png`, ...berths.map(b => m.shipCaptain(b, mood))]) assert.ok(ready.includes(f), f);
    for (const sail of m.sails) assert.ok(m.cardStandby(m.sails).includes(m.captainCard(mood, sail)), sail);
  }
  for (const list of [ready, m.cardStandby([...m.sails, "red"])]) { assert.equal(new Set(list).size, list.length); for (const f of list) assert.ok(existsSync(new URL("./mods/drowned-bells/assets/" + f, import.meta.url)), f); }
  assert.equal(m.bellLook("blocked"), "bell-swing.webp"); for (const mood of ["error", "working", "resting"]) assert.equal(m.bellLook(mood), "bell.png");
});

test("a clicked bell swings whole swings, as long as its sound, and then hangs still", () => {
  assert.equal(m.ringing(0, Date.now()), false, "nobody has clicked yet"); assert.equal(m.ringing(1000, 1000), true);
  assert.equal(m.ringing(1000, 1000 + m.ringTime - 1), true); assert.equal(m.ringing(1000, 1000 + m.ringTime), false);
  assert.equal(m.bellLook("resting", true), "bell-swing.webp"); assert.equal(m.bellLook("resting", false), "bell.png");
  const file = f => fileURLToPath(new URL("./mods/drowned-bells/" + f, import.meta.url));
  const info = execFileSync("webpmux", ["-info", file("assets/bell-swing.webp")]).toString(), swing = [...info.matchAll(/^\s*\d+:\s+(?:\S+\s+){5}(\d+)/gm)].reduce((sum, r) => sum + Number(r[1]), 0);
  assert.ok(swing > 0 && m.ringTime % swing === 0, "it must not stop in the middle of a swing");
  const sound = 1000 * execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file("sounds/blocked.mp3")]).toString();
  assert.ok(Math.abs(m.ringTime - sound) < 300, `${sound}`);
});

test("the light in the clouds lies only on the warm sky, never on the tower, and never pulses in step", () => {
  const raw = (file, w, h) => { const b = execFileSync("ffmpeg", ["-v", "error", "-i", fileURLToPath(new URL("./mods/drowned-bells/assets/" + file, import.meta.url)), "-vf", `scale=${w}:${h}:flags=neighbor`, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 1 << 26 }); assert.equal(b.length, w * h * 4); return b; };
  const { w, h } = m.picture, sea = raw("sea.png", w, h), dx = m.skyBand.x - m.picture.x, dy = m.skyBand.y - m.picture.y, tower = [m.arch.x - m.picture.x - 18, m.arch.x + m.arch.w - m.picture.x + 18];
  for (const { file } of m.skyLights) {
    const layer = raw(file, m.skyBand.w, m.skyBand.h); let lit = 0, wrong = 0;
    for (let y = 0; y < m.skyBand.h; y++) for (let x = 0; x < m.skyBand.w; x++) {
      if (!layer[(y * m.skyBand.w + x) * 4 + 3]) continue;
      lit++; const k = ((y + dy) * w + x + dx) * 4; if (sea[k] <= sea[k + 2] || (x + dx > tower[0] && x + dx < tower[1])) wrong++;
    }
    assert.ok(lit > 2000, file); assert.equal(wrong, 0, file);
  }
  const p = m.skyLights.map(s => s.period).sort((a, b) => a - b);
  for (let i = 1; i < p.length; i++) assert.ok(p[i] / p[i - 1] > 1.15 && p[i] % p[0] !== 0); assert.ok(p[0] >= 5000, "calm, no flicker");
});

const assets = new URL("./mods/drowned-bells/assets/", import.meta.url), webps = () => readdirSync(assets).filter(f => f.endsWith(".webp"));
const size = f => { const b = readFileSync(new URL(f, assets)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
test("nothing moves by itself: one animated picture or loop makes Herdr redraw nonstop", () => {
  for (const f of ["main.js", "cards.js"]) {
    const code = readFileSync(new URL("../" + f, assets), "utf8");
    assert.ok(!/\.(loop|frames)\(/.test(code), f); assert.ok(!/image\([^)]*webp/.test(code), f); assert.ok(!/glide\("[^"]*webp/.test(code), f);
  }
  for (const mood of ["blocked", "error"]) for (const f of [...m.standby([m.bigBerth]), ...m.cardStandby(["grey", "red"])]) assert.ok(m.strip(f).endsWith(".png"), f + mood);
});
test("every animated picture has a strip with all its frames and the same timing", () => {
  assert.ok(webps().length > 40);
  for (const f of webps()) {
    const info = execFileSync("webpmux", ["-info", fileURLToPath(new URL(f, assets))]).toString(), times = [...info.matchAll(/^\s*\d+:\s+(?:\S+\s+){5}(\d+)/gm)].map(r => Number(r[1]));
    const [, w, h] = info.match(/Canvas size: (\d+) x (\d+)/).map(Number), mine = m.reel(f);
    if (f === "wake.webp") assert.equal(mine.reduce((a, b) => a + b), times.reduce((a, b) => a + b)); else assert.deepEqual(mine, f.endsWith("maren-watch.webp") ? times.map(() => m.beat) : times, f);
    assert.deepEqual(size(m.strip(f)), [w * m.cell * mine.length, h], f);
  }
  assert.equal(m.reel("tobb.png"), undefined); assert.equal(m.strip("tobb.png"), "tobb.png"); assert.ok(existsSync(new URL("wake.png", assets)));
});
test("a frame stays exactly as long as it should, and the strip starts over", () => {
  const t = [100, 50, 200], at = ms => Object.values(m.frameAt(t, ms));
  assert.deepEqual(at(0), [0, 100]); assert.deepEqual(at(99), [0, 1]); assert.deepEqual(at(100), [1, 50]); assert.deepEqual(at(349), [2, 1]); assert.deepEqual(at(350), [0, 100]);
});
test("slow things move on one shared beat, about three times a second", () => {
  assert.ok(m.beat >= 250 && m.beat <= 400);
  for (const f of ["wake.webp", "maren-watch.webp", "far-red-maren-watch.webp", ...Object.values(m.acts).map(own => own.rest.file)]) assert.ok(m.reel(f).every(ms => ms % m.beat === 0), f);
  for (const [who, own] of Object.entries(m.acts)) for (const act of ["work", "call"]) if (act === "call" || !["tobb", "nix"].includes(who)) assert.ok(m.reel(own[act].file).every(ms => ms % (m.beat / 2) === 0), who + act);
  const all = Array.from({ length: 2600 }, (_, ms) => m.wave(ms, 2600));
  assert.ok(Math.min(...all) < 0.01 && Math.max(...all) > 0.97); for (let i = 1; i < all.length; i++) if (i % m.beat) assert.equal(all[i], all[i - 1]);
  for (const { period } of m.skyLights) for (let i = 0; i < period; i += m.beat) assert.ok(Math.abs(m.wave(i + m.beat, period) - m.wave(i, period)) < 0.15);
});

const numbers = { model: "claude-opus-5-5", prompts: 214, written: 826393, fresh: 3020296, cached: 168023871, context: 230196, shortened: 368045 };
test("the level grows with what the agent wrote, and each level takes longer", () => {
  const at = written => m.sheet({ ...numbers, written }), level = n => at(n).level;
  assert.deepEqual([0, 3999, 4000, 8999, 9000, 826393, 841000, 900000].map(level), [1, 1, 2, 2, 3, 28, 29, 30]);
  assert.deepEqual([at(0).xp, at(0).toNext, at(4000).xp, at(6500).xp], [0, 4000, 0, 0.5]);
  for (let n = 0; n < 2e6; n += 1234) { const s = at(n); assert.ok(s.xp >= 0 && s.xp < 1 && s.toNext > 0, String(n)); assert.equal(level(n + s.toNext), s.level + 1); }
});
test("stamina is the room left before the chat was last shortened, and nobody invents a limit", () => {
  const of = (context, shortened) => m.sheet({ ...numbers, context, shortened }).stamina;
  assert.deepEqual(of(100, 400), { left: 300, share: 0.75, mood: "fresh" });
  assert.deepEqual([of(200, 400), of(300, 400), of(400, 400), of(500, 400)].map(s => [s.left, s.mood]), [[200, "tired"], [100, "spent"], [0, "spent"], [0, "spent"]]);
  assert.equal(of(230196, 0), null);
});
test("a bar is empty only at nothing and full only at everything", () => {
  assert.deepEqual([-1, 0, 0.001, 0.1, 0.55, 0.999, 1, 2].map(m.blocks), [0, 0, 1, 1, 5, 9, 10, 10]);
});
test("every pirate has a job, a line and an own color from the theme", () => {
  const theme = JSON.parse(readFileSync(new URL("./layouts/drowned-bells.json", import.meta.url))).colors;
  assert.deepEqual(Object.keys(m.roles), everyone); assert.equal(new Set(Object.values(m.roles).map(r => r.color)).size, everyone.length);
  const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const [who, { job, color, line }] of Object.entries(m.roles)) { assert.ok(job && line.length <= 46, who); assert.ok((light(theme[color]) + 0.05) / (light(theme.popover) + 0.05) >= 4.5, `${who} is easy to read`); }
});
test("model names and amounts are short, also at the edges", () => {
  for (const [id, name] of [["claude-haiku-4-5-20251001", "Haiku 4.5"], ["claude-sonnet-4-20250514", "Sonnet 4"], ["us.anthropic.claude-opus-5-5", "Opus 5.5"], ["claude-3-5-sonnet-20241022", "claude-3-5-sonnet-20241022"], ["other-model", "other-model"]]) assert.equal(m.modelName(id), name);
  for (const [n, text] of [[0, "0"], [999, "999"], [1000, "1k"], [999499, "999k"], [999500, "1.0M"], [9949999, "9.9M"], [9950000, "10M"], [171866136, "172M"]]) assert.equal(m.amount(n), text);
});
test("numbers that look wrong are not shown", () => {
  assert.deepEqual(m.readStats(JSON.stringify(numbers)), numbers);
  for (const bad of ["", "null", "oops", "{}", JSON.stringify({ ...numbers, cached: "many" }), JSON.stringify({ ...numbers, model: null })]) assert.equal(m.readStats(bad), null, bad);
});

const counter = process.env.STATS ?? fileURLToPath(new URL("./mods/drowned-bells/stats.pl", import.meta.url));
const reply = (id, n, more = {}) => ({ type: "assistant", message: { model: "claude-opus-5-5", id, role: "assistant", content: [{ type: "text", text: "secret answer" }], usage: { input_tokens: n, cache_creation_input_tokens: 10, cache_read_input_tokens: 100, output_tokens: 5, iterations: [{ input_tokens: 7777, output_tokens: 7777 }] }, ...more } });
const said = (content, more = {}) => ({ type: "user", message: { role: "user", content }, ...more });
const human = { origin: { kind: "human" } };
function counted(lines, { pid = "42", ask = pid, session = "0a-1b" } = {}) {
  const home = mkdtempSync(join(tmpdir(), "bells-"));
  try {
    for (const dir of ["sessions", "projects/-some-place", "projects/-other"]) mkdirSync(join(home, dir), { recursive: true });
    writeFileSync(join(home, "sessions", pid + ".json"), JSON.stringify({ pid: 42, sessionId: session }));
    if (lines) writeFileSync(join(home, "projects/-some-place/0a-1b.jsonl"), lines.map(l => typeof l === "string" ? l : JSON.stringify(l) + "\n").join(""));
    writeFileSync(join(home, "projects/outside.jsonl"), JSON.stringify(reply("msg_9", 9)) + "\n");
    const r = spawnSync("perl", [counter, ask], { env: { ...process.env, CLAUDE_CONFIG_DIR: home }, encoding: "utf8" });
    return { out: r.stdout, stats: m.readStats(r.stdout), code: r.status };
  } finally { rmSync(home, { recursive: true }); }
}
test("the counter adds up one chat and prints no text of it", () => {
  const { out, stats } = counted([said("secret question", human), reply("msg_1", 1), reply("msg_1", 2), said([{ type: "tool_result", content: "secret" }]), said("automatic", { isMeta: true }), reply("msg_2", 3), said([{ type: "image" }, { type: "text", text: "look" }], human)]);
  assert.deepEqual(stats, { model: "claude-opus-5-5", prompts: 2, written: 10, fresh: 25, cached: 200, context: 113, shortened: 0 });
  assert.ok(!/secret|look|automatic/.test(out));
});
test("what people write about tokens is not counted", () => {
  const { stats } = counted([said('"type":"assistant","usage":{"input_tokens":999} "origin":{"kind":"human"}', { isMeta: true }), reply("msg_1", 1, { content: [{ type: "tool_use", name: "x", input: { usage: { input_tokens: 999, output_tokens: 999 } } }] })]);
  assert.deepEqual([stats.prompts, stats.fresh, stats.written], [0, 11, 5]);
});
test("a shortened chat shows its new context, and where it was cut", () => {
  const cut = { type: "system", subtype: "compact_boundary", compactMetadata: { preTokens: 5000, postTokens: 700 } };
  assert.deepEqual([counted([reply("msg_1", 1), cut])].map(c => [c.stats.context, c.stats.shortened]), [[700, 5000]]);
  assert.deepEqual([counted([reply("msg_1", 1), cut, reply("msg_2", 900)])].map(c => [c.stats.context, c.stats.shortened]), [[1010, 5000]]);
});
test("the counter stays quiet when there is nothing to count, and survives a half written line", () => {
  assert.equal(counted([]).stats.prompts, 0);
  assert.equal(counted([reply("msg_1", 1), JSON.stringify(reply("msg_2", 1)).slice(0, 90)]).stats.written, 5);
  for (const odd of [counted(null), counted([], { ask: "43" }), counted([], { pid: "x", ask: "x" }), counted([], { session: "../outside" })]) assert.deepEqual([odd.out, odd.code], ["", 1]);
});
test("the done sound is much shorter than the bell, and the readme names both files", () => {
  const long = name => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", fileURLToPath(new URL(`./mods/drowned-bells/sounds/${name}.mp3`, import.meta.url))]));
  assert.ok(long("done") > 0.3 && long("done") < 0.8 && long("done") < long("blocked") / 2);
  const { sounds } = JSON.parse(`{${/"sounds": \{.*\}/.exec(readFileSync(new URL("./README.md", import.meta.url), "utf8"))[0]}}`);
  for (const kind of ["blocked", "done"]) assert.ok(existsSync(new URL("./" + sounds[kind], import.meta.url)), kind);
});

const tab = (address, status, since = null, pane = "p" + address) => ({ address, status, pane, since, home: "a", space: "Alpha" });
const works = (...list) => new Map(list.map(([id, since, spent = 0]) => [id, { since, spent }])), min = 60000;
test("a finished task is one box, also when the person was watching", () => {
  const work = works(["t1", 0], ["t2", 0], ["t3", 0], ["t4", 0], ["t6", null, 5]);
  const crew = [tab("t1", "done"), tab("t2", "idle"), tab("t3", "blocked"), tab("t4", "error"), tab("t5", "idle"), tab("t6", "working"), tab("new", "done")];
  const { boxes, fresh, work: next } = m.pack({ day: "d", boxes: [[2, "b", "Beta"]] }, work, crew, min, "d");
  assert.deepEqual(boxes, [[2, "b", "Beta"], [0, "a", "Alpha"], [0, "a", "Alpha"]]); assert.equal(fresh, 2);
  assert.deepEqual([...next.keys()], ["t3", "t4", "t6"]); assert.equal(m.pack({ day: "d", boxes }, next, crew, min, "d").fresh, 0, "never twice");
});
test("helpers fill no boxes, and a restart adds none", () => {
  assert.deepEqual(m.pack(null, works(["h", 0]), [tab("h", "done", null, null)], 1, "d").boxes, []);
  assert.equal(m.pack({ day: "d", boxes: [[0, "a", "Alpha"]] }, new Map(), [tab("t1", "done")], 1, "d").boxes.length, 1);
});
test("a box is as big as the work was long, and waiting for the person does not count", () => {
  const day = steps => steps.reduce((work, [at, status]) => m.pack(null, work, [tab("t", status, at)], at, "d").work, new Map());
  const size = (steps, at, seenAt = at) => m.pack(null, day(steps), [tab("t", "done", at)], seenAt, "d").boxes[0][0];
  for (const [minutes, want] of [[0, 0], [1.99, 0], [2, 1], [9.99, 1], [10, 2], [300, 2]]) assert.equal(size([[0, "working"]], minutes * min), want, String(minutes));
  assert.equal(size([[0, "working"], [min, "blocked"], [60 * min, "working"]], 60.5 * min), 0, "an hour of waiting");
  assert.equal(size([[0, "working"], [6 * min, "blocked"], [60 * min, "working"]], 65 * min), 2, "both halves count");
  assert.equal(size([[0, "working"]], min, 60 * min), 0, "seen late, for example after the window was hidden");
  assert.equal(m.pack(null, m.pack(null, new Map(), [tab("t", "working", 0)], 11 * min, "d").work, [tab("t", "done", 12 * min)], 12 * min, "d").boxes[0][0], 2, "work from before a restart");
  assert.equal(size([[0, "working"], [20 * min, "done"], [30 * min, "working"]], 31 * min), 0, "every task starts at zero");
});
test("the pile is empty at five in the morning, and a broken store is an empty pile", () => {
  const at = (d, h, mi = 0) => new Date(2026, 11, d, h, mi).getTime();
  assert.equal(m.dayOf(at(20, 4, 59)), m.dayOf(at(19, 5))); assert.notEqual(m.dayOf(at(20, 5)), m.dayOf(at(20, 4, 59)));
  assert.notEqual(m.dayOf(at(9, 12)), m.dayOf(at(10, 12))); assert.equal(m.dayOf(new Date(2027, 0, 1, 2).getTime()), "2026-12-31");
  assert.deepEqual(m.pack({ day: "d", boxes: [[0, "a", "Alpha"]] }, new Map(), [], 1, "e").boxes, []);
  for (const bad of [null, undefined, 7, {}, { day: "d" }, { day: "d", boxes: 3 }, { day: "d", boxes: [null, 1, [], [9, "a"], ["x"]] }]) assert.deepEqual(m.pack(bad, new Map(), [], 1, "d").boxes, []);
});
test("the pile tells each workspace's share, also of a closed one", () => {
  const boxes = [[0, "a", "Old name"], [1, "gone", "Gamma"], [2, "a", "Old name"], [0, null, null]];
  assert.equal(m.boxNews(boxes, [{ id: "a", name: "Alpha" }]), "4 tasks finished today \u00b7 Alpha 2 \u00b7 Gamma 1 (closed) \u00b7 no workspace 1");
  assert.equal(m.boxNews(boxes.slice(0, 1), [{ id: "a", name: "Alpha" }]), "1 task finished today \u00b7 Alpha 1");
});
test("boxes lie on the pier, right of Hodd, and every stack has its biggest box at the bottom", () => {
  assert.deepEqual(m.piled([]), []);
  const mixes = [Array(9).fill(2), Array(9).fill(0), [0, 2, 1, 0, 2, 1, 0, 1, 2], Array(40).fill(1)];
  const { x } = m.arrange(workers("hodd"), one).placed[0];
  for (const sizes of mixes) for (const b of m.piled(sizes)) {
    assert.ok(b.x >= m.pile.x && right(b) <= m.pile.x + m.pile.w + 1e-9 && b.y >= m.pile.y - 1e-9 && b.y + b.h <= m.pile.y + m.pile.h, JSON.stringify(b));
    assert.ok(right(b) <= 376 && b.y > m.place(one, m.arch).y + m.arch.h && b.x > x + 24);
  }
  for (const k of [0, 1]) { const stack = m.piled(mixes[2]).filter(b => b.i < 6 && b.i % 2 === k); for (let i = 1; i < 3; i++) assert.ok(stack[i].w <= stack[i - 1].w && stack[i].y + stack[i].h < stack[i - 1].y + stack[i - 1].h); }
});
test("a new box is always seen, in front, and only covers old ones", () => {
  for (let n = 1; n < 30; n++) {
    const list = m.piled(Array(n).fill(0)); assert.equal(list.length, Math.min(n, 9)); assert.ok(list.some(b => b.i === n - 1), String(n));
    if (n > 6) assert.equal(list.at(-1).i, n - 1);
  }
});
test("a new box falls once, faster and faster, and then lies still", () => {
  assert.equal(m.dropping(0), 1); assert.equal(m.dropping(m.dropTime), 0); assert.equal(m.dropping(1e12), 0); assert.equal(m.dropping(-5), 1);
  assert.ok(m.dropping(0) - m.dropping(100) < m.dropping(400) - m.dropping(500));
});
test("while a box falls, the others do not move, and it lands in its place", () => {
  for (const sizes of [[0, 2], [0, 1, 0, 2], [1, 1, 1, 1, 1, 1, 0, 0, 0, 2]]) {
    const list = m.falling(sizes, 1, 0.5), last = sizes.length - 1;
    assert.deepEqual(list.slice(0, -1), m.piled(sizes.slice(0, last)));
    assert.deepEqual(list.at(-1), { ...m.piled(sizes).find(b => b.i === last), y: m.piled(sizes).find(b => b.i === last).y - 30 });
    assert.deepEqual(m.falling(sizes, 1, 0), m.piled(sizes));
  }
});
test("boxes nobody shipped stay for the next days, and today starts at zero", () => {
  const night = m.pack({ day: "d", boxes: [[2, "a", "Alpha"], [0, "a", "Alpha"], [1, "b", "Beta"]], shipped: 1, old: [2] }, new Map(), [], 1, "e");
  assert.deepEqual([night.old, night.boxes, night.shipped], [[2, 0, 1], [], 0]); assert.deepEqual(m.waiting(night), [2, 0, 1]);
  const next = m.pack({ day: "e", ...night }, works(["t", 0]), [tab("t", "done", 1)], 1, "e");
  assert.deepEqual([next.old, next.boxes.length, next.shipped], [[2, 0, 1], 1, 0]); assert.deepEqual(m.waiting(next), [2, 0, 1, 0]);
  assert.deepEqual(m.pack({ day: "e", ...next }, new Map(), [], 1, "h").old, [2, 0, 1, 0], "days later nothing is lost");
  assert.deepEqual(m.pack({ day: "d", boxes: [[2, "a", "Alpha"]] }, new Map(), [], 1, "d"), { work: new Map(), fresh: 0, boxes: [[2, "a", "Alpha"]], shipped: 0, old: [] }, "a store from before the boat could sail");
});
test("shipped boxes leave the pier but still count for today", () => {
  const { boxes, shipped, old } = m.pack({ day: "d", boxes: [[2, "a", "Alpha"], [0, "a", "Alpha"]], shipped: 2, old: [] }, works(["t", 0]), [tab("t", "done", 1)], 1, "d");
  assert.deepEqual(m.waiting({ boxes, shipped, old }), [0]); assert.match(m.boxNews(boxes, [{ id: "a", name: "Alpha" }]), /^3 tasks/);
  for (const bad of ["2x", -4, null, 99, NaN]) { const { shipped } = m.pack({ day: "d", boxes: [[0, "a", "A"]], shipped: bad }, new Map(), [], 1, "d"); assert.ok(shipped === 0 || shipped === 1, String(bad)); }
  assert.deepEqual(m.pack({ day: "d", old: [7, "x", 1, null] }, new Map(), [], 1, "d").old, [1]);
});
test("the sign tells what is here, what is shipped and what is from before", () => {
  const sign = (old, here, shipped) => m.signText({ old: Array(old).fill(0), boxes: Array(here + shipped).fill([0, "a", "A"]), shipped });
  assert.equal(sign(0, 0, 0), null); assert.equal(sign(0, 1, 0), "1 box"); assert.equal(sign(0, 12, 0), "12 boxes");
  assert.equal(sign(0, 0, 12), "12 shipped today"); assert.equal(sign(0, 3, 12), "3 boxes \u00b7 12 shipped");
  assert.equal(sign(4, 0, 0), "4 from before"); assert.equal(sign(4, 2, 1), "4 from before \u00b7 2 boxes \u00b7 1 shipped");
});
test("the boat loads, sails out, stays away, comes back and then lies still", () => {
  for (const n of [1, 9]) {
    const seen = []; let t = 0;
    for (let v; (v = m.voyage(t, n)); t += v.wait) { assert.ok(v.wait > 0); if (seen.at(-1) !== v.phase) seen.push(v.phase); assert.equal(m.voyage(t + v.wait - 1, n).phase, v.phase); }
    assert.deepEqual(seen, ["load", "turn", "out", "away", "back", "settle"]); assert.deepEqual(seen.filter(m.laden), ["load", "turn", "out"]); assert.ok(!m.laden(undefined)); assert.ok(t > 30000 && t < 36000, String(t));
    assert.equal(m.voyage(1e12, n), null); assert.equal(m.voyage(-50, n).phase, "load");
    const sails = m.voyage(0, n).wait; assert.ok(m.loading(Array(n).fill(2), sails).every(b => b.hop === 1), "nobody sails before everything is on board");
  }
});
test("boxes hop from the pier to the boat one after another, the top ones first", () => {
  for (const sizes of [[1], Array(9).fill(2), [0, 2, 1, 0, 2, 1, 0, 1, 2], Array(30).fill(0)]) {
    const lies = m.piled(sizes), boat = m.boatBox;
    assert.deepEqual(m.loading(sizes, 0).map(({ hop, ...b }) => b), lies.map(({ i, ...b }) => b)); assert.equal(m.loading(sizes, 0).length, lies.length);
    const mid = m.loading(sizes, m.hopGap * 1.5); for (let i = 1; i < mid.length; i++) assert.ok(mid[i].hop >= mid[i - 1].hop);
    const aboard = m.loading(sizes, 1e6);
    for (const b of aboard) assert.ok(b.x > boat.x + 18 && right(b) < boat.x + boat.w - 18 && b.y > 205 && b.y + b.h < 247, JSON.stringify(b));
    assert.equal(new Set(aboard.map(b => `${b.x + b.w / 2} ${b.y + b.h}`)).size, aboard.length, "every box has an own place");
  }
});
test("a box packed while the boat is loading never breaks the pile", () => {
  assert.equal(m.falling([0, 0, 0], 4, 0.5).length, 3); assert.deepEqual(m.falling([], 2, 0.5), []);
});
test("the boat turns around picture by picture, sails out front first and comes back front first", () => {
  const start = m.voyage(0, 1).wait, at = t => m.voyage(start + t, 1), out = m.turnTime + m.outTime + m.awayTime;
  assert.equal(m.voyage(start - 1, 1).way, 1); assert.equal(at(m.turnTime).way, -1); assert.equal(at(out - 1).way, -1); assert.equal(at(out).way, 1);
  const n = m.turnTime / m.turnStep, turn = Array.from({ length: n }, (_, i) => at(i * m.turnStep));
  assert.deepEqual(turn.map(v => v.frame), turn.map((_, i) => i)); assert.equal(at(m.turnTime - 1).frame, n - 1); assert.equal(at(m.turnStep + 10).wait, m.turnStep - 10);
  for (let i = 1; i < n; i++) assert.ok(turn[i].way < turn[i - 1].way); assert.equal(turn[n - 1].way, -1); assert.ok(Math.abs(turn[7].way) < 1e-9);
});
test("the boat sails at a steady, slow speed, with a soft start and a soft stop", () => {
  const start = m.voyage(0, 1).wait + m.turnTime, steps = from => Array.from({ length: m.outTime / m.glideStep }, (_, i) => m.voyage(start + from + i * m.glideStep, 1).out);
  const out = [0, ...steps(0)], back = [1, ...steps(m.outTime + m.awayTime)], moves = out.slice(1).map((v, i) => v - out[i]);
  assert.equal(out.at(-1), 1); assert.equal(back.at(-1), 0); out.forEach((v, i) => assert.ok(Math.abs(v - back[back.length - 1 - i]) < 1e-9));
  assert.ok(moves.every(v => v > 0)); assert.ok(moves[0] < moves.at(-1) / 4); assert.ok(Math.max(...moves) < 1.25 / moves.length, "never much faster than on average");
  assert.equal(m.voyage(start + m.outTime + 1, 1).out, 1); assert.equal(m.voyage(0, 1).out, 0); assert.ok(m.outTime >= 14000 && m.backTime === m.outTime);
});
test("everyone on board turns with the boat and never leaves it", () => {
  const mid = m.boatBox.x + m.boatBox.w / 2;
  for (const x of [mid - 45, mid, mid + 45]) {
    assert.deepEqual([m.swing(x, 1).x, m.swing(x, 1).y].map(Math.abs), [0, 0]); assert.equal(x + m.swing(x, -1).x, 2 * mid - x); assert.equal(Math.abs(m.swing(x, -1).y), 0); assert.equal(x + m.swing(x, 0).x, mid);
  }
  assert.ok(m.swing(mid + 45, 0).y > m.swing(mid - 45, 0).y, "seen from behind, the stern is nearer");
});
test("the pictures of the trip fit the boat", { skip: !!process.env.MODEL }, () => {
  const w = m.boatBox.w * 2, h = m.boatBox.h * 2, wide = w * m.cell, dot = (p, n, x, y) => p.px.subarray((y * p.w + n * wide + x) * 4, (y * p.w + n * wide + x) * 4 + 4);
  for (const f of m.boatActs.filter(f => m.reel(f) && f.startsWith("boat-"))) { const p = opened(m.strip(f)); assert.deepEqual([p.w, p.h], [wide * m.reel(f).length, h], f); }
  const sail = opened("boat-sail-strip.png"), away = opened("boat-sail-away-strip.png"), turn = opened("boat-turn-strip.png"), hides = opened("boat-turn-front-strip.png");
  const near = opened("boat-side-front.png"), back = opened("boat-side-front-away.png"), all = m.reel("boat-turn.webp").length;
  for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 2) {
    for (let n = 0; n < 8; n++) assert.ok(dot(sail, n, x, y).equals(dot(away, n, w - 2 - x, y)), "turned around on the way out");
    assert.ok(dot(near, 0, x, y).equals(dot(back, 0, w - 2 - x, y)));
    if (dot(near, 0, x, y)[3] && y < 124 && x < 240) for (let n = 0; n < 8; n++) assert.ok(dot(near, 0, x, y).equals(dot(sail, n, x, y)), `the near side never jumps ${x} ${y}`);
    for (let n = 0; n < all; n++) if (dot(hides, n, x, y)[3]) assert.ok(dot(hides, n, x, y).equals(dot(turn, n, x, y)), "what hides the crew is part of the boat");
  }
  const width = n => { let lo = w, hi = 0; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (dot(turn, n, x, y)[3] === 255) { lo = Math.min(lo, x); hi = Math.max(hi, x); } return hi - lo; };
  assert.ok(width(7) < width(0) / 2 && width(7) < width(14) / 2, "in the middle of the turn it is seen from behind");
});
test("while the boat sails the crew looks ahead, and after docking it sits as before", () => {
  const start = m.voyage(0, 1).wait, at = t => m.voyage(start + t, 1), back = m.turnTime + m.outTime + m.awayTime, dock = back + m.backTime;
  assert.equal(m.voyage(0, 1).gaze, null); assert.equal(at(m.turnTime).gaze, 4); assert.equal(at(back - 1).gaze, 4); assert.equal(at(back).gaze, 0); assert.equal(at(dock - 1).gaze, 0);
  const seen = []; for (let t = 0; t < m.turnTime; t += m.turnStep) if (seen.at(-1) !== at(t).gaze) seen.push(at(t).gaze);
  assert.deepEqual(seen, [0, 1, 2, 3, 4]);
  const dockings = [0, 1, 2, 3].map(k => at(dock + k * m.settleStep)); assert.ok(dockings.every(v => v.phase === "settle" && v.way === 1 && v.out === undefined));
  assert.deepEqual(dockings.map(v => v.frame), [19, 20, 21, 22]); assert.equal(dockings[0].gaze, 0); assert.equal(dockings[3].gaze, null); assert.equal(at(dock + 4 * m.settleStep), null);
  assert.equal(m.reel("boat-turn.webp").length, 23);
});
test("every pirate has five views for the boat, left and right are each other's mirror", { skip: !!process.env.MODEL }, () => {
  for (const who of everyone) {
    const { file, box } = m.views(who), p = opened(m.strip(file)), w = box[2] * 4, wide = w * m.cell; assert.deepEqual([p.w, p.h], [wide * 5, box[3] * 4], who); assert.ok(m.boatActs.includes(file));
    const row = (n, y) => Array.from({ length: box[2] }, (_, x) => p.px[((y * 4 + 1) * p.w + n * wide + x * 4 + 1) * 4 + 3] > 0), span = n => { let lo = 99, hi = 0, low = 0; for (let y = 0; y < 64; y++) row(n, y).forEach((on, x) => { if (on) { lo = Math.min(lo, x); hi = Math.max(hi, x); low = y; } }); return [hi - lo, low]; };
    assert.deepEqual(span(0), span(4), who); assert.deepEqual(span(1), span(3), who); for (let n = 0; n < 5; n++) assert.ok(Math.abs(span(n)[1] - m.members[who].anchor[1]) <= 2, who + " stands on the same floor");
  }
});
test("ships on the right look to the left, with their captain and crew", () => {
  const right = { x: 560, y: 60, size: 0.8 }, left = { ...right, x: -600 }, a = m.farBerth(right), b = m.farBerth(left), wide = m.farShip.w * right.size, mirror = (p, q, w = 0) => assert.ok(Math.abs((p - right.x) - (wide - (q - left.x) - w)) < 1e-9);
  assert.equal(a.left, true); assert.equal(b.left, false); assert.ok(!m.bigBerth.left);
  for (const name of ["far", "wake"]) { const p = m.onShip(a, m.parts[name]), q = m.onShip(b, m.parts[name]); mirror(p.x, q.x, q.w); assert.deepEqual([p.y, p.w, p.h], [q.y, q.w, q.h]); }
  mirror(m.captainAt(a).x, m.captainAt(b).x); const p = m.captainBox(one, m.captainAt(a)), q = m.captainBox(one, m.captainAt(b)); mirror(p.x, q.x, q.w);
  assert.equal(m.shipCaptain({ ...a, sail: "red" }, "working"), "left-far-red-maren-watch.webp"); assert.equal(m.shipCaptain({ ...b, sail: "red" }, "working"), "far-red-maren-watch.webp");
  assert.equal(m.facing(a, "far-red.png"), "left-far-red.png"); assert.equal(m.facing(b, "far-red.png"), "far-red.png");
  const resting = everyone.slice(0, 3).map((who, i) => ({ who, address: "a" + i, status: "idle" })), crew = port => m.farCrew([{ port, resting, slot: 0 }], one);
  crew(right).forEach((p, i) => {
    const q = crew(left)[i]; assert.ok(p.left && !q.left); mirror(p.x, q.x, q.w);
    const own = m.pose(p, m.look(p.agent.who, p.place, true).box), other = m.pose(q, m.look(q.agent.who, q.place).box); mirror(own.x, other.x, other.w);
  });
});
test("every picture that looks to the left is the other one turned around", { skip: !!process.env.MODEL }, () => {
  const files = [...m.sails.flatMap(s => [`far-${s}.png`, ...["working", "blocked", "error"].map(mood => m.shipCaptain({ k: 0.4, sail: s }, mood))]), "far-front.png", ...everyone.flatMap(who => [`${who}.png`, m.acts[who].rest.file])];
  for (const f of files) {
    const n = m.reel(f)?.length ?? 1, p = opened(m.strip(f)), q = opened(m.strip("left-" + f)), cell = p.w / n, w = n > 1 ? cell / m.cell : cell; assert.deepEqual([p.w, p.h], [q.w, q.h], f);
    for (const k of new Set([0, n >> 1, n - 1])) for (let y = 3; y < p.h; y += 11) for (let x = 0; x < w; x += 3)
      assert.ok(p.px.subarray((y * p.w + k * cell + x) * 4, (y * p.w + k * cell + x) * 4 + 4).equals(q.px.subarray((y * p.w + k * cell + w - 1 - x) * 4, (y * p.w + k * cell + w - x) * 4)), `${f} ${k}`);
  }
});
