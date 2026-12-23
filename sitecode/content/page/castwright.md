---
title: Castwright
subtitle: Live streaming and production, built so the stream stays up
comments: false
project:
  group: streaming
  order: 1
  summary: "live streaming and production built around one rule: the stream stays up. Every source is its own process, one encode fans out to every platform, and it imports from OBS. Engine, desktop booth, and plugins. Pre-1.0, and in use."
  status: "Pre-1.0, in use"
  featured: 1
  menu: true
---

### Links
- Org: [github.com/castwright](https://github.com/castwright)
- Engine: [castwright/castwright](https://github.com/castwright/castwright)
  (AGPL-3.0-or-later; the plugin API is MIT OR Apache-2.0)
- Booth: [castwright/booth](https://github.com/castwright/booth) (AGPL-3.0-or-later)
- Plugins: [Chatwright](/page/chatwright/) and
  [Announcewright](https://github.com/castwright/announcewright) (both MIT),
  [Spritewright](https://github.com/castwright/spritewright) (AGPL-3.0)
- Write-up: [Castwright: Streaming Software That Stays Up](/post/2026-12-20-castwright/)

### About
It started as "OBS crashed mid-set again" and turned into an actual project. **Castwright is
built around one rule: the stream stays up.** A source dies, a browser overlay hangs, a
plugin falls over, and the program output keeps rolling with the dead piece marked offline.
Crash isolation beats features.

It's not an OBS clone. The scope comes from one real rig — [the repair bench](/page/electronics-streaming/),
which streams live — and the answer to everything else is no until it isn't.

### How it's built
- **Every source is isolated.** Cameras and capture cards, screen and window capture, SRT
  and RTSP network cameras, browser pages: each runs as its own supervised process. One
  dies, the program doesn't, and it comes back on its own when it can. Interfaces and
  cameras can drop and return without a restart.
- **Encode once, fan out.** One encode per canvas feeds Twitch, YouTube (or any RTMP(S)
  platform) and a local recording. Each destination has its own buffer and its own
  reconnects, so a flaky platform never takes the others down with it.
- **The engine is headless; the UI is a client.** The booth, a script, a tablet browser and
  a Stream Deck all get the same API. Every token is scoped, so a Stream Deck or an overlay
  box gets only what it uses.
- **Plugins are programs, not libraries.** A plugin is its own process, in any language,
  with its own scoped token, and the engine restarts it if it dies. Nothing loads into the
  engine, so a bad plugin can't take the stream down.
- **Your existing setup keeps working.** OBS scene collections import, and Stream Deck,
  Touch Portal and Streamer.bot keep talking obs-websocket.
- **Sized for the machine it runs on.** It's measured on a 4 GB integrated GPU at a working
  bench, not a gaming rig.

Under the hood: Rust, GStreamer for capture and hardware encode, a wgpu compositor (Vulkan on
Linux, Metal on macOS), and a tokio/axum WebSocket control API.

### What's in it
- **[castwright](https://github.com/castwright/castwright)** — the engine. A mixer with
  buses and a headphone monitor, music that ducks under the mic, camera controls straight
  from the kernel (and the EMEET PIXY's and Mevo's own controls), scene switch rules that
  can follow the scope arm or the app in focus, built-in stream events and overlays (alerts,
  goals, a leaderboard) for Twitch, YouTube, StreamElements, Streamlabs, Ko-fi, Buy Me a
  Coffee and Patreon, shareable themes, and a Stream Deck plugin.
- **[booth](https://github.com/castwright/booth)** — where you run the show from. A native
  Qt (PySide6) app with scenes, a scene editor with camera controls, the mixer, preview,
  docks, chat, a hit list, polls, stats and a plugin manager. It runs no media itself; it
  connects to an engine on this machine or another.
- **[Chatwright](/page/chatwright/)** — chat that goes both ways, Twitch and YouTube in one
  feed with a dock you can reply from. Castwright doesn't read chat itself; Chatwright does
  it for it.
- **[Announcewright](https://github.com/castwright/announcewright)** — one "I'm live" message to
  Discord, Bluesky, Threads, Facebook, Instagram, Twitch and YouTube chat at once, with a
  preview per platform and a retry for any post that didn't land. Secrets stay in the OS
  keyring. It runs as a Castwright plugin or on its own.
- **[Spritewright](https://github.com/castwright/spritewright)** — chat avatars that walk
  around on stream. Viewers get one when they chat, dress it with `!avatar` and `!color`, and
  a raid walks in from the left with its party behind it. A Linux-friendly stand-in for
  Stream Avatars, as a Castwright plugin or next to OBS with Chatwright. New.
- **[Questwright](https://github.com/castwright/questwright)** — an idle RPG your viewers play
  while they watch, with the same hero on Twitch, YouTube, Kick, Discord and IRC. It's the
  game out of [annoybots](/page/annoybots/), split off to grow up on its own. Early, and not
  stream-ready yet.

### Against OBS
I ran OBS and Castwright head to head on the bench — same scenes, same encode, same
measurements — then fixed what each run found and ran it again. In the latest run Castwright
matched OBS on CPU (1.40 cores against 1.41) and on what viewers get, and used about 90 MiB
less VRAM. In an overnight run with two destinations and a browser renderer killed three
times, neither app lost a frame, and the whole bench ran at 43% CPU with Castwright against
66% with OBS. [The full write-up is in the README](https://github.com/castwright/castwright#against-obs).

### Status, honestly
**Pre-1.0, and in use.** It runs the bench stream to Twitch and YouTube. Linux (KDE Plasma
on Wayland, Ubuntu 26.04) is what runs the show. A macOS engine builds and ships, signed and
notarized, but Mac work is paused; Windows isn't started. Releases land often — expect rough
edges, and pin a version if you depend on one.

Each engine release carries an Ubuntu `.deb`, a universal macOS bundle and `SHA256SUMS`; the
booth has its own `.deb` and `.dmg`.
