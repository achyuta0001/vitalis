# Vitalis

**You already got your Fitbit data into Claude. This is the dashboard for it.**

For people who have already set up a GCP project with the Google Health API and an MCP server in front of it, such as a Cloudflare Worker. Vitalis is one HTML file that runs as a Claude artifact and calls the connector you already have. No extra backend, build step or API key.

| Today | Sleep | Body |
|---|---|---|
| ![Today](docs/today.png) | ![Sleep](docs/sleep.png) | ![Body](docs/body.png) |

The screenshots use made-up data. Recovery, strain, sleep, stress, vitals, body age, a journal and a coach are all in there.

**[Read the full explainer, with a live demo](https://achyuta0001.github.io/vitalis/docs/)**, or download the repo and open `docs/index.html`.

## You need

- a Fitbit or Pixel Watch syncing to Google Health
- a GCP project with the Google Health API and an OAuth client
- an MCP server in front of it, added to Claude as a connector
- a Claude account that can create artifacts

The Worker and the GCP setup are not included.

## Set it up

1. Check that your server offers `daily_summary`, `sleep`, `exercises`, `heart_rate` and `profile`, in the shapes described in [docs/connector.md](docs/connector.md).
2. If your connector isn't called `Fitbit`, change `CONNECTOR` in `index.html` and the server name in `capabilities.json`.
3. Give Claude both files and ask: "Create an artifact from this index.html, and declare the capabilities in capabilities.json."
4. Open it and allow the connector.

Your server's address and Google credentials never go in these files.

## Pin it

- **Claude Duet:** in the phone app's Make tab, open the three-dot menu on Vitalis and choose **Add to tab bar** or **Pin**.
- **ChatGPT Dots (experimental):** your Worker can serve the page as a ChatGPT app, and you ask your dot to open it. We found no documented way to pin it there. See [docs/chatgpt.md](docs/chatgpt.md).

## Good to know

The scores are home-made, not WHOOP's or Fitbit's, and they are not medical advice. Not affiliated with Fitbit, Google, WHOOP, Apple, OpenAI or Anthropic.

MIT licence.
