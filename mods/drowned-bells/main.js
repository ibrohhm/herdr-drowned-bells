import { View, div, image } from "gpui-kit";
import { Popup } from "gpui-base";
import { agents, appHome, checking, exec, hc, playSound, props, run, setAgentOrder, settings, spaces, terminals, theme, window } from "herdr";
import { agentCard, crewCards } from "./cards.js";
import { arch, arrange, atHome, beat, bellLook, bigBerth, boatFront, boxNews, captain, captainAt, captainBox, captainLook, captainOf, captainSpot, captainTitle, cast, cell, collect, dayOf, decks, depthTime, dropping, falling, enlist, farBerth, farBox, farCrew, farShip, fit, fleet, frameAt, hoist, lamps, look, lost, mist, mistAt, mistEnd, moorings, onShip, pack, parts, picture, pile, place, places, plateBox, plates, ports, pose, readStats, reel, ringing, ringTime, sailTime, shipCaptain, shipDeck, shipFront, shipWater, sinkAt, sinkEnd, sinking, skyBand, skyLights, stage, standby, strip, tags, track, trips, voyages, waterBox, wave } from "./model.js";

const art = "mods/drowned-bells/assets/";
const at = (el, b) => el.absolute().left(b.x).top(b.y).w(b.w).h(b.h);
const open = agent => agent.pane ? run("pane.focus", { pane: agent.pane }) : run("terminal.peek", { terminal: agent.address });
const around = (x, y, r) => ({ x: x - r, y: y - r, w: r * 2, h: r * 2 });

export default class Harbor extends View {
  init(_props, cx) {
    this.part = props()?.part ?? "harbor";
    this.before = new Map();
    this.moves = new Map();
    this.sinks = new Map();
    this.trips = new Map();
    this.slots = new Map();
    this.stats = new Map();
    this.work = new Map();
    this.packed = { at: 0, fresh: 0 };
    this.over = this.hinted = null;
    this.berths = null;
    this.rungAt = 0;
    this.due = 0;
    if (this.part === "cards" && !checking()) cx.timer.every(30000, cx => { if (window()?.visible && agents().length) cx.notify(); });
    this.size = { width: 1024, height: 576 };
  }

  ring(cx) {
    if (ringing(this.rungAt, Date.now())) return;
    this.rungAt = Date.now();
    if (settings().sounds?.enabled !== false) playSound("mods/drowned-bells/sounds/blocked.mp3");
    cx.timer.after(ringTime, cx => cx.notify());
    cx.notify();
  }

  // A pane keeps its member after a restart. The harbor and the cards share the store, so both show the same one.
  castCrew(found) {
    let before = {};
    try { before = JSON.parse(localStorage.getItem("cast") ?? "{}") ?? {}; } catch {}
    const { crew, saved } = cast(found, before);
    if (!checking() && JSON.stringify(saved) !== JSON.stringify(before)) localStorage.setItem("cast", JSON.stringify(saved));
    return crew;
  }

  // A workspace keeps its sail color after a restart.
  raiseSails(found) {
    let before = {};
    try { before = JSON.parse(localStorage.getItem("sails") ?? "{}") ?? {}; } catch {}
    const { sails, saved } = hoist(found, before);
    if (!checking() && JSON.stringify(saved) !== JSON.stringify(before)) localStorage.setItem("sails", JSON.stringify(saved));
    return sails;
  }

  // Packs the tasks finished today. Only the harbor counts, so the sidebar never counts them twice.
  packBoxes(crew, now) {
    let before = null;
    try { before = JSON.parse(localStorage.getItem("boxes") ?? "null"); } catch {}
    const day = dayOf(now), { work, boxes, fresh } = pack(before, this.work, crew, now, day);
    this.work = work;
    if (fresh) this.packed = { at: now, fresh };
    if (!checking() && (before?.day !== day || fresh)) localStorage.setItem("boxes", JSON.stringify({ day, boxes }));
    return boxes;
  }

