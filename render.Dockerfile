FROM node:20-slim

RUN apt-get update && apt-get install -y \
  chromium \
  libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 \
  libcups2 libdrm2 libdbus-1-3 libexpat1 \
  libxcb1 libxkbcommon0 libx11-6 libxcomposite1 \
  libxdamage1 libxext6 libxfixes3 libxrandr2 \
  libgbm1 libpango-1.0-0 libcairo2 libasound2 \
  --no-install-recommends \
  && rm -rf /var/lib/apt/lists/*

ENV PUPPETEER_SKIP_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

WORKDIR /app

COPY server/pdf-converter.ts ./server/pdf-converter.ts
COPY lib/reportCard/generatePdf.ts ./lib/reportCard/generatePdf.ts
COPY package.json ./

RUN npm install --omit=dev express puppeteer tsx

EXPOSE 3001

CMD ["npx", "tsx", "server/pdf-converter.ts"]
