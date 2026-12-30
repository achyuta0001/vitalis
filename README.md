# Vitalis

A one-file health dashboard for Claude. It reads your own wearable through a connector and shows recovery, strain, sleep, stress, overnight vitals, a body age estimate, a habit journal and a coach you can ask.

| Today | Sleep | Body |
|---|---|---|
| ![Today](docs/today.png) | ![Sleep](docs/sleep.png) | ![Body](docs/body.png) |

The screenshots use made-up data.

## Try it

Open `index.html` in a browser. Outside Claude it runs on sample data, so you can look around without a watch or an account.

## Use your own data

You need a Claude account that can create artifacts, and a connector (MCP server) that gives Claude your health data. **This repo does not include a connector.** The page works with any connector that offers the five tools in [docs/connector.md](docs/connector.md).

1. Add your connector to Claude.
2. If it isn't called `Fitbit`, change `CONNECTOR` near the top of the script in `index.html`, and the server name in `capabilities.json`.
3. Give Claude both files and ask: "Create an artifact from this index.html, and declare the capabilities in capabilities.json."
4. Open the artifact and allow the connector when asked.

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
