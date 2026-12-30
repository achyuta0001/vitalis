# iPhone widget

Runs in [Scriptable](https://scriptable.app), a free app, so you don't need an Apple developer account.

1. Add the [Worker add-on](../worker/) and set `VITALIS_WIDGET_TOKEN`.
2. In Scriptable, make a new script called Vitalis and paste in `vitalis.js`.
3. Run it once. Enter your address, such as `https://example.com/vitalis`, and the token. They are kept in the iPhone's keychain, not in the script.
4. Add a Scriptable widget to your Home or Lock Screen, then choose Vitalis as its script.

It asks for new data about every 30 minutes, but iOS decides when widgets really refresh.

The token only opens the daily summary. It can't open the dashboard. If your phone is lost, change the token on the Worker.

**Tested against a stand-in for Scriptable, not yet on a real iPhone.** Please open an issue if something looks off.
