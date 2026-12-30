import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scorer, summarise, message, plus } from '../core/scores.mjs';
import { sampleSource } from '../core/sample.mjs';
const T = '2030-03-15', at = p => new URL('../' + p, import.meta.url), s = sampleSource(T);
const days = (await s.daily_summary({ start_date: plus(T, -61), end_date: T })).days, sessions = (await s.sleep({ start_date: plus(T, -61), end_date: T })).sessions;

test('the dashboard and the shared code give the same scores', () => {
  const page = readFileSync(at('dashboard/index.html'), 'utf8'), start = page.indexOf('const pad=n=>'), end = page.indexOf('/* ---- drawing ---- */');
  const logic = page.slice(start, end).replace(/^\$\('goal'\).*$/m, '').replace("const today=()=>iso(new Date())", `const today=()=>'${T}'`);
  const dash = new Function('$', 'localStorage', logic + ';return{set(d,x){D=Object.fromEntries(d.map(y=>[y.date,y]));S=x},recovery,strain,debt,bodyAge}')(() => ({ value: '480' }), { getItem: () => null, setItem() {} });
  dash.set(days, sessions); const core = scorer({ days, sessions }, { today: T });
  for (let i = 0; i < 50; i++) { const k = plus(T, -i); assert.equal(core.recovery(k)?.score, dash.recovery(k)?.score, k); assert.equal(core.strain(k), dash.strain(k)); assert.equal(core.debt(k), dash.debt(k).t); }
  assert.equal(core.bodyAge(30).delta, +dash.bodyAge(T, 30).delta.toFixed(1));
});
test('the skill has the current scoring code', () => assert.equal(readFileSync(at('skill/vitalis/scripts/scores.mjs'), 'utf8'), readFileSync(at('core/scores.mjs'), 'utf8')));
test('the skill script matches from a CSV', () => {
  const c = scorer({ days, sessions }, { today: T }), z = d => Object.values(d.activeZoneMinutes).reduce((a, b) => a + b, 0);
  const csv = ['date,steps,zone_min,rhr,hrv,resp,spo2,temp,asleep_min', ...days.slice(-31).map(d => [d.date, d.steps.countSum, z(d), d.restingHeartRate.beatsPerMinute, d.heartRateVariability.averageHeartRateVariabilityMilliseconds, d.respiratoryRate.breathsPerMinute, d.oxygenSaturation.averagePercentage, d.sleepTemperatureDerivations.nightlyTemperatureCelsius, c.asleep[d.date]].join(','))].join('\n');
  const f = join(mkdtempSync(join(tmpdir(), 'v-')), 'd.csv'); writeFileSync(f, csv);
  const out = JSON.parse(execFileSync('node', [at('skill/vitalis/scripts/run.mjs').pathname, f, '--today', T, '--age', '30']));
  assert.equal(out.recovery.score, c.recovery(T).score); assert.equal(out.strain.score, c.strain(T)); assert.equal(out.body_age.age, c.bodyAge(30).age);
});
test('bedtime uses measured sleep efficiency', () => { const c = scorer({ days, sessions }, { today: T }); assert.ok(c.efficiency > .85 && c.efficiency < 1); assert.equal(scorer({}, { today: T }).efficiency, .92); });
test('missing data gives no score rather than a made-up one', () => { const x = summarise({ days: [], sessions: [] }, { today: T }); assert.equal(x.recovery, null); assert.equal(x.strain.score, null); assert.match(message(x), /No recovery score yet/); });
test('an alert needs three days outside the usual range', () => {
  const up = n => days.map(d => d.date > plus(T, -n) ? { ...d, restingHeartRate: { beatsPerMinute: 85 } } : d), run = n => summarise({ days: up(n), sessions }, { today: T }).alerts.filter(a => a.startsWith('Resting'));
  assert.equal(run(2).length, 0); assert.equal(run(3).length, 1);
});
