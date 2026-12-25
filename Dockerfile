# Optional: builds a self-contained image of the showcase. docker-compose.yml does NOT use this file;
# it mounts ./site into the stock nginx image instead. Build with: docker build -t pkm-innovation-web .
FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-basic-auth.sh /docker-entrypoint.d/40-basic-auth.sh
COPY site/ /usr/share/nginx/html/
EXPOSE 80
