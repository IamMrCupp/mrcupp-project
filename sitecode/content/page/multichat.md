---
title: multichat
subtitle: Now Chatwright — the fork's reply dock lives on there
comments: false
---

### Links
- Fork: [github.com/IamMrCupp/megarohas_multichat](https://github.com/IamMrCupp/megarohas_multichat)
  (MIT)
- Upstream: [megarohas/megarohas_multichat](https://github.com/megarohas/megarohas_multichat)
- What replaced it on the bench: [Chatwright](/page/chatwright/)

### What happened to it
multichat was megarohas's merged Twitch and YouTube chat overlay, which I forked to add the
answering half: a reply dock with one box for both chats, a viewer-count bar, and a
loopback-only default. **All of the reading, the overlay and the panel were megarohas's work.**

The fork has since been ported to Go as **[Chatwright](/page/chatwright/)** — the same pages,
the same `config.json` and the same behaviour as one small executable, with no Node to
install. It's what the bench runs now, as a plugin for [Castwright](/page/castwright/) and
with OBS.

If you run the fork today, Chatwright drops into the same folder and picks up where it left
off: your sources, reply targets and sign-ins carry over, and the overlay and dock URLs don't
change.
