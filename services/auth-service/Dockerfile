FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --production

COPY src ./src

ENV PORT=4001
EXPOSE 4001

CMD ["node", "src/index.js"]

