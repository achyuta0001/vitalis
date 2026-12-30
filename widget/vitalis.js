// Vitalis widget for Scriptable, a free iPhone app. Needs the Worker add-on with VITALIS_WIDGET_TOKEN set.
// Run it once in Scriptable to enter your address and token. They are kept in the iPhone's keychain, not in this file.
const URL_KEY = 'vitalis.url', TOKEN_KEY = 'vitalis.token';
const C = { bg: Color.dynamic(new Color('#ffffff'), new Color('#1c1c1e')), ink: Color.dynamic(new Color('#000000'), new Color('#ffffff')), dim: Color.dynamic(new Color('#66666b'), new Color('#a1a1a8')) };
const tone = s => s == null ? '#8e8e93' : s >= 67 ? '#30d158' : s >= 34 ? '#ff9f0a' : '#ff453a';
const hm = m => m == null ? '-' : Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';

async function setup() {
  const a = new Alert();
  a.title = 'Vitalis';
  a.message = 'Your Worker address, such as https://example.com/vitalis, and the widget token.';
  a.addTextField('https://…/vitalis', Keychain.contains(URL_KEY) ? Keychain.get(URL_KEY) : '');
  a.addSecureTextField('Token');
  a.addAction('Save'); a.addCancelAction('Cancel');
  if (await a.present() === -1) return;
  const url = a.textFieldValue(0).trim().replace(/\/$/, ''), token = a.textFieldValue(1).trim();
  if (!url.startsWith('https://')) throw new Error('The address must start with https://');
  Keychain.set(URL_KEY, url); if (token) Keychain.set(TOKEN_KEY, token);
}

async function load() {
  if (!Keychain.contains(URL_KEY) || !Keychain.contains(TOKEN_KEY)) return { error: 'Open Scriptable and run this script to set it up.' };
  try {
    const r = new Request(Keychain.get(URL_KEY) + '/api/today');
    r.headers = { Authorization: 'Bearer ' + Keychain.get(TOKEN_KEY) }; r.timeoutInterval = 15;
    const x = await r.loadJSON();
    if (r.response.statusCode === 401) return { error: 'Wrong token. Run the script to change it.' };
    return x.error ? { error: x.error } : x;
  } catch { return { error: "Couldn't reach your Worker." }; }
}

function ring(score, size) {
  const k = 3, S = size * k, w = S * .11, c = new DrawContext();
  c.size = new Size(S, S); c.opaque = false; c.respectScreenScale = false;
  c.setStrokeColor(new Color('#8e8e93', .25)); c.setLineWidth(w); c.strokeEllipse(new Rect(w / 2, w / 2, S - w, S - w));
  c.setFillColor(new Color(tone(score)));
  const n = 200, R = (S - w) / 2, end = Math.round((score || 0) / 100 * n);
  for (let i = 0; i <= end && score; i++) { const a = i / n * 2 * Math.PI - Math.PI / 2; c.fillEllipse(new Rect(S / 2 + R * Math.cos(a) - w / 2, S / 2 + R * Math.sin(a) - w / 2, w, w)); }
  return c.getImage();
}

function text(stack, s, font, color = C.ink) { const t = stack.addText(String(s)); t.font = font; t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = .7; return t; }

function build(x, family) {
  const w = new ListWidget(); w.backgroundColor = C.bg; w.refreshAfterDate = new Date(Date.now() + 30 * 6e4);
  if (x.error) { const t = w.addText(x.error); t.font = Font.systemFont(13); t.textColor = C.ink; return w; }
  const r = x.recovery, score = r ? r.score : null;
  const face = (parent, size) => { const b = parent.addStack(); b.size = new Size(size, size); b.backgroundImage = ring(score, size); b.centerAlignContent(); text(b, score ?? '-', Font.boldRoundedSystemFont(size * .34)); };
  if (family === 'accessoryCircular') { const s = w.addStack(); face(s, 54); return w; }
  if (family === 'accessoryRectangular' || family === 'accessoryInline') { text(w, `Recovery ${score ?? '-'}`, Font.semiboldSystemFont(15)); if (r) text(w, r.word, Font.systemFont(13)); return w; }
  const row = w.addStack(); row.centerAlignContent();
  if (family === 'small') {
    row.addSpacer(); face(row, 88); row.addSpacer(); w.addSpacer(8);
    const t = text(w, r ? r.word : 'Learning', Font.semiboldSystemFont(14)); t.centerAlignText();
    const d = text(w, r && !r.current ? 'From an earlier day' : `Slept ${hm(x.sleep.asleep_min)}`, Font.systemFont(12), C.dim); d.centerAlignText();
    return w;
  }
  face(row, 108); row.addSpacer(16);
  const col = row.addStack(); col.layoutVertically(); col.spacing = 5;
  text(col, r ? r.word : 'Learning your normal', Font.semiboldSystemFont(17));
  if (r && !r.current) text(col, 'From an earlier day', Font.systemFont(12), C.dim);
  for (const [n, v] of [['Strain', `${x.strain.score ?? '-'}${x.strain.target ? ` of ${x.strain.target.join(' to ')}` : ''}`], ['Slept', hm(x.sleep.asleep_min)], ['In bed by', x.sleep.bed_by]]) {
    const l = col.addStack(); text(l, n, Font.systemFont(13), C.dim); l.addSpacer(8); text(l, v, Font.semiboldSystemFont(13));
  }
  row.addSpacer();
  return w;
}

if (config.runsInApp) await setup();
const widget = build(await load(), config.widgetFamily || 'medium');
if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(widget); else await widget.presentMedium();
Script.complete();
