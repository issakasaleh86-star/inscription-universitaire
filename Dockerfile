FROM node:22 AS front
ENV NPM_CONFIG_FETCH_RETRIES=5 NPM_CONFIG_FETCH_RETRY_MINTIMEOUT=20000 NPM_CONFIG_FETCH_RETRY_MAXTIMEOUT=120000 NPM_CONFIG_MAXSOCKETS=2
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22
ENV NPM_CONFIG_FETCH_RETRIES=5 NPM_CONFIG_FETCH_RETRY_MINTIMEOUT=20000 NPM_CONFIG_FETCH_RETRY_MAXTIMEOUT=120000 NPM_CONFIG_MAXSOCKETS=2
WORKDIR /app/backend
COPY --from=front /app/frontend/package.json /tmp/attente-front.json
COPY backend/package*.json ./
COPY backend/prisma ./prisma
RUN npm ci
RUN npx prisma generate
COPY backend/ ./
COPY --from=front /app/frontend/dist /app/frontend/dist
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && node server.js"]
