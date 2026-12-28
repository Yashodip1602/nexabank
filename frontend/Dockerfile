# ─────────────────────────────────────────
# Stage 1 – Build React app
# ─────────────────────────────────────────
FROM node:20-alpine AS builder
LABEL maintainer="sufyanwithcode <https://github.com/sufyanwithcode>"
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
ARG REACT_APP_API_URL=http://localhost:5000/api
ARG REACT_APP_APP_NAME=NexaBank
ENV REACT_APP_API_URL=$REACT_APP_API_URL
ENV REACT_APP_APP_NAME=$REACT_APP_APP_NAME

RUN npm run build

# ─────────────────────────────────────────
# Stage 2 – Serve with Nginx
# ─────────────────────────────────────────
FROM nginx:1.25-alpine AS runner
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
