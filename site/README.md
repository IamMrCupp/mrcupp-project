# site/

The Astro version of mrcupp.com, being built next to the Hugo one in `sitecode/`. **It isn't live yet** — the container image still comes from Hugo.

Write posts and pages in `sitecode/content/` as usual. Every build here converts them again, so `src/content/` and `public/` are generated and ignored by Git. Don't edit them.

## Run it

Needs Node 22 (`.nvmrc`).

```
cd site
npm ci
npm run dev
```

## Check it against Hugo

```
npm test
npm run build
npm run check:links
npm run check:browser   # needs Chrome
hugo --source ../sitecode --destination /tmp/hugo-out
npm run check:parity -- /tmp/hugo-out
```

The parity check compares every file, then each page's title, date, text, heading anchors, links and images. What Astro doesn't build yet is listed at the top of `scripts/parity.mjs`, with the issue that adds it. The check fails when something on that list isn't missing any more, so the list only gets shorter.

The browser check opens every page at phone and desktop width and looks for accessibility problems, sideways scrolling and requests to other sites. It also works the menus by mouse, touch and keyboard.

## Where things are

- `src/data/site.ts` — the menu, social links and site title
- `src/styles/theme.css` — colors, type and layout
- `src/layouts/`, `src/components/` — page templates

## Embeds

Shortcodes become directives in plain Markdown:

```md
:amzn[YIHUA 948-II]{asin="B07RNL7YT9"}
:ali[Nozzle set]{item="1005001234567890"}
::soundcloud{track="2397087048"}
::soundcloud{playlist="1342914016"}
::instagram{id="DdVBnCxGKUm" caption="SDJA BBQ"}
::instagram{id="DJmgI3DJqON" embed="true"}
::cta{href="https://yolorepair.com/" label="Visit yolorepair.com"}
::figure{src="/img/audiophore-logo.png" alt="Audiophore"}
```

One colon goes inside a sentence, two go on a line of their own. A misspelled `::name`, a missing attribute or a bad value fails the build and says where.

- Affiliate IDs live in `src/data/affiliate.mjs`, and only there.
- `::instagram` is a plain link card. Adding `embed="true"` shows the real post, which loads Meta's script on that page.
- `::cta` also takes `outline="true"`, and `::figure` takes `class` and `caption`.
