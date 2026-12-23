# IamMrCupp - Website Project

This is my personal and professional website. My career and hobbies almost always overlap in many areas.

It's an [Astro](https://astro.build/) site served by nginx, and it lives in [`site/`](site/README.md). All the posts and pages are Markdown.

`sitecode/` is the old Hugo version. Nothing uses it — it's only here in case I need to go back.

### Local development

```
gh repo clone IamMrCupp/mrcupp-project
cd mrcupp-project/site
npm ci
npm run dev
```

### Production

- PRs are REQUIRED for all changes, and both checks have to pass
- **Merging a PR publishes it.** GitHub Actions builds the image and pushes it to ghcr.io, then Flux rolls it out to k8s — about ten minutes, start to finish
- The release PR is only for version numbers and the changelog. Merge it whenever

### Undoing a change

Revert the PR and merge that. No release needed.
