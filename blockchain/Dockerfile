# 1. Base Image selection
# Lightweight Node 20 environment based on Alpine Linux.
FROM node:20-alpine

# 2. Define Working Directory
WORKDIR /app

# 3. Copy Dependency manifests
COPY package*.json ./

# 4. Install dependencies
RUN npm install

# 5. Copy Source code files
COPY . .

# 6. Compile TypeScript code
RUN npm run build

# 7. Port definition
# The blockchain service runs on port 5001.
EXPOSE 5001

# 8. Start command
# Executes the compiled index server.
CMD ["node", "dist/index.js"]
