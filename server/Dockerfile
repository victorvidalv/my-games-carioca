# El servicio del Carioca. Se arma desde la raíz del repositorio:  docker build -f server/Dockerfile .
# Node trae el servidor web y SQLite; lo único que se instala es `ws`, para las salas del multijugador.
FROM node:26-alpine
WORKDIR /app
COPY package.json ./
COPY server/package.json server/package-lock.json ./server/
RUN npm ci --prefix server --omit=dev --ignore-scripts
COPY js ./js
COPY server ./server
ENV NODE_ENV=production DATA_DIR=/data PORT=8080
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s CMD wget -qO- http://127.0.0.1:8080/salud || exit 1
CMD ["node", "server/index.js"]
