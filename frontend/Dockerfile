# Frontend: the production build is produced on the host (npm run build),
# then served by Nginx. This avoids Node inside the image, which breaks on
# Windows-built node_modules (the .bin/tsc shim problem).
FROM nginx:alpine

COPY dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
