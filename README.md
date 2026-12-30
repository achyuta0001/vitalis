# Vitalis

**You already got your Fitbit data into Claude. This is the dashboard for it.**

You set up the GCP project, turned on the Google Health API, sorted out OAuth and deployed an MCP server on a Cloudflare Worker. Now Claude can read your watch, but all you get is chat replies. Vitalis is the missing front end: one HTML file that runs as a Claude artifact and calls the connector you already have.

It shows recovery, strain, sleep stages, stress, overnight vitals, a body age estimate and a habit journal, plus a coach you can ask. There's no extra backend, build step or API key.

| Today | Sleep | Body |
|---|---|---|
| ![Today](docs/today.png) | ![Sleep](docs/sleep.png) | ![Body](docs/body.png) |

The screenshots use made-up data.

## Is this for you?

**Yes, if you already have:**

- a Fitbit or Pixel Watch syncing to Google Health
- a GCP project with the Google Health API and an OAuth client
- an MCP server in front of it, on a Cloudflare Worker or any other host
- that server added to Claude as a connector, and a Claude account that can create artifacts

**Not yet, if you're starting from zero.** This repo doesn't include the Worker or a guide to setting up GCP. You can still open `index.html` in a browser and look around with sample data.

```
Watch -> Google Health API (your GCP project) -> MCP server (your Worker) -> Claude -> Vitalis
```

## Set it up

1. **Match the tools.** Vitalis calls five read-only tools: `daily_summary`, `sleep`, `exercises`, `heart_rate` and `profile`. Compare yours with [docs/connector.md](docs/connector.md). If your Worker already passes Google's field names through, you may only need to rename tools or wrap the results.
2. **Match the name.** If your connector isn't called `Fitbit` in Claude, change `CONNECTOR` near the top of the script in `index.html`, and the server name in `capabilities.json`.
3. **Create the artifact.** Give Claude both files and ask: "Create an artifact from this index.html, and declare the capabilities in capabilities.json."
4. **Open it** and allow the connector when asked.

Your Worker's address and your Google credentials never go in these files. The page asks Claude for the connector by name, and Claude makes the call.

If your tools have different names or shapes, you can also give Claude `docs/connector.md` and your Worker's code and ask it to add what's missing.

## Where your data goes

- Readings are fetched when you open the page and kept in memory. None are written into the page.
- Journal entries are saved in the artifact's own database, under your user ID.
- Your wake time and sleep goal are saved in your browser.
- The coach sends a short summary of your numbers to Claude, only when you ask it something.

## How the scores work

All of these are home-made. They are not WHOOP's or Fitbit's scores.

- **Recovery (0 to 100):** heart rate variability 40%, resting heart rate 25%, sleep against your goal 25%, breathing rate 10%. All but sleep are compared with your own last 30 days. It needs at least three earlier nights.
- **Strain (0 to 100):** `100 * (1 - exp(-(zone minutes + steps / 500) / 80))`.
- **Stress:** how far your waking heart rate sits above resting, leaving out logged workouts. Walking, heat and caffeine count too.
- **Body age:** turns mortality risk differences from published studies into years. It shows a number after 21 nights. The studies are linked in the page.

## Not medical advice

These are wellness estimates from a wrist sensor. They can't diagnose anything. If something feels wrong, see a doctor.

This project is not affiliated with Fitbit, Google, WHOOP, Apple or Anthropic.

## Licence

MIT
