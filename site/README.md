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

The parity check compares:

- **Every file.** The two that moved on purpose are listed at the top of `scripts/parity.mjs`.
- **Every article's** title, date, text, heading anchors, links, images and embeds.
- **Every feed,** item by item. An item's address is also its ID, so if one changes, feed readers show an old post as new.
- **The sitemap and each page's share tags,** which decide what a shared link looks like.

The browser check opens every page at phone and desktop width and looks for accessibility problems, sideways scrolling and requests to other sites. It also works the menus by mouse, touch and keyboard.

## Where things are

- `src/data/home.json` — the words on the homepage
- `src/data/site.ts` — the menu, social links and site title
- `src/lib/feeds.ts` — what goes in the RSS feeds
- `src/styles/theme.css` — colors, type and layout
- `src/layouts/`, `src/components/` — page templates

## Projects

Add a `project` block to a page's front matter, and it shows up on the Projects page:

```yaml
project:
  group: streaming # from src/data/project-groups.json
  order: 1
  summary: "one or two sentences"
  status: "Public beta" # optional; only what the page itself says
  featured: 1 # optional; puts it on the homepage, in this position
  menu: true # optional; puts it in the Projects menu
```

A project with a repo but no page goes in `src/data/projects-elsewhere.json`. Until the cutover, Hugo's list in `sitecode/content/page/projects.md` is still typed by hand, so add it there too. The parity check fails if the two disagree.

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
