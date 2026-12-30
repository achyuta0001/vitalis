# Worker add-on

Adds a hosted dashboard, a morning message and the feed for the iPhone widget to a Cloudflare Worker that can already read Google Health. Each piece stays off until you set its variable.

| Piece | Turn it on with |
|---|---|
| Hosted dashboard | `VITALIS_PASSWORD`, 16 or more characters |
| iPhone widget feed | `VITALIS_WIDGET_TOKEN`, 24 or more characters |
| Morning message | `VITALIS_MESSAGE_URL`, plus a cron trigger |

## Try it on made-up data

From the root of this repo:

```sh
cp worker/.dev.vars.example worker/.dev.vars   # then fill in a password
npm run dev
```

Open `http://localhost:8787/vitalis`.

## Add it to your Worker

1. Clone this repo inside your Worker's `src` folder, as `src/vitalis`.
2. Copy the two `[[rules]]` blocks from `wrangler.toml` into yours.
3. Connect it to the functions behind your five MCP tools. Each takes the tool's input and returns the shape in [docs/connector.md](../docs/connector.md).

```js
import { createVitalis } from './vitalis/worker/src/vitalis.js';

const vitalis = createVitalis({
  source: env => ({
    daily_summary: input => yourDailySummary(env, input),
    sleep: input => yourSleep(env, input),
    exercises: input => yourExercises(env, input),
    heart_rate: input => yourHeartRate(env, input),
    profile: input => yourProfile(env, input),
  }),
});

export default {
  async fetch(request, env, ctx) {
    return (await vitalis.fetch(request, env)) ?? yourHandler.fetch(request, env, ctx);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(vitalis.morning(env));
  },
};
```

If your Worker exports an `OAuthProvider`, that is `yourHandler`.

4. Store the secrets you want, then deploy:

```sh
npx wrangler secret put VITALIS_PASSWORD
npx wrangler secret put VITALIS_WIDGET_TOKEN
npx wrangler secret put VITALIS_MESSAGE_URL
```

5. Set these as plain variables: `VITALIS_TIME_ZONE` (such as `Europe/London`), `VITALIS_WAKE` (`07:00`) and `VITALIS_GOAL_MINUTES` (`480`).

## Morning message

Add a cron trigger, in UTC, for a time when your watch has usually synced:

```toml
[triggers]
crons = ["0 7 * * *"]
```

Set `VITALIS_MESSAGE_FORMAT` to match your address:

| Service | Format | Address |
|---|---|---|
| ntfy | `plain` | Your topic's address |
| Slack | `slack` | An incoming webhook |
| Discord | `discord` | A webhook |
| Telegram | `telegram` | `https://api.telegram.org/bot<token>/sendMessage?chat_id=<id>` |

The message names a vital sign only if it has been outside your usual range for three days. **It contains health data,** so choose somewhere private. On ntfy's public server, anyone who knows the topic name can read it.

If you already have a `scheduled` handler, call `vitalis.morning(env)` from it for this cron only.

## Scores as an MCP tool

Lets Claude, and the [skill](../skill/), read the finished scores:

```js
server.registerTool(
  'vitalis_scores',
  { title: 'Vitalis scores', description: "Today's recovery, strain, sleep, vitals, alerts and weekly averages.", inputSchema: {}, annotations: { readOnlyHint: true } },
  async () => ({ content: [{ type: 'text', text: JSON.stringify(await vitalis.summary(env)) }] }),
);
```

## Security

- This puts health data on the internet. Use a long, random password, for example from `openssl rand -base64 24`.
- Wrong passwords are slowed down but not locked out. For more protection, put Cloudflare Access in front of `/vitalis`, or add a rate limiting rule for `/vitalis/login`. Leave `/vitalis/api/today` out of Access, or the widget can't reach it.
- Changing the password signs every device out.
- Vitalis stores no readings on the Worker. The hosted dashboard keeps its journal in your browser, so it doesn't sync with the one in Claude.
- The coach only works in Claude.
