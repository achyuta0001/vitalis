// node run.mjs data.csv --today YYYY-MM-DD [--age 30] [--goal 480] [--wake 07:00]
// Columns: date,steps,zone_min,rhr,hrv,resp,spo2,temp,asleep_min   Leave a cell empty when there is no reading.
import { readFileSync } from 'node:fs';
import { summarise } from './scores.mjs';
const [file, ...rest] = process.argv.slice(2), opt = n => { const i = rest.indexOf('--' + n); return i < 0 ? undefined : rest[i + 1]; };
const fail = m => { console.error(m); process.exit(1); };
if (!file || !/^\d{4}-\d\d-\d\d$/.test(opt('today') || '')) fail('Usage: node run.mjs data.csv --today YYYY-MM-DD [--age 30] [--goal 480] [--wake 07:00]');
const COLS = ['date', 'steps', 'zone_min', 'rhr', 'hrv', 'resp', 'spo2', 'temp', 'asleep_min'], [head, ...lines] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
if (head.trim() !== COLS.join(',')) fail('First line must be: ' + COLS.join(','));
const days = [], sessions = [], seen = new Set();
lines.forEach((line, i) => {
  const c = line.split(',').map(x => x.trim());
  if (c.length !== COLS.length || !/^\d{4}-\d\d-\d\d$/.test(c[0])) fail(`Line ${i + 2} needs ${COLS.length} values, starting with a date`);
  if (seen.has(c[0])) fail(`${c[0]} appears twice`); seen.add(c[0]);
  const n = c.slice(1).map((x, j) => { if (x === '') return null; const v = Number(x); if (!isFinite(v) || v < 0) fail(`Line ${i + 2}: ${COLS[j + 1]} is not a number`); return v; });
  const [steps, zone, rhr, hrv, resp, spo2, temp, asleep] = n, d = { date: c[0] };
  if (steps != null) d.steps = { countSum: steps };
  if (zone != null) d.activeZoneMinutes = { sumInFatBurnHeartZone: zone };
  if (rhr != null) { d.restingHeartRate = { beatsPerMinute: rhr }; d.heartRate = { beatsPerMinuteAvg: rhr }; }
  if (hrv != null) d.heartRateVariability = { averageHeartRateVariabilityMilliseconds: hrv };
  if (resp != null) d.respiratoryRate = { breathsPerMinute: resp };
  if (spo2 != null) d.oxygenSaturation = { averagePercentage: spo2 };
  if (temp != null) d.sleepTemperatureDerivations = { nightlyTemperatureCelsius: temp };
  days.push(d);
  if (asleep != null) sessions.push({ interval: { endTime: c[0] + 'T07:00' }, summary: { minutesAsleep: asleep } });
});
console.log(JSON.stringify(summarise({ days, sessions, age: Number(opt('age')) || undefined }, { today: opt('today'), goal: Number(opt('goal')) || 480, wake: opt('wake') || '07:00' }), null, 1));
