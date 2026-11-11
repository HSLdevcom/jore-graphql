FROM hsldevcom/infodevops-docker-base-images:1.1.0-24-node AS production

ENV NODE_ENV=production
ENV WORK=/usr/src/app

RUN mkdir -p ${WORK} && chown node:node ${WORK}
WORKDIR ${WORK}
USER node

COPY --chown=node:node package.json package-lock.json ${WORK}/
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node . ${WORK}

EXPOSE 5000

CMD ["node", "index.js"]
