// Scene coordinates are pixels of the harbor, with 0 near the left end of the long pier. The ship lies left of 0.
export const scene = { left: -320, width: 832, height: 288 };
// harbor.png goes past the scene on every side. ship-front.png is the rail and the crow's nest, in front of the crew on board.
export const picture = { x: -803, y: -110, w: 1800, h: 508 };
export const shipFront = { x: -300, y: 40, w: 276, h: 206 };
// The crew's ship, down to the waterline: below it nothing is drawn, so it can go under. shipWater is its reflection and the rope.
export const shipDeck = { x: -320, y: 0, w: 380, h: 246 };
export const shipWater = { x: -320, y: 140, w: 380, h: 148 };
// The near side of the small boat: it hides the legs, so the pirates sit.
export const boatFront = { x: 376, y: 204, w: 136, h: 72 };
// The boat's edge curves up at both ends. Everyone sits with the same share of their height below it.
const boatEdge = x => 243 - 0.0024 * (x - 455) ** 2;
const belowEdge = 0.28;
const maxShown = 6;
// How many a place shows: one per seat, or six where nobody has an own seat.
export const capacity = ({ seats }) => seats ? seats.front.length + seats.back.length : maxShown;
export const sprite = { w: 64, h: 64, anchor: [27, 61] };
// anchor: the point between the feet. size: how tall next to the others.
export const members = {
  tobb: { name: "Tobb", anchor: [31, 61], size: 1 },
  isolde: { name: "Isolde", anchor: [31, 62], size: 1 },
  brine: { name: "Sister Brine", anchor: [28, 62], size: 1 },
  ladle: { name: "Old Ladle", anchor: [30, 61], size: 1 },
  nix: { name: "Nix", anchor: [33, 61], size: 0.8 },
  hodd: { name: "Hodd", anchor: [31, 62], size: 1 },
};
// What each pirate does, by place. box: x, y, width and height of the picture, in pixels of the 64x64 sprite: raised arms and tools stick out.
export const acts = {
  tobb: { work: { file: "tobb-fire.webp", box: [0, 0, 80, 64] }, call: { file: "tobb-call.webp", box: [4, -24, 64, 88] }, rest: { file: "tobb-rest.webp", box: [8, 0, 52, 64] } },
  isolde: { work: { file: "isolde-work.webp", box: [12, -24, 56, 88] }, call: { file: "isolde-call.webp", box: [8, -24, 48, 88] }, rest: { file: "isolde-rest.webp", box: [8, -4, 44, 68] } },
  brine: { work: { file: "brine-work.webp", box: [0, -28, 88, 96] }, call: { file: "brine-call.webp", box: [4, -24, 60, 88] }, rest: { file: "brine-rest.webp", box: [4, 0, 60, 64] } },
  ladle: { work: { file: "ladle-work.webp", box: [0, -12, 72, 76] }, call: { file: "ladle-call.webp", box: [0, -24, 76, 88] }, rest: { file: "ladle-rest.webp", box: [0, -8, 64, 72] } },
  nix: { work: { file: "nix-scrub.webp", box: [0, 0, 80, 64] }, call: { file: "nix-call.webp", box: [8, -24, 48, 88] }, rest: { file: "nix-rest.webp", box: [12, -4, 44, 68] } },
  hodd: { work: { file: "hodd-work.webp", box: [4, -8, 72, 76] }, call: { file: "hodd-call.webp", box: [8, -24, 44, 88] }, rest: { file: "hodd-rest.webp", box: [4, 0, 48, 64] } },
};
const doing = { pier: "work", tower: "call" };
export function look(who, place) {
  return (place && acts[who]?.[doing[place] ?? "rest"]) || { file: `${who}.png`, box: [0, 0, sprite.w, sprite.h] };
}
// Where the picture goes when the sprite's box is b.
export function pose(b, [x, y, w, h]) {
  const kx = b.w / sprite.w, ky = b.h / sprite.h;
  return { x: b.x + x * kx, y: b.y + y * ky, w: w * kx, h: h * ky };
}
// On a sidebar card: the same as in the harbor.
export const portrait = (who, status) => look(who, Object.keys(places).find(name => places[name].states.includes(status)));
// What sticks out above makes everyone smaller, so it stays on the card. The feet stay on the same line.
export function cardBox(size, box) {
  const small = size * sprite.h / (sprite.h - Math.min(0, box[1]));
  return pose({ x: 0, y: size - small, w: small, h: small }, box);
}
// The captain of the near ship stands on the small pier beside it. The others stay on board, at the front.
export const captainSpot = { x: -20, foot: 226, size: 0.85 };
export const captainDeck = { x: -84, foot: 170, size: 0.85 };
export const arch = { x: 408, y: 44, w: 64, h: 104 };
// x, y and glow size. The last three hang on the crew's ship, left of the scene.
// Hodd packs every finished task into a box at the right end of the pier. The box is as big as the work was long.
export const pile = { x: 322, y: 164, w: 54, h: 64 };
const boxArt = { w: 26, h: 20 }, boxSizes = [0.6, 0.8, 1], longer = [2 * 60000, 10 * 60000];
export const dropTime = 600;

export const boxSize = spent => longer.filter(limit => spent >= limit).length;

// Where the boxes lie, in drawing order. Six make two stacks with the biggest at the bottom, three lie in front. After that a new box covers the oldest one in front.
export function piled(sizes) {
  const stacks = [336, 361].map((x, k) => {
    let foot = 220;
    return sizes.slice(0, 6).map((size, i) => ({ size, i })).filter(({ i }) => i % 2 === k).sort((a, b) => b.size - a.size || a.i - b.i).map(({ size, i }) => {
      const lies = boxAt(i, x, foot, boxSizes[size]);
      foot -= 18 * boxSizes[size];
      return lies;
    });
  });
  const front = sizes.map((size, i) => boxAt(i, [335, 349, 363][i % 3], 227, boxSizes[size])).slice(6).slice(-3);
  return [...stacks.flat(), ...front];
}
const boxAt = (i, x, foot, size) => ({ i, x: x - boxArt.w * size / 2, y: foot - boxArt.h * size, w: boxArt.w * size, h: boxArt.h * size });

