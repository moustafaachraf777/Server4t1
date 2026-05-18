FROM node:21

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

# Railway TCP proxy target fallback. Local source runs default to 12345 unless
# GAMEPLAY_PORT is set explicitly.
EXPOSE 8788

CMD [ "node", "dist/src/main.js" ]
