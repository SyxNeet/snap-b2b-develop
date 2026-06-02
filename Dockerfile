FROM node:20-alpine

EXPOSE 3000

WORKDIR /app

RUN apk update && apk add openssl curl

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application code
COPY . .

ENV NODE_ENV=production

# Build the application
RUN npm run build

# Define the command to run the application
CMD ["npm", "run", "docker-start"]
