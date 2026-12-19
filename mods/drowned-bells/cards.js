import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { age, amount, blocks, captain, captainCard, captainShort, captainTitle, cardBox, cardStandby, modelName, portrait, report, roles, sheet, strip } from "./model.js";

const art = "mods/drowned-bells/assets/";
const words = { working: "Working", blocked: "Calling", error: "In trouble", done: "New result", idle: "Resting" };
const loud = { blocked: "blocked", error: "ansi5", done: "done", working: "working" };

// An animation is wider than the still picture: it reaches into the gap, so the text never moves.
function picture(film, a, size) {
  const { file, box } = portrait(a.who, a.status);
  return div().relative().size(size).flex_none().child(film(file, cardBox(size, box)).id(`face-${a.address}-${file}`))
    .when(a.status === "done", el => el.child(image(art + "new.png").absolute().top(-3).right(-3).size(16)));
}

// The captain's picture has spare room above the hat, so it may stand a little out of its square.
function captainFace(film, ship, mood, sail, size) {
  const file = captainCard(mood, sail), h = size * 1.14;
  return div().relative().size(size).flex_none().child(film(file, { x: 0, y: size - h, w: h * 80 / 88, h }).id(`face-${ship}-${file}`));
}

function card(t, id, color, focused) {
  return h_flex().id(id).flex_none().px(8).py(5).gap(9).items_center().rounded(8).border(1)
    .border_color(color ?? (focused ? t.input : t.border)).bg(focused ? t.selected : t.surface)
    .hover(s => s.bg(t.hover)).cursor_pointer();
}

const spare = sails => div().absolute().top(0).left(0).size(1).opacity(0)
  .children(cardStandby(sails.values()).map(file => image(art + strip(file)).id("standby-" + file).absolute().size(1)));

const strength = { fresh: "ansi2", tired: "ansi3", spent: "blocked" };

function bar(t, name, share, color, note) {
  const lit = blocks(share);
  return h_flex().gap(8).items_center()
    .child(div().w(58).flex_none().text_size(10).font_semibold().text_color(color).child(name))
    .child(h_flex().flex_none().gap(2).p(2).border(1).border_color(t.border).bg(t.canvas).children(Array.from({ length: 10 }, (_, i) => div().w(8).h(7).bg(i < lit ? color : t.raised))))
    .child(div().flex_1().min_w(0).truncate().text_size(10.5).text_color(t.muted).child(note));
}

// The character sheet that opens on hover. Programs that keep no numbers we can read get no level, bars and counts.
export function agentCard(t, a, stats, film, boss) {
  const role = roles[a.who], color = t[role.color], mood = t[loud[a.status]] ?? t.muted, game = stats && sheet(stats);
  const count = (name, value, color) => v_flex().flex_1().items_center().py(3).bg(t.canvas).border(1).border_color(t.border)
    .child(div().font_semibold().text_color(color).child(value)).child(div().text_size(9.5).text_color(t.muted).child(name));
  return v_flex().w(300).p(3).border(2).border_color(color).bg(t.canvas).text_size(11.5).child(v_flex().p(9).gap(7).border(1).border_color(t.border).bg(t.popover)
    .child(h_flex().gap(10).items_center()
      .child(div().flex_none().p(4).border(1).border_color(color).bg(t.selected).child(picture(film, a, 52)))
      .child(v_flex().flex_1().min_w(0).gap(1)
        .child(h_flex().gap(6).items_center()
          .child(div().flex_1().min_w(0).truncate().text_size(14).font_semibold().text_color(color).child(a.whoName))
          .when(Boolean(game), el => el.child(div().flex_none().px(6).bg(t.accent).text_size(10).font_semibold().text_color(t.accent_foreground).child(`LEVEL ${game.level}`))))
        .child(div().truncate().text_color(t.foreground).child(stats?.model ? `${role.job} \u00b7 ${modelName(stats.model)}` : role.job))
        .when(Boolean(boss), el => el.child(div().truncate().text_size(10.5).text_color(t.muted).child(`Crew of ${captainShort(boss)}`)))))
    .child(v_flex().gap(1)
      .child(h_flex().gap(8).child(div().w(58).flex_none().text_size(10).font_semibold().text_color(t.accent).child("QUEST")).child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(a.label)))
      .child(div().pl(66).text_size(10.5).text_color(mood).child(words[a.status] + (a.since === null ? "" : ` \u00b7 ${age(Date.now() - a.since)}`))))
    .when(Boolean(game), el => el
      .child(v_flex().gap(4)
        .child(game.stamina ? bar(t, "STAMINA", game.stamina.share, t[strength[game.stamina.mood]], `${amount(game.stamina.left)} left`)
          : h_flex().gap(8).child(div().w(58).flex_none().text_size(10).font_semibold().text_color(t.ansi2).child("CONTEXT")).child(div().text_size(10.5).text_color(t.muted).child(`${amount(stats.context)} tokens`)))
        .child(bar(t, "XP", game.xp, t.accent, `${amount(game.toNext)} to level ${game.level + 1}`)))
      .child(h_flex().gap(5).child(count("ORDERS", String(stats.prompts), t.ansi12)).child(count("WRITTEN", amount(stats.written), t.ansi10)).child(count("READ", amount(stats.fresh + stats.cached), t.ansi13))))
    .child(div().text_size(10.5).text_color(t.muted).child(`\u201c${role.line}\u201d`)));
}

