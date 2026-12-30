# Vitalis

**You already got your Fitbit data into Claude. This is what to do with it.**

For people who have already set up a GCP project with the Google Health API and an MCP server in front of it, such as a Cloudflare Worker. Take the pieces you want and leave the rest. None needs a paid developer account.

| Today | Sleep | Body |
|---|---|---|
| ![Today](docs/today.png) | ![Sleep](docs/sleep.png) | ![Body](docs/body.png) |

The screenshots use made-up data. **[See the live demo and full explainer](https://achyuta0001.github.io/vitalis/docs/)**, or download the repo and open `docs/index.html`.

## Pick your pieces

| Piece | What you get | Needs |
|---|---|---|
| **[Dashboard](#dashboard)** | Recovery, strain, sleep, stress, vitals, body age, a journal and a coach, inside Claude | Your connector |
| **[Claude skill](skill/)** | Ask "should I train today?" in any chat and get real scores | Your connector |
| **[Hosted dashboard](worker/)** | The same page at your own address, behind a password | Code added to your Worker |
| **[Morning message](worker/#morning-message)** | Recovery, strain target and bedtime in Slack, Discord, Telegram or ntfy | Code added to your Worker |
| **[iPhone widget](widget/)** | Home and Lock Screen widget through Scriptable, a free app | Code added to your Worker |

Not sure? Start with the dashboard. All of them use the same scoring code, in [`core/scores.mjs`](core/scores.mjs), and tests check that they agree.

## You need

- a Fitbit or Pixel Watch syncing to Google Health
- a GCP project with the Google Health API and an OAuth client
- an MCP server in front of it, added to Claude as a connector, that offers the tools in [docs/connector.md](docs/connector.md)

The code that signs in to Google and reads your data is not included.

## Dashboard

1. If your connector isn't called `Fitbit`, change `CONNECTOR` in `dashboard/index.html` and the server name in `dashboard/capabilities.json`.
2. Give Claude both files and ask: "Create an artifact from this index.html, and declare the capabilities in capabilities.json."
3. Open it and allow the connector.

To keep it close in **Claude Duet**, open the three-dot menu on it in the phone app's Make tab and choose **Add to tab bar** or **Pin**. For **ChatGPT and Dots**, see [docs/chatgpt.md](docs/chatgpt.md) (experimental, and it can't be pinned there as far as we know).

## Good to know

The scores are home-made, not WHOOP's or Fitbit's, and they are not medical advice. Not affiliated with Fitbit, Google, WHOOP, Apple, OpenAI, Cloudflare, Scriptable or Anthropic.

Run the tests with `npm test` (Node 20 or later).

MIT licence.
