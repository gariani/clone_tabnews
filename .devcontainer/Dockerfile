FROM node:24-bookworm

WORKDIR /curso.dev

USER root

RUN apt-get update && \
    apt-get install -y curl nano postgresql sudo tree jq telnet && \
    rm -rf /var/lib/apt/lists/*

USER node

EXPOSE "3000"

CMD ["sleep", "infinity"]