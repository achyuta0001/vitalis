// The scoring used everywhere in Vitalis. No dependencies and no network.
// data: { days, sessions, age } in the shapes described in docs/connector.md
const pad = n => String(n).padStart(2, '0');
export const plus = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const hm = m => { m = Math.round(m); return Math.floor(m / 60) + 'h ' + pad(m % 60) + 'm'; };
export const clock = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return (h % 12 || 12) + ':' + pad(m % 60) + (h < 12 ? ' am' : ' pm'); };
const num = x => typeof x === 'number' && isFinite(x) && x > 0 ? x : null;
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const sd = a => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)) : 0; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), phi = z => 1 / (1 + Math.exp(-1.7 * z)), r0 = Math.round;

const read = {
  hrv: d => num(d?.heartRateVariability?.averageHeartRateVariabilityMilliseconds),
  rhr: d => num(d?.restingHeartRate?.beatsPerMinute),
  resp: d => num(d?.respiratoryRate?.breathsPerMinute),
  spo2: d => num(d?.oxygenSaturation?.averagePercentage),
  temp: d => num(d?.sleepTemperatureDerivations?.nightlyTemperatureCelsius),
};
const zone = d => { const z = d?.activeZoneMinutes || {}; return (z.sumInFatBurnHeartZone || 0) + (z.sumInCardioHeartZone || 0) + (z.sumInPeakHeartZone || 0); };
const steps = d => d?.steps?.countSum || 0, worn = d => !!num(d?.heartRate?.beatsPerMinuteAvg);
const curve = (p, x) => { if (x <= p[0][0]) return Math.log(p[0][1]); for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i], t = (x - a) / (c - a); return Math.log(b) * (1 - t) + Math.log(d) * t; } return Math.log(p.at(-1)[1]); };
const STEP = [[3553, 1], [5801, .6], [7842, .55], [10901, .47]], ACT = [[0, 1], [75, .8], [225, .69], [375, .63], [600, .61]];
export const word = s => s >= 67 ? 'Ready to push' : s >= 34 ? 'Keep it steady' : 'Take it easy';
const target = s => s >= 67 ? [55, 80] : s >= 34 ? [30, 55] : [0, 30];

export function scorer({ days = [], sessions = [] }, { today, goal = 480 }) {
  const D = Object.fromEntries(days.map(d => [d.date, d]));
  const asleep = {};
  for (const s of sessions) if (s.interval?.endTime && s.summary) { const k = s.interval.endTime.slice(0, 10); asleep[k] = (asleep[k] || 0) + (s.summary.minutesAsleep || 0); }
  // Share of time in bed spent asleep, from the last 14 nights that have stages.
  const nights = Array.from({ length: 14 }, (_, i) => plus(today, -i)).map(k => { const a = sessions.filter(s => s.interval?.endTime?.slice(0, 10) === k && s.summary); const m = a.find(s => s.metadata?.mainSleep) || a[0]; return m?.type === 'STAGES' && m.summary.minutesInSleepPeriod ? asleep[k] / m.summary.minutesInSleepPeriod : null; }).filter(Boolean);
  const efficiency = mean(nights) || .92;
  const prior = (k, f, n = 30) => { const a = []; for (let i = 1; i <= n; i++) { const v = f(D[plus(k, -i)]); if (v) a.push(v); } return a; };
  const strain = k => D[k] && worn(D[k]) ? r0(100 * (1 - Math.exp(-(zone(D[k]) + steps(D[k]) / 500) / 80))) : null;
  function recovery(k) {
    const d = D[k], hrv = read.hrv(d), rhr = read.rhr(d), resp = read.resp(d), n = asleep[k];
    const bh = prior(k, read.hrv).map(Math.log), br = prior(k, read.rhr), bp = prior(k, read.resp);
    if (!hrv || !rhr || bh.length < 3) return null;
    const p = [
      { name: 'Heart rate variability', weight: 40, value: hrv.toFixed(0) + ' ms', usual: Math.exp(mean(bh)).toFixed(0) + ' ms', s: phi((Math.log(hrv) - mean(bh)) / Math.max(sd(bh), .1)) },
      { name: 'Resting heart rate', weight: 25, value: r0(rhr) + ' bpm', usual: r0(mean(br)) + ' bpm', s: phi((mean(br) - rhr) / Math.max(sd(br), 2)) },
    ];
    if (n != null) p.push({ name: 'Sleep', weight: 25, value: hm(n), usual: hm(goal) + ' goal', s: clamp((n / goal - .5) / .5, 0, 1) });
    if (resp && bp.length > 2) p.push({ name: 'Breathing rate', weight: 10, value: resp.toFixed(1) + ' a min', usual: mean(bp).toFixed(1) + ' a min', s: clamp(1.3 - Math.abs(resp - mean(bp)) / Math.max(sd(bp), 1) * .45, 0, 1) });
    return { day: k, nights: bh.length, parts: p, score: clamp(r0(100 * p.reduce((s, x) => s + x.s * x.weight, 0) / p.reduce((s, x) => s + x.weight, 0)), 1, 99) };
  }
  const debt = k => { let t = 0; for (let i = 6; i >= 0; i--) { const n = asleep[plus(k, -i)]; if (n != null) t = Math.max(0, t + goal - n); } return t; };
  const V = [['Resting heart rate', 'rhr', 'bpm', 0, 2], ['Heart rate variability', 'hrv', 'ms', 0, 3], ['Breathing rate', 'resp', 'a min', 1, 1], ['Blood oxygen', 'spo2', '%', 1, 1], ['Skin temperature', 'temp', '°C', 1, .3]];
  const vitals = k => V.map(([name, f, unit, dp, floor]) => {
    const v = read[f](D[k]), b = prior(k, read[f]);
    if (!v) return { name, value: null, state: 'no reading' };
    if (b.length < 4) return { name, value: v.toFixed(dp) + ' ' + unit, state: 'learning' };
    const s = Math.max(sd(b), floor) * 2, lo = mean(b) - s, hi = Math.min(f === 'spo2' ? 100 : 1e9, mean(b) + s);
    return { name, value: v.toFixed(dp) + ' ' + unit, usual: lo.toFixed(dp) + ' to ' + hi.toFixed(dp), state: v < lo ? 'below' : v > hi ? 'above' : 'usual' };
  });
  function bodyAge(age) {
    const ks = Array.from({ length: 30 }, (_, i) => plus(today, -i)), get = f => ks.map(f).filter(x => x != null);
    const rh = get(k => read.rhr(D[k])), sl = get(k => asleep[k]), full = ks.filter(k => k !== today && worn(D[k]) && read.rhr(D[k]));
    if (!age || !rh.length || !full.length || !sl.length) return null;
    if (rh.length < 21) return { nights: rh.length, needed: 21 };
    const h = mean(sl) / 60, wk = mean(full.map(k => zone(D[k]))) * 7, st = mean(full.map(k => steps(D[k]))), Y = 8 / Math.LN2;
    const sum = Math.log(1.09) / 10 * (mean(rh) - 70) + .5 * (curve(STEP, st) - curve(STEP, 5000)) + .5 * (curve(ACT, wk) - curve(ACT, 75)) + (h < 7 ? Math.log(1.06) * (7 - h) : h > 9 ? Math.log(1.13) * (h - 9) : 0);
    const delta = clamp(sum * Y, -10, 10);
    return { nights: rh.length, age: +(age + delta).toFixed(1), delta: +delta.toFixed(1) };
  }
  return { D, asleep, efficiency, strain, recovery, debt, vitals, bodyAge, steps: k => steps(D[k]), zone: k => zone(D[k]) };
}

