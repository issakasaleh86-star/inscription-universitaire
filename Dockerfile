FROM node:22 AS front
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22
WORKDIR /app/backend
COPY backend/package*.json ./
COPY backend/prisma ./prisma
RUN npm ci
RUN npx prisma generate
COPY backend/ ./
COPY --from=front /app/frontend/dist /app/frontend/dist
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && node server.js"]