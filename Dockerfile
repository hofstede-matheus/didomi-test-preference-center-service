FROM node:24.15.0-alpine

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

COPY . .

COPY .env.example ./.env

EXPOSE 3001

CMD [ "npm", "run", "start:dev"]