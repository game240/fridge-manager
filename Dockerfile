FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN pnpm install --frozen-lockfile
COPY . .
RUN printf 'DATABASE_URL="file:/app/data/fridge.db"\nACCESS_CODE="change-me"\nPORT=3000\n' > .env && pnpm --filter fridge-manager-backend prisma:generate && pnpm build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/backend/node_modules ./backend/node_modules
COPY --from=build /app/backend/dist ./backend/dist
COPY --from=build /app/backend/prisma ./backend/prisma
COPY --from=build /app/frontend/dist ./frontend/dist
COPY --from=build /app/backend/package.json ./backend/package.json
RUN mkdir -p /app/data
EXPOSE 3000
CMD ["sh", "-c", "./backend/node_modules/.bin/prisma migrate deploy --schema backend/prisma/schema.prisma && node backend/dist/src/main.js"]

