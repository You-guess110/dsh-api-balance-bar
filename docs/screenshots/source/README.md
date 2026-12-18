# README screenshot sources

These HTML/CSS files recreate the DSH interface look used by the README images. They are **documentation artwork**, not captures of a live account or local sessions.

All names, amounts, dates, and statistics are fictional demo values:

- `overview.html` — light and dark overview (`?theme=dark`), plus the missing-plugin dialog (`?dialog=1`)
- `settings.html` — General settings → Notifications → completion sound switch
- `context.html` — illustrative Context Insights page with the “返回会话 ←” bar state

Render with Chromium/Chrome at 1440×900 CSS pixels, for example:

```powershell
chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1440,900 `
  --screenshot=../overview-light.png "file:///.../overview.html"
```

Never replace these demo sources with screenshots containing real account or session data.
