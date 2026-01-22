FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --only=production

COPY src ./src
COPY .env.example ./

EXPOSE 8080

CMD ["npm", "start"]
