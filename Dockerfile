FROM docker.io/library/node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

RUN npm install --global pnpm@12.23.0

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod=false --config.strict-dep-builds=false

COPY tsconfig.json drizzle.config.ts ./
COPY src ./src
COPY seed ./seed
COPY db ./db
COPY assets ./assets

USER node
CMD ["node", "--import", "tsx", "src/bot.ts"]
