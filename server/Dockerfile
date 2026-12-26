# El servicio del Carioca. Se arma desde la raíz del repositorio:  docker build -f server/Dockerfile .
# Sin nada que instalar: Node trae el servidor web y SQLite.
FROM node:26-alpine
WORKDIR /app
COPY package.json ./
COPY js ./js
COPY server ./server
ENV NODE_ENV=production DATA_DIR=/data PORT=8080
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s CMD wget -qO- http://127.0.0.1:8080/salud || exit 1
CMD ["node", "server/index.js"]
