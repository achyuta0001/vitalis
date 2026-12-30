# Claude skill

Lets you ask about your recovery, training or sleep in any Claude chat. A script works out the scores, so Claude doesn't guess them.

1. Zip the `vitalis` folder, so that the zip contains `vitalis/SKILL.md`.
2. Add it to Claude as a skill. Your plan needs skills and code execution turned on.
3. Make sure your health connector is on, then ask "how recovered am I?"

**If you also use the Worker add-on,** add the `vitalis_scores` tool from [worker/README.md](../worker/README.md#scores-as-an-mcp-tool). The skill then skips copying your data and is faster.

Without it, Claude copies a month of daily numbers into a small table for the script. It is told to check its copying, but the tool is more reliable.
