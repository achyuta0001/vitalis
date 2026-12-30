# Vitalis in ChatGPT and Dots (experimental)

ChatGPT can't open a Claude artifact. It can show a page that your own MCP server sends it, and a dot uses the same plugins as the rest of ChatGPT. So your Worker serves `dashboard/index.html`, and the page calls your five tools through ChatGPT.

**The page side has only been tested against a stand-in for ChatGPT, and the server code below is an untested sketch.** Adapt it to your Worker. OpenAI's guide is at https://developers.openai.com/plugins/build/chatgpt-ui

## 1. Serve the page from your Worker

Copy `dashboard/index.html` into your Worker's source as `vitalis.html`, then register it with your MCP server:

```ts
import page from "./vitalis.html";

const URI = "ui://vitalis/index.html";

server.registerResource("vitalis", URI, {}, async () => ({
  contents: [{ uri: URI, mimeType: "text/html;profile=mcp-app", text: page }],
}));

server.registerTool(
  "open_vitalis",
  {
    title: "Open Vitalis",
    description: "Show the health dashboard.",
    inputSchema: {},
    annotations: { readOnlyHint: true },
    _meta: { ui: { resourceUri: URI }, "openai/outputTemplate": URI },
  },
  async () => ({ content: [{ type: "text", text: "Vitalis is open." }] }),
);
```

The page calls your five data tools itself, so add `"openai/widgetAccessible": true` to the `_meta` of each one, and mark them read-only.

## 2. Add the Worker to ChatGPT

In ChatGPT on the web, open Plugins, add a custom MCP server and enter your Worker's address. Which plans allow this, and what they allow, is up to OpenAI.

## 3. Ask for it

Ask your dot, or any chat, to "open Vitalis".

## What's different from Claude

- **Pinning:** we found no documented way to pin a custom app to a dot. Ask for it by name instead.
- **Journal:** it doesn't save here. It uses the Claude artifact's database.
- **Coach:** your question and a summary of your numbers go to the chat, so ChatGPT answers them.
- **Privacy:** your readings pass through ChatGPT, not Claude.
