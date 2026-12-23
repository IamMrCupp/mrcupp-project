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

- PRs are REQUIRED for all changes
- Merging the release PR tags a version, and GitHub Actions builds the image and pushes it to ghcr.io
- Flux sees the new image and rolls it out to k8s

### Going back to an older version

Revert the PR and release. The revert has to be a `fix:` or `feat:` commit, or no release gets cut.