// The sidebar: every ship's captain and workspace, with the crew below.
export function crewCards(t, ships, sails, names, narrow, open, visit, film, hint) {
  const now = Date.now();
  const boss = ship => {
    const { mood, target } = captain(ship.members), name = names.get(ship.id), title = captainTitle(name, ship.name);
    return {
      name: captainShort(name), color: t[loud[mood]] ?? (target ? t.done : t.muted), calls: mood === "blocked" || mood === "error",
      face: size => captainFace(film, ship.id, mood, sails.get(ship.id), size),
      tip: `${title} \u00b7 go to ${target ? target.name : "this workspace"}`, go: () => target ? open(target) : visit(ship.id),
    };
  };

  if (narrow) return v_flex().id("crew-rail").relative().size_full().min_h(0).py(6).gap(4).items_center().overflow_y_scrollbar().mode("hover")
    .child(spare(sails))
    .children(ships.flatMap(ship => {
      const faces = ship.members.map(a => hint(a, div().id("rail-" + a.address).rounded(7).border(1)
        .border_color(t[loud[a.status]] ?? t.border).when(a.focused, el => el.bg(t.selected)).cursor_pointer()
        .on_click(() => open(a)).child(picture(film, a, 32))));
      if (ship.id === null) return faces;
      const { color, tip, go, face } = boss(ship);
      return [div().id("rail-captain-" + ship.id).rounded(7).border(1).border_color(color).tooltip(tip).cursor_pointer().on_click(go).child(face(32)), ...faces];
    }));

  const sailor = a => hint(a, card(t, "card-" + a.address, a.status === "blocked" ? t.blocked : a.status === "error" ? t.ansi5 : null, a.focused)
    .ml(14).px(6).py(2).gap(7).rounded(6).text_size(11.5).line_height(1.3).on_click(() => open(a))
    .child(picture(film, a, 30))
    .child(v_flex().flex_1().min_w(0)
      .child(h_flex().gap(6).items_center()
        .child(div().flex_none().font_semibold().text_color(t.foreground).child(a.whoName))
        .child(div().flex_1().min_w(0).truncate().text_size(10.5).text_color(t[loud[a.status]] ?? t.dim).child(words[a.status]))
        .when(a.since !== null, el => el.child(div().flex_none().text_size(10.5).text_color(t.dim).child(age(now - a.since)))))
      .child(div().truncate().text_color(t.foreground).child(a.name))));

  return v_flex().id("crew-cards").relative().size_full().min_h(0).px(8).pt(8).pb(8).gap(5).text_size(12.5).overflow_y_scrollbar().mode("hover")
    .child(spare(sails))
    .children(ships.flatMap((ship, i) => {
      const crew = ship.members.map(sailor);
      if (ship.id === null) return crew;
      const { name, color, calls, tip, go, face } = boss(ship);
      return [card(t, "card-captain-" + ship.id, calls ? color : ship.active ? t.input : null, false).when(i > 0, el => el.mt(7)).tooltip(tip).on_click(go)
        .child(face(44))
        .child(v_flex().flex_1().min_w(0)
          .child(div().truncate().font_semibold().text_color(t.foreground).child(name))
          
          .child(h_flex().gap(5).text_size(11.5)
            .child(div().min_w(0).truncate().text_color(t.muted).child(ship.name))
            .child(div().flex_none().text_color(color).child("\u00b7 " + report(ship.members))))), ...crew];
    }));
}
