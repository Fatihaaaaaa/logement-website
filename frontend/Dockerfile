FROM node:25

WORKDIR /app
EXPOSE 8080

COPY ./package*.json ./
RUN npm install

COPY ./public/ ./public/
COPY ./src/ ./src/
COPY ./eslint.config.js ./index.html ./vite.config.js ./

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "8080"]
