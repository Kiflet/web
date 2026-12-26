# The web app as it is deployed: Next.js's standalone server. The Node release
# is the one CI uses (.github/workflows/ci.yml): change them together. Not
# Alpine: pnpm 12 crashes there.
FROM node:24-slim AS build
WORKDIR /src
RUN npm install --global pnpm@12.16.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/tokens/package.json packages/tokens/
# @kiflet/api needs a GitHub token to read, which stays out of every layer.
RUN --mount=type=secret,id=github_token,required=true \
  export NODE_AUTH_TOKEN="$(cat /run/secrets/github_token)" && \
  export NPM_CONFIG_USERCONFIG=/tmp/npmrc && \
  echo '//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}' > /tmp/npmrc && \
  pnpm install --frozen-lockfile
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /src/.next/standalone ./
COPY --from=build /src/.next/static ./.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