  // A workspace keeps its captain after a restart.
  nameCaptains(sails) {
    let before = {};
    try { before = JSON.parse(localStorage.getItem("captains") ?? "{}") ?? {}; } catch {}
    const { names, saved } = enlist(sails, before);
    if (!checking() && JSON.stringify(saved) !== JSON.stringify(before)) localStorage.setItem("captains", JSON.stringify(saved));
    return names;
  }

  resize(size, cx) {
    if (size.width === this.size.width && size.height === this.size.height) return;
    this.size = size;
    this.before = new Map();
    this.moves = new Map();
    this.sinks = new Map();
    this.trips = new Map();
    this.berths = null;
    cx.notify();
  }

  cards(t, width) {
    const all = spaces(), list = decks(this.castCrew(collect(agents(), terminals(), all)), all), sails = this.raiseSails(all), names = this.nameCaptains(sails);
    setAgentOrder(list.flatMap(ship => ship.members).filter(a => a.pane).map(a => a.address));
    return div().id("drowned-bells-cards").size_full().min_h(0).on_size_change((size, cx) => this.resize(size, cx))
      .child(crewCards(t, list, sails, names, width < 160, open, id => run("space.select", { id }), (file, b) => this.film(file, b), (a, el) => this.hint(a, el, t, "top_left", names)));
  }

  // Starts the mist for everyone who changed place, and the sea for everyone who left, with one redraw per step.
  travel(placed, crew, cx) {
    const now = Date.now();
    const moves = track(this.before, placed, this.moves, now), sinks = lost(this.before, crew, this.sinks, now);
    const left = [...sinks].some(([id, sink]) => this.sinks.get(id) !== sink);
    this.sinks = sinks;
    this.before = new Map(placed.map(p => [p.agent.address, p]));
    const started = [...moves].some(([id, move]) => this.moves.get(id) !== move);
    this.moves = moves;
    const steps = [...started ? [...mist.slice(1).map(step => step.at), mistEnd] : [], ...left ? [...sinking.slice(1).map(step => step.at), sinkEnd] : []];
    try {
      for (const ms of steps) cx.timer.after(ms + 10, cx => cx.notify());
    } catch (error) {
      console.log("drowned-bells: no mist", String(error));
      this.moves = new Map();
      this.sinks = new Map();
    }
    return now;
  }

  // Starts the ships' trips, with one redraw per moment. The crew and the captain that were on board fade out first.
  sail(berths, now, cx) {
    const was = this.trips, aboard = id => [...this.before.values()].filter(p => p.agent.home === id && atHome(p.place));
    this.trips = voyages(this.berths, berths, was, now);
    this.berths = berths;
    for (const [id, trip] of this.trips) {
      if (was.get(id) === trip) continue;
      trip.crew = trip.kind === "move" || trip.kind === "mist" ? aboard(id) : [];
      for (const ms of Object.values(trips[trip.kind])) cx.timer.after(Math.max(0, trip.at + ms - now) + 10, cx => cx.notify());
    }
  }

  // One frame of an animated picture.
  film(file, b, start = 0) {
    const times = reel(file);
    if (!times) return at(image(art + file), b);
    const { index, stays } = frameAt(times, Math.max(0, Date.now() - start)), w = b.w * cell;
    this.wait = Math.min(this.wait, stays);
    return at(div(), b).overflow_hidden().child(at(image(art + strip(file)), { x: -index * w, y: 0, w: w * times.length, h: b.h }));
  }

  // Redraws when the next picture is due. While the window is hidden, it only looks now and then.
  step(cx) {
    if (checking() || this.wait === Infinity) return;
    const now = Date.now(), due = now + this.wait;
    if (this.due > now && this.due <= due) return;
    this.due = due;
    const wake = cx => {
      if (this.due !== due) return;
      if (!window()?.visible) return void cx.timer.after(1000, wake);
      this.due = 0;
      cx.notify();
    };
    cx.timer.after(this.wait + 2, wake);
  }

