// Le temps passé depuis START, chaque jour. Pour changer l'heure de départ : ces deux nombres.
const START = { hour: 21, minute: 30 };
const HOUR = 3600000, STEPS = [3, 6, 9, 12, 15, 18, 21, 24];

const M = Modifier;
const K = { ground: ColorProvider("#F3D350", "#2F2601"), ink: ColorProvider("#261F01", "#F7F2DF"), soft: ColorProvider("#564802", "#C4BDA1"), accent: ColorProvider("#564700", "#E2C65B"), onAccent: ColorProvider("#FFFFFF", "#2F2601"), track: ColorProvider("#C8AD3F", "#5F5736") };
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : 0.6), 0) * s <= room * 0.92) ?? 20;
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const lane = (K, share, head, says) => Box(M.fillMaxWidth().height(36).semantics({ contentDescription: says }), { contentAlignment: Alignment.CenterStart }, Box(M.fillMaxWidth().height(12).background(K.track, CircleShape)), Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically }, Box(M.weight(Math.max(0.001, share || 0)).height(12).background(K.accent, RoundedCornerShape({ topStart: 6, bottomStart: 6 }))), Box(M.size(36).background(K.accent, CircleShape), { contentAlignment: Alignment.Center }, head), Spacer(M.weight(Math.max(0.001, 1 - (share || 0))))));

// Le dernier START passé (offset 0), ou celui de n jours plus tard, à l'heure du téléphone.
const startAt = (now, offset = 0) => {
  const d = new Date(now), today = new Date(d.getFullYear(), d.getMonth(), d.getDate(), START.hour, START.minute).getTime();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset - (today > now ? 1 : 0), START.hour, START.minute).getTime();
};
const clock = ms => { const d = new Date(ms); return d.getHours() + "h" + String(d.getMinutes()).padStart(2, "0"); };
const NAME = "Depuis " + START.hour + "h" + String(START.minute).padStart(2, "0");
const hours = ctx => Math.floor((ctx.now - startAt(ctx.now)) / HOUR);
const share = ctx => (ctx.now - startAt(ctx.now)) / (startAt(ctx.now, 1) - startAt(ctx.now));

widget = {
  initialState: {},
  refreshMinutes: 360,
  // La lune avance toutes les heures. Les secondes, elles, sont tenues par le téléphone.
  timeline(ctx) {
    const from = startAt(ctx.now), next = startAt(ctx.now, 1), marks = [];
    for (let at = from; marks.length < 30; at += HOUR) if (at > ctx.now) marks.push(at);
    return [...new Set([...marks, next])].sort((a, b) => a - b).map(at => ({ at, state: {} }));
  },
  lockScreen: {
    circular: ctx => Box(M.fillMaxSize().padding(4).semantics({ contentDescription: NAME + ", " + hours(ctx) + " h passées" }), { contentAlignment: Alignment.Center },
      CircularProgressIndicator(M.fillMaxSize(), { progress: share(ctx), color: Color.White, trackColor: Color(0x40FFFFFF) }),
      Column(M.padding(8), { horizontalAlignment: Alignment.CenterHorizontally }, Icon("moon", M.size(14)), Text(hours(ctx) + " h", { fontSize: 15, fontWeight: 700, lineHeight: 17, letterSpacing: 0, maxLines: 1 }))),
    rectangular: ctx => Column(M.fillMaxSize().padding({ horizontal: 18 }), { verticalArrangement: Arrangement.Center },
      Text(NAME, { fontSize: 12, letterSpacing: 0, maxLines: 1 }),
      Text(hours(ctx) < 1 ? "Moins d’1 h" : "Plus de " + hours(ctx) + " h", { fontSize: ctx.width < 150 ? 14 : 17, fontWeight: 700, letterSpacing: 0, maxLines: 1 })),
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), room = W - 2 * E, from = startAt(ctx.now), flat = H < 160, high = H >= 280;
    const size = heroSize("00:00:00", (flat ? room * 0.6 : ctx.size === "wide" ? room - 100 : room) / Math.min(ctx.fontScale, 1.15), flat ? 28 : 48);
    const head = Column({ verticalArrangement: Arrangement.spacedBy(4) },
      say(NAME, W < 170 ? 13 : 15, FontWeight.Normal, K.soft),
      Chronometer({ base: from, color: K.ink, fontSize: size, fontWeight: FontWeight.Bold, fontFamily: FontFamily.Default }));
    const track = lane(K, share(ctx), Icon("moonFilled", M.size(20), { tint: K.onAccent }), hours(ctx) + " heures passées sur 24");
    const ends = Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, say("0 h", 13, FontWeight.Normal, K.soft), say("24 h", 13, FontWeight.Normal, K.soft));
    const shape = Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) }, track, ends);
    if (flat) return Surface({ color: K.ground, contentColor: K.ink }, Row(M.fillMaxSize().padding({ horizontal: E }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) }, head, Box(M.weight(1), track)));
    // Les paliers : le prochain d'abord, les passés à la fin.
    const passed = h => from + h * HOUR <= ctx.now, next = STEPS.find(h => !passed(h)) ?? 24;
    const coming = Column({ verticalArrangement: Arrangement.spacedBy(4), horizontalAlignment: Alignment.End }, say("Ensuite", 13, FontWeight.Normal, K.soft), say(next + " h à " + clock(from + next * HOUR), 13, FontWeight.Bold, K.ink));
    const top = ctx.size === "wide" ? Row(M.fillMaxWidth(), Box(M.weight(1), head), coming) : head;
    if (!high) return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), top, Spacer(M.weight(1)), shape));

    const rows = [...STEPS.filter(h => !passed(h)), ...STEPS.filter(passed)];
    const k = Math.min(rows.length, fits(H - 2 * E - 162, 36, ctx));
    const type = room < 130 ? 13 : 15;
    const row = h => {
      const now = h === next, ink = now ? K.ink : K.soft, weight = now ? FontWeight.Bold : FontWeight.Normal;
      return Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(room < 130 ? 4 : 8) },
        passed(h) ? Icon("check", M.size(20), { tint: K.soft, contentDescription: "Passé" }) : now ? Icon("arrowRight", M.size(20), { tint: K.accent, bold: true, contentDescription: "Prochain" }) : Spacer(M.size(20)),
        say(h + " h", type, weight, ink, M.weight(1)),
        say((room >= 200 ? "à " : "") + clock(from + h * HOUR), type, weight, ink));
    };
    return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), head, Spacer(M.height(16)), shape, Spacer(M.height(12)),
      LazyColumn(M.weight(1), items(rows, { key: h => "p" + h }, row))));
  },
};
