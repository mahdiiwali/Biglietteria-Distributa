# 1. Base Image selection
# We use Node 20 with Alpine Linux because it is extremely lightweight (only ~50MB) and secure.
FROM node:20-alpine

# 2. Define Working Directory
# This creates a folder named "/app" inside the virtual container and sets it as the active directory.
WORKDIR /app

# 3. Copy Dependency manifests
# We copy package.json first so that Docker can cache our npm packages, speeding up future rebuilds.
COPY package*.json ./

# 4. Install dependencies
# Installs both dependencies and devDependencies (needed to compile TypeScript).
RUN npm install

# 5. Copy Source code files
# Copies all files from the local backend folder into the container's working directory.
COPY . .

# 6. Compile TypeScript code
# Runs 'tsc' to compile our TypeScript code into standard JavaScript inside the 'dist/' folder.
RUN npm run build

# 7. Port definition
# Tells Docker that this container will listen on port 5000 at runtime.
EXPOSE 5000

# 8. Start command
# Executes our compiled JavaScript server when the container starts.
CMD ["node", "dist/index.js"]