  render(cx) {
    this.wait = this.part === "cards" ? Infinity : beat - Date.now() % beat;
    const scene = this.draw(cx);
    this.step(cx);
    return scene;
  }

  draw(cx) {
    const t = theme();
    const zoom = settings().zoom || 1;
    const width = this.size.width / zoom, height = this.size.height / zoom;
    if (this.part === "cards") return this.cards(t, width);
    const frame = fit(width, height);
    const harbors = spaces(), sails = this.raiseSails(harbors), here = harbors.find(s => s.active);
    const crew = this.castCrew(collect(agents(), terminals(), harbors));
    const { placed: near, extra } = arrange(crew, frame);
    const names = tags(near, frame, width, height, extra);
    const free = ports(frame, width, names.some(tag => tag.agents.length > 2), harbors.length - 1);
    this.slots = moorings(harbors, this.slots, free.length);
    const { ships, rest } = fleet(harbors, crew, free, this.slots);
    const placed = [...near, ...farCrew(ships, frame)];
    const boss = captain(crew);
    const calling = boss.mood === "blocked" || boss.mood === "error";
    this.sail(new Map([...this.slots].map(([id, slot]) => [id, slot === null ? null : { ...slot === "big" ? bigBerth : farBerth(free[slot]), sail: sails.get(id), name: harbors.find(s => s.id === id).name }])), Date.now(), cx);
    const now = this.travel(placed, crew, cx);
    const stepOf = p => { const move = this.moves.get(p.agent.address); return move ? mistAt(now - move.at) : null; };
    // Cut one pixel off each side: the picture's edge can show as a thin line.
    const glow = (color, x, y, r) => {
      const b = place(frame, around(x, y, r));
      return at(div(), { x: b.x + 1, y: b.y + 1, w: b.w - 2, h: b.h - 2 }).overflow_hidden()
        .child(at(image(`${art}glow-${color}.png`), { x: -1, y: -1, w: b.w, h: b.h }));
    };
    const fog = (id, b, opacity) => at(image(art + "mist.png").id(id), { x: b.x - b.w * 0.2, y: b.y + b.h * 0.05, w: b.w * 1.4, h: b.h * 1.05 })
      .opacity(opacity).transition("opacity", 380);

    const root = div().id("drowned-bells").relative().size_full().overflow_hidden().bg(t.canvas)
      .on_size_change((size, cx) => this.resize(size, cx))
      .child(at(image(art + "sea.png"), place(frame, picture)))
      .children(skyLights.map(({ file, period }) => at(image(art + file).id(file), place(frame, skyBand)).opacity(0.9 * wave(Date.now(), period))))
      .children(standby([...this.berths.values()]).map(file => at(image(art + strip(file)).id("standby-" + file), { x: 0, y: 0, w: 1, h: 1 }).opacity(0)));

    const boxes = this.packBoxes(crew, now), late = dropping(now - this.packed.at);
    if (late) this.wait = Math.min(this.wait, 40);
    if (calling) root.child(glow(boss.mood, 439, 88, 46));
    const rung = !calling && ringing(this.rungAt, now);
    root.child(this.film(bellLook(boss.mood, rung), place(frame, arch), rung ? this.rungAt : 0).id(`bell-${boss.mood}-${rung ? this.rungAt : ""}`));
    if (crew.some(a => a.status === "working")) for (const [x, y, r] of lamps) if (x >= 0) root.child(glow("working", x, y, r));

    const fogs = [];
    const layer = place => place === "boat" || atHome(place) ? place : "land";
    const people = (on, show = 1) => {
      for (const p of placed) {
        const id = p.agent.address, step = stepOf(p), full = p.agent.faded && !atHome(p.place) ? 0.5 : 1;
        if (layer(p.place) === on) root.child(this.ghost(`${id}-${p.place}`, p.agent.who, p, (step ? step.fresh * full : full) * show, p.place));
        if (!step) continue;
        const { from, at: began } = this.moves.get(id);
        if (layer(from.place) !== on) continue;
        root.child(this.ghost(`${id}-${from.place}`, p.agent.who, from, step.old * full));
        fogs.push(fog(`mist-from-${id}-${began}`, from, step.from), fog(`mist-to-${id}-${began}`, p, step.to));
      }
    };
    const drown = on => {
      for (const [id, { from, at: began }] of this.sinks) if (layer(from.place) === on) {
        const step = sinkAt(now - began), water = waterBox(from), key = `${id}-${began}`, full = from.agent.faded ? 0.5 : 1;
        if (!step) continue;
        root.child(at(div(), atHome(from.place) ? { ...from, h: from.h * 0.75 } : from).overflow_hidden().child(at(image(`${art}${from.agent.who}.png`).id("sink-" + key), { x: 0, y: from.h * step.down, w: from.w, h: from.h })
          .opacity(step.show * full).transition("top", { duration: 1300, easing: "ease-in-out" }).transition("opacity", 700)));
        fogs.push(this.film("ripple.webp", water, began).id("ripple-" + key).opacity(step.water * full).transition("opacity", 500),
          at(image(art + "bubbles.png").id("bubbles-" + key), { ...water, y: water.y - water.h * step.rise }).opacity(step.water * full).transition("opacity", 500).transition("top", 1100));
      }
    };
    // The captain of the near ship calls only for the own crew. The bell and the sidebar speak for all workspaces.
    const mate = here ? captainOf(crew, here.id) : boss, maren = captainBox(frame, captainSpot);
    const drawCaptain = (file, id, b, show = 1, ms = 420) => this.film(file, { ...b, y: b.y - b.h * 0.02 * wave(now, 2600) }).id(`captain-${id}-${file}`).opacity(show).transition("opacity", ms);
    const skipper = (id, berth, show, ms) => drawCaptain(shipCaptain(berth, captainOf(crew, id).mood), id, captainBox(frame, captainAt(berth)), show, ms);
    const part = (berth, name) => place(frame, onShip(berth, parts[name])), soft = { duration: sailTime, easing: "ease-in-out" };
    const glide = (file, id, b) => at(image(art + file).id(id), b).transition("left", soft).transition("top", soft).transition("width", soft).transition("height", soft);
    // Both pictures of a ship travel together, so the misty one can turn into the near one on the way.
    const under = (id, trip, is) => {
      const { from, to, kind } = trip, sail = (to ?? from).sail, lies = to ?? from;
      const both = (key, b, show, ms) => [["far", "far"], ["big", "ship"]].map(([name, file]) => glide(`${file}-${sail}.png`, `trip-${name}-${key}-${id}`, part(b, name)).opacity((name === "big") === (b.k === 1) ? show : 0).transition("opacity", ms));
      if (kind === "rise" || kind === "sink") {
        const big = lies.k === 1, clip = place(frame, { ...onShip(lies, parts.big) }), hull = part(lies, big ? "big" : "far"), down = kind === "sink" ? is.go : !is.go;
        if (kind === "sink" || now >= trip.at) {
          const dive = (key, file, b) => this.film(file, { x: b.x - clip.x, y: b.y - clip.y + (down ? clip.h : 0), w: b.w, h: b.h }).id(`trip-${kind}-${key}-${id}`).transition("top", { duration: depthTime, easing: "ease-in-out" });
          const hold = at(div(), clip).overflow_hidden().child(dive("hull", `${big ? "ship" : "far"}-${sail}.png`, hull));
          // The captain goes down with the ship, but the one on the small pier fades.
          if (kind === "sink" && !big) hold.child(dive("captain", shipCaptain(lies, "resting"), captainBox(frame, captainAt(lies))));
          if (kind === "sink") hold.child(dive("front", big ? "ship-front.png" : "far-front.png", part(lies, big ? "bigFront" : "far")));
          root.child(hold);
          if (kind === "sink" && big) root.child(skipper(id, lies, is.go ? 0 : 1, 600));
        }
        root.child(this.film("wake.webp", part(lies, "wake")).id("trip-wake-" + id).opacity(is.go && now < trip.at + depthTime ? (big ? 1 : 0.6) : 0).transition("opacity", 600));
        return;
      }
      if (kind === "move") {
        const b = is.go ? to : from;
        root.children(both("go", b, 1, sailTime));
        root.child(glide("wake.png", "trip-wake-" + id, part(b, "wake")).opacity(is.go ? 0.8 : 0).transition("opacity", 400));
      } else {
        const cloud = (key, b, show) => at(image(art + "fogbank.png").id(`trip-${key}-${id}`), part(b, "far")).opacity(show).transition("opacity", 600);
        if (from) root.children(both("out", from, is.go ? 0 : 1, 600)).child(cloud("cloud-out", from, is.go && !is.come ? 0.9 : 0));
        if (to && is.go) root.children(both("in", to, is.come ? 1 : 0, 700)).child(cloud("cloud-in", to, is.go && !is.come ? 0.9 : 0));
      }
      if (from && !is.go) {
        for (const p of trip.crew) root.child(this.ghost(`trip-${p.agent.address}`, p.agent.who, p, is.fade ? 0 : 1, p.place));
        root.child(skipper(id, from, is.fade ? 0 : 1, 250));
        root.child(at(image(art + (from.k === 1 ? "ship-front.png" : "far-front.png")), part(from, from.k === 1 ? "bigFront" : "far")));
      }
    };
    const tripOf = id => { const trip = this.trips.get(id); return trip ? { trip, is: stage(trip, now) } : null; };
    for (const [id, trip] of this.trips) if (!trip.to) under(id, trip, stage(trip, now));
    for (const ship of ships) {
      const way = tripOf(ship.id), b = farBox(frame, ship.port), { x, y, size } = ship.port;
      if (way && !way.is.land) { under(ship.id, way.trip, way.is); continue; }
      root.child(at(image(`${art}far-${sails.get(ship.id)}.png`), b));
      if (ship.busy) for (const [lx, ly] of farShip.lamps) root.child(glow("working", x + lx * size, y + ly * size, 12 * size));
      const show = way && !way.is.crew ? 0 : 1, berth = this.berths.get(ship.id), spot = captainAt(berth);
      people(`far-${ship.slot}`, show);
      if (ship.calls) root.child(glow(ship.calls, spot.x, spot.foot - 18 * size, 30 * size));
      root.child(skipper(ship.id, berth, show));
      root.child(at(image(art + "far-front.png"), b));
      root.child(this.film("wake.webp", part(berth, "wake")).id("far-wake-" + ship.id).opacity(0.55));
    }
    const way = here && tripOf(here.id), lying = (here || crew.length > 0) && (!way || way.is.land);
    if (lying) {
      const show = way && !way.is.crew ? 0 : 1;
      root.child(at(image(`${art}ship-${sails.get(here?.id) ?? "grey"}.png`), place(frame, shipDeck)));
      if (crew.some(a => a.status === "working")) for (const [x, y, r] of lamps) if (x < 0) root.child(glow("working", x, y, r));
      people("ship", show);
      root.child(at(image(art + "ship-front.png"), place(frame, shipFront)));
    } else if (way) under(here.id, way.trip, way.is);
    root.child(at(image(art + "ship-water.png").id("ship-water"), place(frame, shipWater)).opacity(lying ? 1 : 0).transition("opacity", 600));
    if (here && lying) root.child(skipper(here.id, this.berths.get(here.id), way && !way.is.crew ? 0 : 1));
    // Mist hides the change of captains on the small pier.
    if (way) fogs.push(fog("captain-mist", maren, way.is.crew ? 0 : 0.9));
    if (!here) root.child(drawCaptain(captainLook(boss.mood), "pier", maren));
    for (const place of ["ship", "far-0", "far-1", "far-2", "far-3", "far-4"]) drown(place);
    drown("boat");
    people("boat");
    root.child(at(image(art + "boat-front.png"), place(frame, boatFront)));
    drown("land");
    for (const b of falling(boxes.map(([size]) => size), this.packed.fresh, late)) root.child(at(image(art + "crate.png"), place(frame, b)));
    people("land");
    for (const cloud of fogs) root.child(cloud);
    for (const p of placed) if (p.agent.status === "done")
      root.child(at(image(art + "new.png"), { x: p.x + p.w * 0.4 - 8 * frame.scale, y: p.y - 12 * frame.scale, w: 16 * frame.scale, h: 16 * frame.scale }).opacity((stepOf(p)?.fresh ?? 1) * (p.agent.faded ? 0.5 : 1)));

    if (boxes.length) {
      const sign = place(frame, { x: 349, y: 148, w: 0, h: 0 }), news = boxNews(boxes, harbors);
      root.child(div().id("boxes-today").absolute().left(sign.x - 35).top(Math.max(2, sign.y - 16)).w(70).flex().justify_center().tooltip(news)
        .child(div().px(5).h(16).rounded(4).bg(t.popover).text_size(11).text_color(t.accent).child(`${boxes.length} ${boxes.length === 1 ? "box" : "boxes"}`)));
      root.child(at(div(), place(frame, pile)).id("hit-boxes").tooltip(news));
    }
    root.child(this.target("bell", place(frame, arch), calling ? "Go to the agent that has waited longest" : "Ring the bell", (_, cx) => calling ? open(boss.target) : this.ring(cx)));
    const captains = this.nameCaptains(sails), title = here ? captainTitle(captains.get(here.id), here.name) : captainTitle();
    root.child(this.target("captain", maren, mate.target ? `${title} · go to ${mate.target.label}` : title, () => mate.target && open(mate.target)));
    for (const ship of ships) root.child(this.target("ship-" + ship.id, farBox(frame, ship.port), ship.about, () => run("space.select", { id: ship.id })));
    for (const p of near) root.child(at(div(), p).child(this.hint(p.agent, div().id("hit-" + p.agent.address).w(p.w).h(p.h).cursor_pointer().on_click(() => open(p.agent)), t, "top_center", captains)));
    for (const tag of names) root.child(this.tag(tag, t));
    if (frame.scale >= 0.6) {
      const sign = (ship, on = 1) => {
        const trip = this.trips.get(ship.id);
        for (const { key, berth, show, fade, sails } of plates(this.berths.get(ship.id) ?? trip.from, trip, now)) {
          const b = plateBox(frame, berth, height);
          const box = div().id(`plate-${key}-${ship.id}`).absolute().left(b.x).top(b.y).w(b.w).flex().justify_center().opacity(show * on).transition("opacity", fade);
          if (sails) box.transition("left", soft).transition("top", soft).transition("width", soft);
          root.child(box.child(this.flag(ship, t, b.w)));
        }
      };
      for (const [id, trip] of this.trips) if (!trip.to) sign({ id, name: trip.from.name });
      for (const ship of ships) sign(ship);
      if (here) sign({ id: here.id, name: here.name }, harbors.length > 1 || this.trips.size ? 1 : 0);
    }
    if (rest.length) root.child(div().absolute().left(6).top(6).max_w(width - 12).flex().flex_wrap().gap(3).children(rest.map(ship => this.flag(ship, t, 160, true))));
    for (const [name, count] of Object.entries(extra)) {
      if (!count || (places[name].labels && frame.scale >= 0.6)) continue;
      const p = places[name];
      root.child(div().absolute().left(frame.x + (p.seats?.names?.[1] ?? p.cx + p.span / 2 - 24) * frame.scale).top(frame.y + p.foot * frame.scale)
        .px(6).rounded(4).bg(t.popover).text_color(t.foreground).text_size(12).child(`+${count}`));
    }
    return root;
  }

