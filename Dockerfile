# Image de production de Foliorive, pour le VPS (voir deploy/ et README, section 7).
# Les variables NEXT_PUBLIC_* sont figées au build : elles sont passées en arguments.

FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG STORE_CURRENCY=eur
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
    STORE_CURRENCY=$STORE_CURRENCY \
    NEXT_OUTPUT=standalone \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S foliorive && adduser -S foliorive -G foliorive
COPY --from=build --chown=foliorive:foliorive /app/.next/standalone ./
COPY --from=build --chown=foliorive:foliorive /app/.next/static ./.next/static
COPY --from=build --chown=foliorive:foliorive /app/public ./public
USER foliorive
EXPOSE 3000
CMD ["node", "server.js"]
