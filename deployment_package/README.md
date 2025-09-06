# JavaScript Deployment Package

This package contains the JavaScript version of the application, converted from TypeScript for deployment on CyberPanel.

## Contents

- `index.js` - The main server application file (compiled from TypeScript)
- `public/` - Static assets and client-side JavaScript
  - `public/assets/` - Compiled client JavaScript and CSS
  - `public/index.html` - Main HTML entry point
- `package.json` - Simplified dependencies for production

## Deployment Instructions

### Prerequisites

- Node.js 16+ installed on the server
- PM2 for process management (`npm install -g pm2`)

### Installation Steps

1. Upload all files to your server directory
2. Configure environment variables in `.env` file
3. Install dependencies:
   ```
   npm install
   ```
4. Start the application:
   ```
   pm2 start index.js --name your-app-name
   ```

### Environment Variables

Make sure to set these environment variables in the `.env` file:

- `DATABASE_URL` - Database connection string
- `JWT_SECRET` - Secret for JWT token generation
- `PORT` - Port to run the server on (default: 3000)

### Troubleshooting

- Check logs with `pm2 logs your-app-name`
- Restart the application with `pm2 restart your-app-name`
- Monitor application with `pm2 monit`