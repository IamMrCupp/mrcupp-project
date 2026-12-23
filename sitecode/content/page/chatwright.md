---
title: Chatwright
subtitle: Stream chat that goes both ways — read it on the overlay, answer it from the dock
comments: false
project:
  group: streaming
  order: 2
  summary: "Twitch and YouTube chat in one feed, with a dock to answer both from. One small executable; runs with OBS or as a Castwright plugin."
---

### Links
- Source: [github.com/castwright/chatwright](https://github.com/castwright/chatwright) (MIT)
- Downloads: [GitHub releases](https://github.com/castwright/chatwright/releases) — one
  executable per platform, Linux, macOS and Windows
- Part of [Castwright](/page/castwright/), and it runs with OBS too
- Where it comes from: the [multichat fork](/page/multichat/), and
  [megarohas's original](https://github.com/megarohas/megarohas_multichat)

### About
The bench streams to Twitch and YouTube at once, which means two chats. Chatwright pulls
them into one feed: a transparent overlay for the stream, a control panel, a dock you can
reply from, and one form that sets the stream title, category and tags on both platforms at
once. It runs on your own machine and talks only to the platforms you stream on.

It's a Go port of my [multichat fork](/page/multichat/): **same pages, same `config.json`,
same behaviour, as one small executable with nothing to install** — no Node, no runtime
folder, no start scripts. If you run multichat today, drop Chatwright into the same folder
and it picks up where multichat left off: sources, reply targets and sign-ins carry over, and
the overlay and dock URLs in OBS don't change.

The chat reading, the overlay and the panel are megarohas's design. The reply dock, the stream
info panel, the viewer bar and the loopback-only default came from the fork. Both are MIT, and
megarohas's copyright notice stays in the licence.

It went by duplexchat until 2.0, when it was renamed to sit with Castwright. Swap the
executable and carry on — same files, same port, same URLs.

### What it does
- **One chat, in arrival order** — Twitch emotes (including BTTV, FFZ and 7TV), YouTube custom
  emoji, Super Chats and Super Stickers, memberships, subs, raids and role badges.
- **Moderation is respected.** Deleted messages and bans come off the overlay too.
- **Reply from the dock** to Twitch, YouTube or both, or click a line to answer on the
  platform it came from.
- **Twitch events** — follows, channel-point redemptions and hype trains, plus polls,
  predictions, shoutouts and the rest if you want them, as lines in the chat.
- **Ignored chatters** — bots and anyone else you pick stay off the overlay.
- **Themes** for the overlay and the dock: a few built in, your own as plain CSS, or made in
  the theme editor and switched live.

Reading needs no keys and no sign-in. Replying and stream info are opt-in, one platform at a
time.

### With Castwright
Castwright doesn't read chat itself; Chatwright does it for it. As a plugin it feeds the
engine's chat stream, offers the overlay as a browser source and the reply dock as a booth
dock, and turns the dock's controls into actions a Stream Deck key can call. While Castwright
is live on YouTube, Chatwright takes YouTube chat from the engine's own feed instead of
polling, so lines arrive as YouTube pushes them, at no extra quota — and replies go to the
broadcast the engine is actually live on, so a stale source list can't put the wrong chat on
screen.
