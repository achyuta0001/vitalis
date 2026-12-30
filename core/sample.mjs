// Made-up data in the connector's shapes, so every piece can run without a watch.
import { plus } from './scores.mjs';
export function sampleSource(today = new Date().toISOString().slice(0, 10)) {
  let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, g = (m, s) => m + s * (rnd() + rnd() + rnd() - 1.5), r = Math.round;
  const tm = m => 'T' + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), days = [], sessions = [], workouts = [];
  for (let i = 61; i >= 0; i--) {
    const k = plus(today, -i), run = i > 0 && rnd() < .4, asleep = r(g(445, 45)), awake = r(g(28, 14)), wake = r(g(410, 25)), from = wake - asleep - awake, deep = r(asleep * .17), rem = r(asleep * .22);
    sessions.push({ interval: { startTime: (from < 0 ? plus(k, -1) : k) + tm((from + 1440) % 1440), endTime: k + tm(wake) }, type: 'STAGES', metadata: { mainSleep: true }, summary: { minutesInSleepPeriod: asleep + awake, minutesAsleep: asleep, minutesAwake: awake, stagesSummary: [{ type: 'AWAKE', minutes: awake }, { type: 'DEEP', minutes: deep }, { type: 'REM', minutes: rem }, { type: 'LIGHT', minutes: asleep - deep - rem }] } });
    days.push({ date: k, steps: { countSum: r((g(6500, 2500) + (run ? 4500 : 0)) * (i ? 1 : .4)) }, activeZoneMinutes: { sumInFatBurnHeartZone: r(8 + rnd() * 18), sumInCardioHeartZone: run ? r(24 + rnd() * 24) : 0, sumInPeakHeartZone: 0 }, heartRate: { beatsPerMinuteAvg: 74 }, restingHeartRate: { beatsPerMinute: r(g(60, 2)) }, heartRateVariability: { averageHeartRateVariabilityMilliseconds: g(48, 7) }, respiratoryRate: { breathsPerMinute: g(14.5, .5) }, oxygenSaturation: { averagePercentage: g(96.8, .5) }, sleepTemperatureDerivations: { nightlyTemperatureCelsius: g(33.8, .3) }, vo2Max: { vo2Max: 44 } });
    if (run) workouts.push({ interval: { startTime: k + 'T18:10', endTime: k + 'T18:42' }, displayName: rnd() < .6 ? 'Run' : 'Strength training', activeDuration: '1920s', metricsSummary: { caloriesKcal: r(g(300, 50)), averageHeartRateBeatsPerMinute: r(g(148, 8)), activeZoneMinutes: r(g(36, 8)) } });
  }
  const windows = Array.from({ length: 96 }, (_, i) => ({ start: today + tm(i * 10), beatsPerMinuteAvg: r(i < 41 ? g(60, 3) : g(80, 9)) }));
  const between = (a, i, f) => a.filter(x => f(x) >= i.start_date && f(x) <= i.end_date);
  return {
    daily_summary: async i => ({ days: between(days, i, d => d.date) }),
    sleep: async i => ({ sessions: between(sessions, i, s => s.interval.endTime.slice(0, 10)) }),
    exercises: async i => ({ sessions: between(workouts, i, s => s.interval.startTime.slice(0, 10)) }),
    heart_rate: async () => ({ windows }),
    profile: async () => ({ profile: { age: 30 } }),
  };
}
