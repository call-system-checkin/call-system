# Use Node.js LTS Alpine as base image
FROM node:20-alpine

# Create app directory
WORKDIR /app

# Install app dependencies
COPY package*.json ./
RUN npm install --production

# Bundle app source
COPY . .

# Build the app
RUN npm run build

# Expose port (default NestJS)
EXPOSE 3000

# Default env is production, but override with docker-compose
ENV NODE_ENV=production

# Start the app
CMD ["node", "dist/main.js"]