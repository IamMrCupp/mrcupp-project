# The build runs on the builder's own architecture: the output is plain files, so
# there's no reason to run npm under emulation for arm64. Images are pinned by tag and
# index digest; change both together. Keep the Node version the same as site/.nvmrc.
FROM --platform=$BUILDPLATFORM node:22.24.0-alpine3.24@sha256:c61d3350ca158f233d0089b94230c2225bbad04cf25d7c7b9f7dd1a113ff8a75 AS build
WORKDIR /src
ENV ASTRO_TELEMETRY_DISABLED=1
# Dependencies first, so this layer survives content changes.
COPY site/package.json site/package-lock.json ./
RUN npm ci --omit=dev
COPY site/astro.config.mjs site/tsconfig.json ./
COPY site/public/ public/
COPY site/cms/ cms/
COPY site/src/ src/
RUN npm run build

# Listens on port 80, which is where the cluster sends traffic.
FROM nginx:1.30.6-alpine@sha256:901e593c95dc85f5a729f5765516321366ef4ac401821431d408897e95287d0a AS prod
LABEL org.opencontainers.image.source="https://github.com/IamMrCupp/mrcupp-project"
COPY site/nginx/headers.conf site/nginx/admin-headers.conf /etc/nginx/snippets/
COPY site/nginx/default.conf /etc/nginx/conf.d/default.conf
# The image comes with pages of its own.
RUN rm /usr/share/nginx/html/*
COPY --from=build /src/dist/ /usr/share/nginx/html/
RUN nginx -t