  ghost(id, who, b, opacity, place) {
    const { file, box } = look(who, place);
    return this.film(file, pose({ ...b, y: b.y - b.h * 0.03 * wave(Date.now(), 2600) }, box)).id(`ghost-${id}-${file}`).opacity(opacity).transition("opacity", 420);
  }

  // A workspace's name. Coral or violet when someone there needs the person.
  flag({ id, name, calls, about }, t, width, click = false) {
    const loud = calls === "blocked" ? t.blocked : calls === "error" ? t.ansi5 : null;
    const el = div().id("flag-" + id).px(5).rounded(4).h(16).max_w(width).truncate().text_size(11).bg(loud ?? t.popover).text_color(loud ? t.canvas : t.muted).child(name);
    return click ? el.cursor_pointer().tooltip(about).on_click(() => run("space.select", { id })) : el;
  }

  // Shows an agent's character sheet while the pointer rests on it. Only one card is open at a time.
  hint(a, el, t, anchor, captains) {
    const trigger = el.on_hover((on, cx) => {
      if (on) {
        this.over = a.address;
        this.count(a.address, cx);
        cx.timer.after(350, cx => { if (this.over === a.address) { this.hinted = a.address; cx.notify(); } });
      } else if (this.over === a.address) {
        this.over = this.hinted = null;
        cx.notify();
      }
    });
    return Popup.new("hint-" + a.address, trigger).anchor(anchor)
      .when(this.hinted === a.address, el => el.content(agentCard(t, a, this.stats.get(a.address)?.found, (file, b) => this.film(file, b), captains.get(a.home))));
  }

