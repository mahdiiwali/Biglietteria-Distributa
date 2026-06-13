# ==========================================
# STAGE 1: Build the React Application
# ==========================================
# We use node image to compile our TypeScript and React code into static files.
FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# We pass an environment variable telling the frontend to communicate with the backend
# via our standard reverse-proxy path or the backend container name.
ENV VITE_API_URL=http://localhost:5000
RUN npm run build

# ==========================================
# STAGE 2: Serve the Static Files via Nginx
# ==========================================
# We use Nginx web server because it is incredibly fast at serving static assets.
FROM nginx:stable-alpine

# Copy the compiled HTML/JS/CSS files from Stage 1 into Nginx's public web directory
COPY --from=build /app/dist /usr/share/nginx/html

# Copy our custom Nginx routing configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose HTTP port 80
EXPOSE 80

# Start Nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]