// How far above its place a new box still is, from 1 to 0.
export const dropping = elapsed => 1 - Math.min(1, Math.max(0, elapsed / dropTime)) ** 2;

// The pile while its last boxes fall: the others lie as before until they land. late: from dropping.
export function falling(sizes, fresh, late) {
  if (!late) return piled(sizes);
  const old = sizes.length - fresh;
  return [...piled(sizes.slice(0, old)), ...piled(sizes).filter(b => b.i >= old).map(b => ({ ...b, y: b.y - 60 * late }))];
}

// A day starts at five in the morning, so a late night still counts as the same day.
export function dayOf(time) {
  const date = new Date(time);
  date.setHours(date.getHours() - 5);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

// One box for every tab whose agent stopped working without needing the person. Helpers do not count.
// work: since when each agent works, and how long it worked before it had to wait. A box holds its size, its workspace and that workspace's name.
export function pack(saved, work, crew, now, today) {
  const next = new Map(), fresh = [];
  for (const a of crew) {
    const was = work.get(a.address), busy = was && was.since !== null;
    const spent = (was?.spent ?? 0) + (busy ? Math.max(0, Math.max(was.since, a.status === "working" ? now : a.since ?? now) - was.since) : 0);
    if (a.status === "working") next.set(a.address, busy ? was : { since: a.since ?? now, spent });
    else if (a.status === "blocked" || a.status === "error") { if (was) next.set(a.address, { since: null, spent }); }
    else if (busy && a.pane) fresh.push([boxSize(spent), a.home, a.space]);
  }
  const boxes = saved?.day === today && Array.isArray(saved.boxes) ? saved.boxes.filter(b => Array.isArray(b) && b[0] in boxSizes) : [];
  return { work: next, boxes: [...boxes, ...fresh], fresh: fresh.length };
}

// What the pile says under the pointer. A workspace that is gone keeps its boxes and its name.
export function boxNews(boxes, spaces) {
  const each = new Map();
  for (const [, id, name] of boxes) each.set(id, { name, count: (each.get(id)?.count ?? 0) + 1 });
  const parts = [...each].map(([id, { name, count }]) => {
    const space = spaces.find(s => s.id === id);
    return { count, text: `${space?.name ?? name ?? "no workspace"} ${count}${space || id === null ? "" : " (closed)"}` };
  }).sort((a, b) => b.count - a.count);
  return [`${boxes.length} ${boxes.length === 1 ? "task" : "tasks"} finished today`, ...parts.map(p => p.text)].join(" \u00b7 ");
}

export const lamps = [[40, 163, 24], [97, 172, 24], [163, 172, 24], [262, 172, 24], [356, 170, 24], [-282, 188, 22], [-98, 152, 22], [-28, 146, 22]];

// states: first one stands in front. solo: where one agent stands. Groups spread over span around cx.
// seats: everyone has a fixed spot, so nobody moves when others come or go.
// quiet: no name tags, the name shows on hover. names: how far left and right their names may reach. size: the most that fits under the boat's roof.
// front and back hold x, foot and name line for each member, in the order of members. step: how far neighbours stand apart.
export const places = {
  pier: { states: ["working"], seats: { step: 52, size: 0.8, names: [-26, 392],
    front: [[44, 224, 0], [98, 224, 1], [150, 224, 0], [202, 224, 1], [254, 224, 0], [306, 224, 1]],
    back: [[72, 215, 2], [124, 215, 3], [176, 215, 2], [228, 215, 3], [280, 215, 2], [330, 215, 3]] }, cx: 176, foot: 224, span: 312 },
  tower: { states: ["blocked", "error"], solo: 392, cx: 434, foot: 153, span: 147, labels: 2 },
  boat: { states: ["done"], solo: 440, cx: 445, foot: 252, sit: true, span: 120, size: 0.6 },
  ship: { states: ["idle"], quiet: true, seats: { size: 0.72,
    front: [[-128, 188], [-168, 217], [-238, 209], [-276, 209], [-187, 62], [-204, 213]],
    back: [[-284, 205], [-152, 198], [-200, 219], [-248, 203], [-106, 172], [-224, 204]] }, cx: -170, foot: 244, span: 230 },
};
export const labels = { working: "Working", blocked: "Needs you", error: "Error", done: "Done", idle: "Idle" };

const known = status => Object.hasOwn(labels, status);

// Agents of every space, plus the live helpers they started.
export function collect(agents, terminals, spaces = []) {
  const tabsById = new Map(spaces.flatMap(s => s.tabs).map(tab => [tab.id, tab]));
  const raw = new Map(terminals.map(t => [t.address, t]));
  const crew = new Map();
  for (const a of agents) {
    const t = raw.get(a.address);
    if (t?.state && t.state !== "live") continue;
    const status = t?.status === "error" ? "error" : a.status;
    if (known(status)) crew.set(a.address, member(a.address, a.pane ?? null, status, a.since, nameOf(a, t, tabsById.get(a.tab)), a.space, spaces, !!a.focused));
  }
  const roots = new Map(agents.map(a => [a.address, a]));
  for (const t of terminals) {
    if (roots.has(t.address) || t.state !== "live" || !known(t.status)) continue;
    const starter = starterOf(t, raw, roots);
    if (starter) crew.set(t.address, member(t.address, null, t.status, null, nameOf(null, t), starter.space, spaces));
  }
  return [...crew.values()].sort((a, b) => a.address.localeCompare(b.address, "en", { numeric: true }));
}

// Only agents of other spaces carry the space name, and they fade unless they need the person.
function member(address, pane, status, since, name, spaceId, spaces, focused = false) {
  const space = spaces.find(s => s.id === spaceId);
  const away = !!space && !space.active && spaces.some(s => s.active);
  return {
    address, pane, status, name, away, focused, home: space?.id ?? null, space: space?.name ?? null, since: since ?? null,
    label: away ? `${name} · ${space.name}` : name,
    faded: away && status !== "blocked" && status !== "error",
  };
}

function starterOf(terminal, raw, roots) {
  const seen = new Set();
  for (let at = terminal.parent; at && !seen.has(at); at = raw.get(at)?.parent) {
    if (roots.has(at)) return roots.get(at);
    seen.add(at);
  }
  return null;
}

// A title that says what the agent is doing, or "" when it is only a path, host or program name.
function telling(agent) {
  const raw = (agent?.title ?? "").replace(/^[^\p{L}\p{N}\p{Ps}~/]+/u, "").trim();
  if (/^[~/]/.test(raw) || raw.includes("@")) return "";
  const same = [agent?.program?.name, agent?.program?.key, agent?.app, agent?.address];
  return same.some(s => s?.toLowerCase() === raw.toLowerCase()) ? "" : raw;
}

function nameOf(agent, terminal, tab) {
  return agent?.pane_name || (tab?.named && tab.name) || telling(agent) || terminal?.name || agent?.program?.name || terminal?.program?.name || agent?.app || "Agent";
}

const remembered = 200;

// Gives everyone a member. A pane keeps the one it had; a newcomer gets the least used.
// Helpers come last, so they never take a name or a member from a real tab.
// saved maps pane to member, and comes back with the newcomers added.
export function cast(crew, saved = {}) {
  const used = Object.fromEntries(Object.keys(members).map(k => [k, 0]));
  const chosen = new Map();
  for (const a of crew) {
    const had = a.pane && Object.hasOwn(saved, a.pane) ? saved[a.pane] : null;
    if (Object.hasOwn(members, had ?? "")) { chosen.set(a, had); used[had]++; }
  }
  const next = { ...saved };
  const tabsFirst = [...crew.filter(a => a.pane), ...crew.filter(a => !a.pane)];
  for (const a of tabsFirst) {
    if (chosen.has(a)) continue;
    const pick = Object.keys(used).reduce((best, k) => used[k] < used[best] ? k : best);
    used[pick]++;
    chosen.set(a, pick);
    if (a.pane) { delete next[a.pane]; next[a.pane] = pick; }
  }
  const seen = {}, names = new Map();
  for (const a of tabsFirst) {
    const who = chosen.get(a), nth = seen[who] = (seen[who] ?? 0) + 1;
    names.set(a, nth > 1 ? `${members[who].name} ${nth}` : members[who].name);
  }
  const named = crew.map(a => ({ ...a, who: chosen.get(a), whoName: names.get(a) }));
  return { crew: named, saved: Object.fromEntries(Object.entries(next).slice(-remembered)) };
}

const oldestFirst = (a, b) => (a.since ?? Infinity) - (b.since ?? Infinity) || 0;

// What Captain Maren shows for the whole crew, and where a click on Maren goes.
export function captain(crew) {
  const of = status => crew.filter(a => a.status === status);
  for (const status of ["blocked", "error"]) {
    const waiting = of(status).sort(oldestFirst);
    if (waiting.length) return { mood: status, target: waiting[0] };
  }
  const finished = of("done").sort((a, b) => (b.since ?? -Infinity) - (a.since ?? -Infinity) || 0);
  return { mood: of("working").length ? "working" : "resting", target: finished[0] ?? null };
}

// The whole scene, centred in the block.
export function fit(width, height) {
  const scale = Math.min(width / scene.width, height / scene.height);
  return { scale, x: (width - scene.width * scale) / 2 - scene.left * scale, y: (height - scene.height * scale) / 2 };
}

// A scene rectangle in block pixels.
export function place(frame, { x, y, w, h }) {
  return { x: frame.x + x * frame.scale, y: frame.y + y * frame.scale, w: w * frame.scale, h: h * frame.scale };
}

// Sprite box for someone whose feet stand at x, foot.
export function stand(frame, x, foot, size = 1, anchor = sprite.anchor) {
  return place(frame, { x: x - anchor[0] * size, y: foot - anchor[1] * size, w: sprite.w * size, h: sprite.h * size });
}

// Who shows first in a full place: state order, then this space, then the longest waiting.
function order(states) {
  return (a, b) => states.indexOf(a.status) - states.indexOf(b.status) || a.away - b.away || oldestFirst(a, b);
}

// Each member's own spot in front. A twin stands behind, beside it, or in the next free gap.
function seated(shown, { size, front, back }) {
  const order = Object.keys(members), inFront = new Set(), behind = new Set();
  return shown.map(agent => {
    const own = Math.max(0, order.indexOf(agent.who));
    const ahead = !inFront.has(own) || behind.size === back.length, taken = ahead ? inFront : behind;
    const seat = back.map((_, i) => (own + i) % back.length).find(i => !taken.has(i)) ?? own;
    taken.add(seat);
    const [x, foot, line] = (ahead ? front : back)[seat];
    return { agent, x, foot, line, depth: ahead ? 1 : 0, size: ahead ? size : size * 0.8 };
  });
}

// Sprite boxes in block pixels, back row first, and how many agents did not fit.
export function arrange(crew, frame) {
  const placed = [], extra = {};
  for (const [name, p] of Object.entries(places)) {
    const all = crew.filter(a => p.states.includes(a.status) && !(name === "ship" && a.away)).sort(order(p.states));
    const shown = all.slice(0, capacity(p)), n = shown.length;
    extra[name] = all.length - n;
    if (p.seats) {
      for (const { agent, x, foot, size, line, depth } of seated(shown, p.seats)) {
        const who = members[agent.who] ?? { anchor: sprite.anchor, size: 1 };
        placed.push({ agent, place: name, line, depth, centre: frame.x + x * frame.scale, foot: frame.y + foot * frame.scale, ...stand(frame, x, foot, size * who.size, who.anchor) });
      }
      continue;
    }
    const size = Math.min(p.size ?? 1, n === 1 ? 1 : n <= 3 ? 0.7 : 0.55);
    const perRow = n === 4 ? 4 : 3;
    const step = n === 4 ? p.span / 4 : (p.span / 3) * (n <= 3 ? 1 : 0.8);
    shown.forEach((agent, i) => {
      const row = Math.floor(i / perRow), inRow = Math.min(perRow, n - row * perRow);
      const stagger = n <= 4 ? 0 : row ? -step / 4 : step / 4;
      const x = n === 1 ? p.solo : p.cx + ((i % perRow) - (inRow - 1) / 2) * step + stagger;
      const who = members[agent.who] ?? { anchor: sprite.anchor, size: 1 };
      const foot = p.sit ? boatEdge(x) + sprite.h * size * who.size * belowEdge - row * 5 : p.foot - row * 9;
      placed.push({ agent, place: name, depth: 1, crowded: n > 3, room: step * frame.scale, foot: frame.y + foot * frame.scale, ...stand(frame, x, foot, size * who.size, who.anchor) });
    });
  }
  placed.sort((a, b) => a.depth - b.depth || a.foot - b.foot);
  return { placed, extra };
}

const line = 17;

// Room a name needs at text size 11, a little more than it really takes.
const wide = name => [...(name ?? "")].reduce((sum, c) => sum + (c < "\u0250" ? 7 : 12), 14);

// Names of one line, left to right. Each is sure of its slot, and a long one also takes the free room beside it.
function spread(row, slot, left, right) {
  const boxes = row.map(q => {
    const w = Math.min(slot, wide(q.agent.label));
    return { q, x: q.centre - w / 2, w };
  });
  boxes.forEach((b, i) => {
    const from = i ? boxes[i - 1].x + boxes[i - 1].w + 4 : left, to = i + 1 < boxes.length ? boxes[i + 1].x - 4 : right;
    const w = Math.min(220, wide(b.q.agent.label), to - from);
    if (w <= b.w) return;
    b.x = Math.max(from, Math.min(to - w, b.q.centre - w / 2));
    b.w = w;
  });
  return boxes;
}

// Name tags: one under each agent when there is room, else one list per place.
// Two and more on the boat are listed beside it, over the sea.
// The tower names only the most urgent ones and counts the others, so the list never reaches the boat. extra: agents that arrange left out.
export function tags(placed, frame, width, height, extra = {}) {
  if (frame.scale < 0.6) return [];
  const result = [];
  for (const [name, p] of Object.entries(places)) {
    if (p.quiet) continue;
    const group = placed.filter(q => q.place === name).sort((a, b) => a.x - b.x);
    if (!group.length) continue;
    const foot = Math.max(...group.map(q => q.foot));
    if (p.seats) {
      // Neighbours use different lines, so each name can be two spots wide.
      const used = [...new Set(group.map(q => q.line))].sort(), w = Math.min(220, p.seats.step * 2 * frame.scale - 4);
      const top = Math.min(frame.y + p.foot * frame.scale + 3, height - used.length * line - 2);
      const left = Math.max(2, frame.x + p.seats.names[0] * frame.scale), right = Math.min(width - 2, frame.x + p.seats.names[1] * frame.scale);
      used.forEach((l, i) => {
        const row = group.filter(q => q.line === l).sort((a, b) => a.centre - b.centre);
        for (const b of spread(row, w, left, right)) result.push({ agents: [b.q.agent], width: b.w, x: b.x, y: top + i * line });
      });
      continue;
    }
    if (p.labels && group.length > p.labels) {
      const first = group.map(q => q.agent).sort(order(p.states)).slice(0, p.labels);
      result.push({
        agents: first, more: group.length - first.length + (extra[name] ?? 0), width: 180, x: frame.x + p.cx * frame.scale - 90,
        y: Math.min(foot + 3, height - first.length * line - 2),
      });
      continue;
    }
    // The boat's list starts where the names under the tower end.
    const x = Math.max(frame.x + (scene.left + scene.width) * frame.scale + 6, ...result.filter(r => places.tower.states.includes(r.agents[0].status)).map(r => r.x + r.width + 4)), room = Math.min(200, width - x - 6), h = group.length * line;
    if (group[0].crowded && room < 110) continue;
    if (group[0].crowded || (p.sit && group.length > 1 && room >= 110)) {
      result.push({
        agents: group.map(q => q.agent), width: room, x,
        y: Math.max(2, height - h - 2),
      });
      continue;
    }
    const add = (members, centre, w) => result.push({
      agents: members.map(q => q.agent), width: w, x: centre - w / 2,
      y: Math.min(foot + 3, height - members.length * line - 2),
    });
    if (group.length > 1 && group[0].room >= 90) for (const q of group) add([q], q.x + q.w / 2, q.room);
    else add(group, group.length === 1 ? group[0].x + group[0].w / 2 : frame.x + p.cx * frame.scale, 180);
  }
  return result;
}

const captainArt = { w: 80, h: 88, anchor: [33, 84] };

// Shouts with a coral or violet lantern while someone needs the person, else keeps watch.
export function captainLook(mood) {
  return mood === "blocked" || mood === "error" ? `maren-shout-${mood}.webp` : "maren-watch.webp";
}

// The same pictures with a lighter coat: the sidebar card is as dark as the coat.
export const captainCard = (mood, sail = "grey") => `card-${sail === "grey" ? "" : sail + "-"}${captainLook(mood)}`;

// The captain's picture is larger than a crew sprite: it has room for the hat and the raised staff.
export function captainBox(frame, { x, foot, size } = captainSpot) {
  return place(frame, { x: x - captainArt.anchor[0] * size, y: foot - captainArt.anchor[1] * size, w: captainArt.w * size, h: captainArt.h * size });
}

const urgency = ["blocked", "error", "working", "done", "idle"];

// The sidebar: every workspace with its own crew, what needs the person first. Ships that call come before the others, which keep their order.
export function decks(crew, spaces) {
  const of = id => crew.filter(a => a.home === id).sort(order(urgency));
  const calls = ship => ship.members.some(a => a.status === "blocked" || a.status === "error");
  const ships = spaces.map(({ id, name, active }) => ({ id, name, active, members: of(id) }));
  const lost = of(null);
  return [...ships.filter(calls), ...ships.filter(s => !calls(s)), ...lost.length ? [{ id: null, name: null, active: false, members: lost }] : []];
}

// One line about a crew for the captain's card.
export function report(crew) {
  const count = (...states) => crew.filter(a => states.includes(a.status)).length;
  const needs = count("blocked", "error");
  if (needs) return `${needs} ${needs === 1 ? "needs" : "need"} you`;
  const working = count("working"), done = count("done"), news = [];
  if (working) news.push(`${working} working`);
  if (done) news.push(`${done} new ${done === 1 ? "result" : "results"}`);
  return news.join(" \u00b7 ") || (crew.length ? "All resting" : "Waiting for a crew");
}

// What stats.pl printed, or null when it is not what we expect.
export function readStats(text) {
  try {
    const s = JSON.parse(text);
    return typeof s.model === "string" && ["prompts", "written", "fresh", "cached", "context", "shortened"].every(k => Number.isFinite(s[k])) ? s : null;
  } catch { return null; }
}

// "claude-opus-5-5" is "Opus 5.5". Names in another shape stay as they are.
export function modelName(id) {
  const [, kind, major, minor] = /claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(id) ?? [];
  return kind ? `${kind[0].toUpperCase()}${kind.slice(1)} ${major}${minor ? "." + minor : ""}` : id;
}

export function amount(n) {
  if (n < 1000) return String(n);
  if (n < 999500) return `${Math.round(n / 1000)}k`;
  return n < 9.95e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1e6)}M`;
}

// Level n starts at n * n thousand written tokens, so each level takes longer than the last.
const levelStart = level => level === 1 ? 0 : level * level * 1000;

// The game numbers of one chat. Stamina is the room left before the size at which this chat was last shortened; null when it never was.
export function sheet({ written, context, shortened }) {
  const level = Math.max(1, Math.floor(Math.sqrt(written / 1000))), from = levelStart(level), next = levelStart(level + 1);
  const left = Math.max(0, shortened - context), share = shortened ? left / shortened : 0;
  return {
    level, toNext: next - written, xp: (written - from) / (next - from),
    stamina: shortened ? { left, share, mood: share > 0.5 ? "fresh" : share > 0.25 ? "tired" : "spent" } : null,
  };
}

// How many of a bar's ten blocks are lit: none only when empty, all only when full.
export const blocks = share => share <= 0 ? 0 : share >= 1 ? 10 : Math.max(1, Math.floor(share * 10));

// Who a pirate is on the character sheet. color is a name from the theme.
export const roles = {
  tobb: { job: "Gunner", color: "ansi9", line: "Shakes the bells loose from the mud." },
  isolde: { job: "Navigator", color: "ansi6", line: "Remembers where every bell sank." },
  brine: { job: "Bell smith", color: "ansi13", line: "Hammers broken bells back into shape." },
  ladle: { job: "Cook", color: "ansi10", line: "Cooks for a crew that cannot eat." },
  nix: { job: "Cabin kid", color: "ansi12", line: "Still looking for the small bell from home." },
  hodd: { job: "Porter", color: "ansi11", line: "Carries every bell off the pier." },
};

export function age(ms) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
}

// Moving through mist. Each step holds the opacity to fade to: old and from at the old place, fresh and to at the new one.
export const mist = [
  { at: 0, old: 1, from: 0, fresh: 0, to: 0 },
  { at: 40, old: 0, from: 0.95, fresh: 0, to: 0 },
  { at: 480, old: 0, from: 0, fresh: 1, to: 0.95 },
  { at: 930, old: 0, from: 0, fresh: 1, to: 0 },
];
export const mistEnd = 1350;

export function mistAt(elapsed) {
  return elapsed >= mistEnd ? null : mist.findLast(step => step.at <= Math.max(0, elapsed));
}

// On a ship, near or far: changing the workspace moves the ships, not the crew.
export const atHome = place => place === "ship" || place.startsWith("far-");

// Who is on the way. before maps address to last time's sprite box, moves maps address to { from, at }.
// Someone still vanishing who changes place again goes straight to the newest one.
export function track(before, placed, moves, now) {
  const next = new Map();
  for (const p of placed) {
    const id = p.agent.address, was = before.get(id), going = moves.get(id);
    const step = going && mistAt(now - going.at);
    if (was && was.place !== p.place && !(atHome(was.place) && atHome(p.place))) {
      if (step && !step.fresh) { if (going.from.place !== p.place) next.set(id, going); }
      else next.set(id, { from: was, at: now });
    } else if (step) next.set(id, going);
  }
  return next;
}

// Going home to the sea. down: how far the pirate has slid through the floor, show: how visible, water: ripple and bubbles, rise: how far the bubbles went up.
export const sinking = [
  { at: 0, down: 0, show: 1, water: 0, rise: 0 },
  { at: 40, down: 1, show: 0.9, water: 0.9, rise: 0 },
  { at: 750, down: 1, show: 0.5, water: 0.9, rise: 1 },
  { at: 1500, down: 1, show: 0, water: 0, rise: 1 },
];
export const sinkEnd = 2400;

export function sinkAt(elapsed) {
  return elapsed >= sinkEnd ? null : sinking.findLast(step => step.at <= Math.max(0, elapsed));
}

// Who is sinking: everyone drawn last time whose agent is gone now. Someone who only gave up a spot in a full place is not gone.
export function lost(before, crew, sinks, now) {
  const here = new Set(crew.map(a => a.address)), next = new Map();
  for (const [id, sink] of sinks) if (!here.has(id) && sinkAt(now - sink.at)) next.set(id, sink);
  for (const [id, from] of before) if (!here.has(id) && !next.has(id)) next.set(id, { from, at: now });
  return next;
}

// Where the water moves: at the feet, or at the edge that hides the legs.
export function waterBox(b) {
  const foot = b.y + b.h * (b.place === "boat" || atHome(b.place) ? 0.7 : 0.95), w = b.w * 0.9, h = w / 2;
  return { x: b.x + (b.w - w) / 2, y: foot - h * 0.7, w, h };
}

export const sails = ["grey", "red", "gold", "blue", "bone", "green"];

// Gives every workspace a sail color and keeps it. A new one gets the color that is used least right now.
export function hoist(spaces, saved = {}) {
  const used = Object.fromEntries(sails.map(s => [s, 0])), chosen = new Map(), next = { ...saved };
  for (const { id } of spaces) if (Object.hasOwn(saved, id) && Object.hasOwn(used, saved[id])) { chosen.set(id, saved[id]); used[saved[id]]++; }
  for (const { id } of spaces) {
    if (chosen.has(id)) continue;
    const pick = sails.reduce((best, s) => used[s] < used[best] ? s : best);
    used[pick]++;
    chosen.set(id, pick);
    delete next[id];
    next[id] = pick;
  }
  return { sails: chosen, saved: Object.fromEntries(Object.entries(next).slice(-60)) };
}

export const farShip = { w: 176, h: 116, water: 100, lamps: [[9, 72], [101, 54], [136, 51]], seats: [[20, 82], [66, 86], [43, 88]] };

// Where small ships fit in the open sea that the panel really shows. The right side stays free when a long list of names is there.
// When count ships need more room, three smaller ones share the left side, one closer and two farther out, and two the right.
// line: where the hull meets the water, well below the ruins on the horizon.
const moor = (x, line, size) => ({ x, y: line - farShip.water * size, size });
export function ports(frame, width, listed = false, count = 0) {
  const left = -frame.x / frame.scale + 4, right = (width - frame.x) / frame.scale - 4, found = [];
  const x = Math.max(-600, left), r = Math.min(640, right - farShip.w);
  if (x + farShip.w <= -316) found.push(moor(x, 204, 1));
  if (!listed && r >= 520) found.push(moor(r, 197, 1));
  if (!listed && r >= 640) found.push(moor(508, 191, 0.75));
  const from = Math.max(-626, left), tight = Math.min(1, (-316 - from) / 306.5);
  if (count > found.length && tight >= 0.8) {
    const near = 0.7 * tight, out = 0.52 * tight, last = -316 - farShip.w * out;
    const three = [moor((from + farShip.w * out + last - farShip.w * near) / 2, 202, near), moor(from, 168, out), moor(last, 168, out)];
    const fits = Math.min(1, (right - 508) / 308.5), outer = moor(Math.min(640, right - farShip.w * fits), 197, fits);
    const two = fits >= 0.8 ? [outer, moor(508, 191, 0.75 * fits)] : found.filter(p => p.x > 0);
    return [three[0], ...listed ? [] : two, three[1], three[2]];
  }
  return found;
}

// Who lies where: the open workspace in front ("big"), the others keep their place in the open sea. null: no room, only a name.
// A ship that leaves the front goes to the place that just came free.
export function moorings(spaces, was, room) {
  const now = new Map(), taken = new Set();
  if (!spaces.some(s => s.active)) return now;
  for (const { id, active } of spaces) {
    const had = was.get(id);
    if (active) now.set(id, "big");
    else if (typeof had === "number" && had < room) { now.set(id, had); taken.add(had); }
  }
  const waiting = spaces.filter(s => !now.has(s.id)).sort((a, b) => (was.get(b.id) === "big") - (was.get(a.id) === "big"));
  for (const { id } of waiting) {
    let slot = 0;
    while (taken.has(slot)) slot++;
    now.set(id, slot < room ? slot : null);
    taken.add(slot);
  }
  return now;
}

// The other workspaces: a small ship each while there is room, and the rest as names.
export function fleet(spaces, crew, free, slots = moorings(spaces, new Map(), free.length)) {
  const others = spaces.some(s => s.active) ? spaces.filter(s => !s.active) : [];
  const all = others.map(({ id, name }) => {
    const mine = crew.filter(a => a.home === id), count = status => mine.filter(a => a.status === status).length;
    const news = Object.keys(labels).filter(count).map(s => `${count(s)} ${labels[s].toLowerCase()}`);
    return { id, name, slot: slots.get(id) ?? null, busy: count("working") > 0, calls: count("blocked") ? "blocked" : count("error") ? "error" : null, resting: mine.filter(a => a.status === "idle"), about: `${name} \u00b7 ${news.join(", ") || "no agents"} \u00b7 go there` };
  });
  return { ships: all.filter(s => s.slot !== null).sort((a, b) => a.slot - b.slot).map(ship => ({ ...ship, port: free[ship.slot] })), rest: all.filter(s => s.slot === null) };
}

export function farBox(frame, { x, y, size }) {
  return place(frame, { x, y, w: farShip.w * size, h: farShip.h * size });
}

// The resting crew of the small ships, as sprite boxes. Three fit on each.
export function farCrew(ships, frame) {
  return ships.flatMap(({ port, resting, slot }) => resting.slice(0, farShip.seats.length).map((agent, k) => {
    const who = members[agent.who] ?? { anchor: sprite.anchor, size: 1 }, [x, foot] = farShip.seats[k];
    return { agent, place: `far-${slot}`, depth: 1, foot: frame.y + (port.y + foot * port.size) * frame.scale, ...stand(frame, port.x + x * port.size, port.y + foot * port.size, 0.375 * port.size * who.size, who.anchor) };
  }));
}

// A berth is where a ship lies: its corner in the scene and its scale. The parts are measured on the big ship.
export const bigBerth = { x: -300, y: 44, k: 1 };
export const farBerth = ({ x, y, size }) => ({ x, y, k: size / 2 });
export const parts = { big: { x: -20, y: -44, w: 380, h: 246 }, bigFront: { x: 0, y: -4, w: 276, h: 206 }, far: { x: 0, y: 0, w: 352, h: 232 }, wake: { x: -12, y: 194, w: 312, h: 30 } };
export const onShip = (berth, { x, y, w, h }) => ({ x: berth.x + x * berth.k, y: berth.y + y * berth.k, w: w * berth.k, h: h * berth.k });

// Moments of a trip in ms. go: the ship starts (the crew has faded), come: it shows at the new place, land: it lies still, crew: the crew is back.
export const trips = {
  move: { fade: 40, go: 300, land: 1800, crew: 1850, over: 2300 },
  mist: { fade: 40, go: 300, come: 900, land: 1700, crew: 1750, over: 2200 },
  rise: { go: 40, land: 2700, crew: 2750, over: 3200 },
  sink: { go: 40, over: 3300 },
};
export const sailTime = 1450, depthTime = 2600;
const crewFirst = 1000, frontFree = 2400, shore = 200;
const still = (a, b) => a.x === b.x && a.y === b.y && a.k === b.k;

export function stage(trip, now) {
  const t = now - trip.at, plan = trips[trip.kind];
  return Object.fromEntries(Object.entries(plan).map(([name, ms]) => [name, t >= ms]));
}

// was and now map a workspace to its berth, or to null when it is only a name: such a ship comes out of the mist, or goes into it. Nothing moves at the first look.
export function voyages(was, now, trips, time) {
  const next = new Map([...trips].filter(([, trip]) => !stage(trip, time).over));
  if (!was) return next;
  for (const [id, from] of was) if (!now.has(id)) {
    next.delete(id);
    if (from) next.set(id, { kind: "sink", from, at: time + crewFirst });
  }
  const blocked = [...next.values()].some(trip => trip.kind === "sink" && trip.from.k === 1);
  const leaving = [...was].some(([id, from]) => from?.k === 1 && now.has(id) && now.get(id)?.k !== 1);
  for (const [id, to] of now) {
    const from = was.get(id), wait = to?.k === 1 && blocked ? frontFree : 0;
    if (!to) {
      if (from) next.set(id, { kind: "mist", from, to: null, at: time });
    }
    else if (!was.has(id)) next.set(id, { kind: "rise", to, at: time + Math.max(wait, to.k === 1 && leaving ? 900 : 0) });
    else if (!from) next.set(id, { kind: "mist", from: null, to, at: time + wait });
    else if (!still(from, to)) {
      const kind = from.x < shore && to.x < shore ? "move" : "mist", under = next.get(id);
      const sailing = kind === "move" && under?.kind === "move" && stage(under, time).go;
      next.set(id, { kind, from, to, at: sailing ? time - 300 : time + wait });
    }
  }
  return next;
}

// Where a ship's name hangs, in panel pixels.
export function plateBox(frame, berth, height) {
  if (berth.k === 1) {
    const b = place(frame, { x: -290, y: 250, w: 230, h: 0 });
    return { x: b.x, y: Math.min(b.y, height - 18), w: b.w };
  }
  const b = place(frame, onShip(berth, parts.far));
  const w = Math.max(b.w, 92);
  return { x: Math.max(2, b.x + (b.w - w) / 2), y: b.y + b.h + 1, w };
}

// The name of a ship goes where the ship goes: it sails along, fades in the mist, and rises and sinks with it.
export function plates(berth, trip, now) {
  if (!trip) return [{ key: "in", berth, show: 1, fade: 420 }];
  const is = stage(trip, now);
  if (trip.kind === "move") return [{ key: "in", berth: is.go ? trip.to : trip.from, show: 1, fade: 420, sails: true }];
  if (trip.kind === "rise") return [{ key: "in", berth: trip.to, show: is.go ? 1 : 0, fade: depthTime }];
  if (trip.kind === "sink") return [{ key: "in", berth: trip.from, show: is.go ? 0 : 1, fade: depthTime }];
  const list = [];
  if (trip.from) list.push({ key: "out", berth: trip.from, show: is.go ? 0 : 1, fade: 500 });
  if (trip.to && is.go) list.push({ key: "in", berth: trip.to, show: is.come ? 1 : 0, fade: 700 });
  return list;
}

// Every ship has a captain: on the small pier for the near ship, else on board at the front. The coat has the color of the sail, near and far. The grey ship's captain wears navy.
export const captainAt = ({ x, y, k }) => k === 1 ? captainSpot : ({ x: x + (captainDeck.x - bigBerth.x) * k, foot: y + (captainDeck.foot - bigBerth.y) * k, size: captainDeck.size * k });
export function shipCaptain({ k, sail }, mood) {
  if (k < 1) return `far-${sail}-${captainLook(mood)}`;
  return sail === "grey" ? captainLook(mood) : `near-${sail}-${captainLook(mood)}`;
}
// Two captains per coat: from the seventh workspace on, coats repeat but names do not.
export const captains = {
  grey: ["Maren Saltmarrow", "Orla Greytide"], red: ["Corin Redwake", "Tamsin Emberlow"], gold: ["Odile Brasswater", "Perrin Goldmere"],
  blue: ["Jory Bluefathom", "Wren Coldharbor"], bone: ["Edda Palefoam", "Lorcan Whitewrack"], green: ["Silas Greenkelp", "Hester Mosswick"],
};
export const captainTitle = (name = captains.grey[0], ship = null) => `Captain ${name}${ship === null ? "" : ` \u00b7 ${ship}`}`;
export const captainShort = name => `Capt. ${name.split(" ").at(-1)}`;

// Gives every workspace a captain with the right coat and keeps it, also when another workspace closes.
export function enlist(sails, saved = {}) {
  const chosen = new Map(), taken = new Set(), next = { ...saved };
  for (const [id, sail] of sails) if (captains[sail].includes(saved[id]) && !taken.has(saved[id])) { chosen.set(id, saved[id]); taken.add(saved[id]); }
  for (const [id, sail] of sails) {
    if (chosen.has(id)) continue;
    const pick = captains[sail].find(name => !taken.has(name)) ?? captains[sail][0];
    chosen.set(id, pick);
    taken.add(pick);
    delete next[id];
    next[id] = pick;
  }
  return { names: chosen, saved: Object.fromEntries(Object.entries(next).slice(-60)) };
}

// What the captain of one workspace sees: only the own crew.
export const captainOf = (crew, id) => captain(crew.filter(a => a.home === id));

// Pictures that a call needs at once. They are loaded before, because a picture that is still loading leaves a gap for a moment.
export const bellLook = (mood, rung = false) => mood === "blocked" || rung ? "bell-swing.webp" : "bell.png";

// A click rings the calm bell: three swings, as long as the sound.
export const ringTime = 3240;
export const ringing = (rungAt, now) => now - rungAt < ringTime;
const urgent = ["blocked", "error"];
const calls = Object.values(acts).map(act => act.call.file);
export const standby = berths => [...new Set(calls.concat(urgent.flatMap(mood => [bellLook(mood), `glow-${mood}.png`, ...berths.filter(Boolean).map(berth => shipCaptain(berth, mood))])))];
export const cardStandby = sails => [...new Set(calls.concat(urgent.flatMap(mood => [...sails].map(sail => captainCard(mood, sail)))))];

// The evening light in the clouds: layers over the sea picture that brighten and fade, each at its own pace (ms).
export const skyBand = { x: picture.x, y: picture.y + 100, w: picture.w, h: 120 };
export const skyLights = [{ file: "sky-0.png", period: 7000 }, { file: "sky-1.png", period: 9700 }, { file: "sky-2.png", period: 12400 }];

// A single animated picture or loop makes Herdr redraw the window nonstop. So the mod steps through strips of still frames, and the slow things share one beat (ms).
export const beat = 300;
const shoutTimes = [130, 90, 100, 170, 120, 130, 120, 170, 120, 130, 120, 200, 110, 130];
const half = beat / 2; // working and calling: twice as fast, so every other step falls on the beat
const reels = {
  "bell-swing.webp": Array(12).fill(90), "wake.webp": Array(8).fill(beat), "ripple.webp": Array(14).fill(85),
  "tobb-fire.webp": [2600, 150, 150, 170, 260, 80, 90, 130, 160, 180, 220],
  "nix-scrub.webp": [120, 100, 130, 150, 120, 120, 100, 130, 150, 120, 120, 100, 130, 150, 120, 900, 350],
  "tobb-call.webp": [600, ...Array(12).fill(half)], "tobb-rest.webp": [1200, 300, 300, 300, 600, 600, 600, 300, 300, 300, 300, 300],
  "isolde-work.webp": Array(12).fill(half), "isolde-call.webp": Array(10).fill(half), "isolde-rest.webp": [1200, 300, 300, 300, 900, 300, 300, 300],
  "brine-work.webp": [half, half, 300, half, half, half, half, 300], "brine-call.webp": Array(10).fill(half), "brine-rest.webp": [900, ...Array(7).fill(300)],
  "ladle-work.webp": Array(12).fill(half), "ladle-call.webp": Array(10).fill(half), "ladle-rest.webp": [900, ...Array(7).fill(300)],
  "hodd-work.webp": [450, ...Array(6).fill(half), 300, 450, 300, ...Array(6).fill(half)], "hodd-call.webp": Array(9).fill(half), "hodd-rest.webp": [1200, ...Array(10).fill(300), 900],
  "nix-call.webp": Array(8).fill(half), "nix-rest.webp": [1200, 300, 300, 300, 300, 600, 300, 600, 300, 300, 300, 300],
  "maren-watch.webp": Array(12).fill(beat), "maren-shout-blocked.webp": shoutTimes, "maren-shout-error.webp": shoutTimes,
};
// The frame times of an animated picture, or undefined for a still one. Captains share theirs in every coat and size.
export const reel = file => reels[file.replace(/^.*(?=maren-)/, "")];
export const strip = file => reel(file) ? file.replace(".webp", "-strip.png") : file;
// How wide a frame and the gap after it are, next to the frame.
export const cell = 17 / 16;
// Which frame shows after t ms, and how long it stays.
export function frameAt(times, t) {
  let left = t % times.reduce((sum, ms) => sum + ms, 0), index = 0;
  while (left >= times[index]) left -= times[index++];
  return { index, stays: times[index] - left };
}
// Swings between 0 and 1 once per period, in steps of one beat.
export const wave = (now, period) => (1 - Math.cos(Math.floor(now / beat) * beat / period * 2 * Math.PI)) / 2;
