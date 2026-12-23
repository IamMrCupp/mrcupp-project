---
title: "Castwright: Streaming Software That Stays Up"
subtitle: "OBS crashed mid-set one time too many, so the bench got its own streaming app"
date: 2026-12-20T09:00:00-08:00
tags: [ "castwright", "streaming", "rust", "electronics", "projects" ]
---

# The stream stays up

The bench streams to Twitch and YouTube at once: a microscope, a thermal camera, a Mevo over
SRT, a capture card, five window captures, alert overlays and a chat overlay, all on a small
box with a 4 GB integrated GPU. In OBS, any one of those having a bad night could take the
whole stream with it. A browser source hangs, a camera drops off USB, a plugin falls over —
and you're off air, or live with a frozen picture and no idea.

So I started over, with one rule: **the stream stays up.** That's
**[Castwright](/page/castwright/)**, and it's been running the bench stream this month.

## Crash isolation beats features

Every source in Castwright — a camera, an SRT feed, a browser page, a plugin — runs as its own
supervised process. When one dies, the program keeps rolling, the dead piece shows as
offline, and it comes back on its own when it can. A camera that drops off USB and returns
doesn't need a restart, and the log says how long it was out.

Output works the same way. Castwright encodes once and fans out to Twitch, YouTube and a local
recording, each with its own buffer and its own reconnects, so a flaky platform never takes
the others down.

The engine is headless. Everything goes through its API — the desktop booth, a script, a
tablet browser, a Stream Deck — and it speaks obs-websocket too, so existing Stream Deck and
Streamer.bot setups keep working. It imports OBS scene collections, and tells you what didn't
carry over.

## Measured, not guessed

I ran OBS and Castwright head to head on the bench, same scenes and same encode, fixed what
each run found, and ran it again. In the latest run Castwright matched OBS on CPU and on what
viewers get, and used about 90 MiB less VRAM. In an overnight run with two destinations and a
browser renderer killed three times on purpose, neither app lost a frame — and the whole bench
ran at 43% CPU with Castwright, against 66% with OBS.

## The pieces

- **[castwright](https://github.com/castwright/castwright)** — the engine. Rust on GStreamer,
  with a wgpu compositor.
- **[booth](https://github.com/castwright/booth)** — the desktop app you run the show from.
- **[Chatwright](/page/chatwright/)** — Twitch and YouTube chat in one feed, with a dock to
  answer both. It's the Go port of my [multichat](/page/multichat/) fork, and Castwright's chat
  plugin.
- **[Announcewright](https://github.com/castwright/announcewright)** — one "I'm live" post to Discord,
  Bluesky, Threads, Facebook, Instagram, Twitch and YouTube chat at once.
- **[Spritewright](https://github.com/castwright/spritewright)** — chat avatars that walk
  around on stream. Brand new.

Plugins are separate programs with their own scoped tokens, so a plugin that falls over can't
take the stream down either.

## Where it's at

Pre-1.0 and in use, with releases most days. Linux runs the show; the macOS engine ships but
Mac work is paused, and Windows isn't started. The engine and booth are AGPL-3.0, and the
plugin API is MIT or Apache-2.0, so plugins can be under any licence.

If you stream from a rig that's more workbench than gaming PC, have a look, and come watch it
hold up on [Twitch](https://www.twitch.tv/iammrcupp) or
[YouTube](https://www.youtube.com/@IamMrCupp).
