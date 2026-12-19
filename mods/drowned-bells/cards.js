import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { age, captain, captainCard, captainShort, captainTitle, cardBox, cardStandby, portrait, report, strip } from "./model.js";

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

// The sidebar: every ship's captain and workspace, with the crew below.
export function crewCards(t, ships, sails, names, narrow, open, visit, film) {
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
      const faces = ship.members.map(a => div().id("rail-" + a.address).rounded(7).border(1)
        .border_color(t[loud[a.status]] ?? t.border).when(a.focused, el => el.bg(t.selected)).cursor_pointer()
        .tooltip(`${a.whoName} \u00b7 ${a.label} \u00b7 ${words[a.status]}`).on_click(() => open(a)).child(picture(film, a, 32)));
      if (ship.id === null) return faces;
      const { color, tip, go, face } = boss(ship);
      return [div().id("rail-captain-" + ship.id).rounded(7).border(1).border_color(color).tooltip(tip).cursor_pointer().on_click(go).child(face(32)), ...faces];
    }));

  const sailor = a => card(t, "card-" + a.address, a.status === "blocked" ? t.blocked : a.status === "error" ? t.ansi5 : null, a.focused)
    .ml(14).px(6).py(2).gap(7).rounded(6).text_size(11.5).line_height(1.3).tooltip(a.name).on_click(() => open(a))
    .child(picture(film, a, 30))
    .child(v_flex().flex_1().min_w(0)
      .child(h_flex().gap(6).items_center()
        .child(div().flex_none().font_semibold().text_color(t.foreground).child(a.whoName))
        .child(div().flex_1().min_w(0).truncate().text_size(10.5).text_color(t[loud[a.status]] ?? t.dim).child(words[a.status]))
        .when(a.since !== null, el => el.child(div().flex_none().text_size(10.5).text_color(t.dim).child(age(now - a.since)))))
      .child(div().truncate().text_color(t.foreground).child(a.name)));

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
