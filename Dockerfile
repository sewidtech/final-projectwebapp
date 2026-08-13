# Multi-stage build: serve static assets with nginx
FROM nginx:1.27-alpine AS builder

# Remove default nginx config
RUN rm -rf /etc/nginx/conf.d/*

# Copy application files
COPY proj/ /usr/share/nginx/html/

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost/home.html || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
