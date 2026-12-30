# What your connector must return

Use this to check the MCP server you already run. It doesn't matter where it's hosted, as long as Claude can reach it and it offers the five read-only tools below.

Each tool returns JSON, with the field names used by the Google Health API v4. Extra fields are ignored. Missing readings can be left out, and the page shows a gap.

Dates are `YYYY-MM-DD`. Times are local, with no offset, such as `2030-01-02T06:50`. End dates are inclusive, except `end` in `heart_rate`.

| Tool | Input | Largest range the page asks for |
|---|---|---|
| `daily_summary` | `start_date`, `end_date` | 31 days |
| `sleep` | `start_date`, `end_date` | 61 days |
| `exercises` | `start_date`, `end_date` | 61 days |
| `heart_rate` | `start`, `end`, `window_minutes` | 1 day in 10-minute windows |
| `profile` | none | |

The values below are made up.

## daily_summary

```json
{ "days": [ {
  "date": "2030-01-02",
  "steps": { "countSum": 7200 },
  "activeZoneMinutes": { "sumInFatBurnHeartZone": 20, "sumInCardioHeartZone": 30, "sumInPeakHeartZone": 0 },
  "heartRate": { "beatsPerMinuteAvg": 74 },
  "restingHeartRate": { "beatsPerMinute": 60 },
  "heartRateVariability": { "averageHeartRateVariabilityMilliseconds": 48.5 },
  "respiratoryRate": { "breathsPerMinute": 14.6 },
  "oxygenSaturation": { "averagePercentage": 96.8 },
  "sleepTemperatureDerivations": { "nightlyTemperatureCelsius": 33.8 },
  "vo2Max": { "vo2Max": 44 }
} ] }
```

Cardio and peak zone minutes should already be counted double, as Fitbit does. A day with no `heartRate` counts as not worn, so it gets no strain score.

## sleep

```json
{ "sessions": [ {
  "interval": { "startTime": "2030-01-01T23:05", "endTime": "2030-01-02T06:50" },
  "type": "STAGES",
  "metadata": { "mainSleep": true },
  "summary": {
    "minutesInSleepPeriod": 465, "minutesAsleep": 435, "minutesAwake": 30,
    "stagesSummary": [
      { "type": "AWAKE", "minutes": 30 }, { "type": "LIGHT", "minutes": 265 },
      { "type": "DEEP", "minutes": 75 }, { "type": "REM", "minutes": 95 }
    ]
  }
} ] }
```

A night belongs to the day it ends on. With any `type` other than `STAGES`, the page shows the total only.

## exercises

```json
{ "sessions": [ {
  "interval": { "startTime": "2030-01-02T18:10", "endTime": "2030-01-02T18:42" },
  "displayName": "Run",
  "activeDuration": "1920s",
  "metricsSummary": { "caloriesKcal": 310, "distanceMillimeters": 5000000, "averageHeartRateBeatsPerMinute": 150, "activeZoneMinutes": 40 }
} ] }
```

## heart_rate

```json
{ "windows": [ { "start": "2030-01-02T00:00", "beatsPerMinuteAvg": 58 } ] }
```

## profile

```json
{ "profile": { "age": 30 } }
```

`age` is only used for body age and as context for the coach.