// One plain summary. The Worker, the widget, the morning message and the skill all use this.
export function summarise(data, { today, goal = 480, wake = '07:00' }) {
  const s = scorer(data, { today, goal }), day = [0, 1, 2].map(i => plus(today, -i)).find(s.recovery), r = day && s.recovery(day);
  const strain = s.strain(today), debt = s.debt(today), [wh, wm] = wake.split(':').map(Number), need = goal + Math.min(60, debt / 4) + (strain || 0) * .3;
  const vitals = s.vitals(day || today), alerts = [];
  vitals.forEach((v, i) => { if (v.state === 'above' || v.state === 'below') { const run = [0, 1, 2].every(n => s.vitals(plus(day || today, -n))[i].state === v.state); if (run) alerts.push(`${v.name} has been ${v.state} your usual range for three days.`); } });
  const sorted = r && [...r.parts].sort((a, b) => (b.s - .5) * b.weight - (a.s - .5) * a.weight);
  const week = o => Array.from({ length: 7 }, (_, i) => plus(today, -1 - i - o)), avg = (ks, f) => { const a = ks.map(f).filter(x => x != null); return a.length ? r0(mean(a)) : null; };
  const wk = o => { const ks = week(o); return { recovery: avg(ks, k => s.recovery(k)?.score), asleep_min: avg(ks, k => s.asleep[k]), strain: avg(ks, s.strain), steps: avg(ks, k => s.D[k]?.steps ? s.steps(k) : null) }; };
  return {
    today,
    recovery: r ? { score: r.score, day, current: day === today, word: word(r.score), earlier_nights: r.nights, helped: sorted[0].name, held_back: sorted.at(-1).s < .42 ? sorted.at(-1).name : null, parts: r.parts.map(({ s: x, ...p }) => ({ ...p, score: r0(x * 100) })) } : null,
    strain: { score: strain, target: r ? target(r.score) : null, zone_minutes: s.zone(today), steps: s.steps(today) },
    sleep: { asleep_min: s.asleep[today] ?? null, goal_min: goal, debt_min: r0(debt), bed_by: clock(wh * 60 + wm - need / s.efficiency) },
    vitals, alerts, body_age: s.bodyAge(data.age),
    trend: Array.from({ length: 7 }, (_, i) => plus(today, i - 6)).map(k => ({ date: k, recovery: s.recovery(k)?.score ?? null, strain: s.strain(k), asleep_min: s.asleep[k] ?? null })),
    week: { this: wk(0), before: wk(7) },
    note: 'Home-made wellness scores, not medical readings.',
  };
}

export function message(x) {
  const r = x.recovery, L = [];
  if (!r) L.push('No recovery score yet. It needs last night plus three earlier nights.');
  else {
    L.push(`${r.current ? 'Recovery' : `Latest recovery (${r.day}, today hasn't synced)`}: ${r.score}. ${r.word}.`);
    L.push(`${r.helped} helped most${r.held_back ? `, ${r.held_back.toLowerCase()} held you back` : ''}.`);
    L.push(`Strain target: ${x.strain.target[0]} to ${x.strain.target[1]}.`);
  }
  if (x.sleep.asleep_min != null) L.push(`Slept ${hm(x.sleep.asleep_min)}.`);
  L.push(`In bed by ${x.sleep.bed_by} tonight.`);
  if (x.alerts.length) L.push(...x.alerts, 'If you feel unwell, see a doctor.');
  return L.join('\n');
}
