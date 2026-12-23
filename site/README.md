# site/

mrcupp.com, built with Astro and served by nginx.

- **Posts** are in `src/content/post/`, **pages** in `src/content/page/`. The file name is the address.
- **Images and downloads** are in `public/`. `public/img/x.png` is `/img/x.png` on the site.

## Run it

Needs Node 22 (`.nvmrc`).

```
cd site
npm ci
npm run dev
```

## Check it

```
npm test
npm run build
npm run check:links
npm run check:browser   # needs Chrome
npm run check:editor    # needs Chrome
```

The browser check opens every page at phone and desktop width and looks for accessibility problems, sideways scrolling and requests to other sites. It also works the menus by mouse, touch and keyboard.

The editor check edits a few real posts and writes a new one, on a copy, and fails if saving changes any text it shouldn't.

One more check runs against a server, either the image or the live site:

```
npm run check:served -- https://mrcupp.com
```

It asks for every address in `test/old-urls.txt`, which is everything the old Hugo site had, and checks redirects, missing pages, file types and caching. **Don't remove an address from that list without adding a redirect in `nginx/default.conf`.**

## The editor

[mrcupp.com/admin/](https://mrcupp.com/admin/) edits posts and pages from a browser. It's [Sveltia CMS](https://sveltiacms.app/), served from here rather than a CDN.

- **Saving opens a pull request.** Nothing is public until it's published, and publishing waits for the checks.
- **Text opens as Markdown.** The rich text view is one click away, but it rewrites some lists, rules and code blocks when it saves. Use it for new posts, not old ones.
- **Signing in takes two steps:** Cloudflare Access, then a fine-grained GitHub token for this repo with Contents and Pull requests set to read and write. The browser remembers the token.
- **No scripts from other sites, on any page.** They could read that token. `nginx/headers.conf` blocks them, so embeds have to be frames.

`cms/config.js` says what can be edited, and `cms/embeds.js` has the embed buttons. A new front matter key or embed needs adding there too.

To edit the files in this folder instead, with no token:

```
npm run cms   # then open http://localhost:4322/admin/ in Chrome
```

It doesn't update itself. Watch the [release notes](https://github.com/sveltia/sveltia-cms/releases) for security fixes, change the version in `package.json`, and run the editor check.

## Where things are

- `src/data/home.json` — the words on the homepage
- `src/data/site.ts` — the menu, social links and site title
- `src/lib/feeds.ts` — what goes in the RSS feeds
- `src/styles/theme.css` — colors, type and layout
- `src/layouts/`, `src/components/` — page templates
- `cms/` — the editor
- `nginx/` — redirects, caching and the 404 page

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

A project with a repo but no page goes in `src/data/projects-elsewhere.json`.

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
- `::instagram` is a plain link card. Adding `embed="true"` shows the real post in a frame, which loads Instagram on that page.
- `::cta` also takes `outline="true"`, and `::figure` takes `class` and `caption`.