  // Asks for an agent's numbers, at most every ten seconds. Agents on another machine, and all but Claude Code, have none.
  count(address, cx) {
    const last = this.stats.get(address);
    if (checking() || address.includes("/") || (last && Date.now() - last.at < 10000)) return;
    this.stats.set(address, { at: Date.now(), found: last?.found ?? null });
    cx.spawn(async cx => {
      let found = null;
      try {
        const { name, pid } = JSON.parse((await hc(["get", address, "--json"])).stdout).foreground;
        if (name === "claude") found = readStats((await exec("perl", [appHome() + "/mods/drowned-bells/stats.pl", String(pid)])).stdout);
      } catch {}
      this.stats.set(address, { at: Date.now(), found });
      cx.notify();
    });
  }

  target(id, b, text, go) {
    return at(div(), b).id("hit-" + id).cursor_pointer().tooltip(text).on_click(go);
  }

  tag({ agents, more, x, y, width }, t) {
    return div().absolute().left(x).top(y).w(width).flex().flex_col().items_center().gap(1)
      .children(agents.map((agent, i) => {
        const loud = agent.status === "blocked" ? t.blocked : agent.status === "error" ? t.ansi5 : null;
        const counts = more && i === agents.length - 1;
        const name = div().px(5).rounded(4).max_w(counts ? width - 54 : width).truncate().text_size(11).h(16).opacity(agent.faded ? 0.7 : 1)
          .bg(loud ?? t.popover).text_color(loud ? t.canvas : t.foreground)
          .child(agent.status === "blocked" ? `NEEDS YOU ${agent.label}` : agent.status === "error" ? `ERROR ${agent.label}` : agent.label);
        return counts ? div().flex().gap(2).child(name).child(div().px(5).rounded(4).h(16).text_size(11).bg(t.popover).text_color(t.foreground).child(`+${more} more`)) : name;
      }));
  }
}
