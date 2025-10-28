# Deployment Guide for Render

## Environment Variables Setup

Add these environment variables in your Render dashboard:

### Required Variables

1. **MongoDB**
   - `MONGODB_URI` - Your MongoDB connection string

2. **Google OAuth Credentials**
   - `GOOGLE_CLIENT_ID` - From Google Cloud Console
   - `GOOGLE_CLIENT_SECRET` - From Google Cloud Console
   - `GOOGLE_REDIRECT_URI` - Your Render app URL + `/oauth2callback` (e.g., `https://your-app.onrender.com/oauth2callback`)

3. **Google OAuth Tokens**
   
   To get these tokens, run the app locally first:
   
   ```bash
   npm run dev
   ```
   
   Then visit `http://localhost:8000/auth` and complete the OAuth flow. This will create a `tokens.json` file locally.
   
   Open `tokens.json` and copy the values to these environment variables:
   - `GOOGLE_ACCESS_TOKEN` - The `access_token` value
   - `GOOGLE_REFRESH_TOKEN` - The `refresh_token` value
   - `GOOGLE_SCOPE` - Usually `https://www.googleapis.com/auth/calendar`
   - `GOOGLE_TOKEN_TYPE` - Usually `Bearer`
   - `GOOGLE_EXPIRY_DATE` - The `expiry_date` value (timestamp)

### Optional Variables
- `PORT` - Defaults to 8000 (Render sets this automatically)

## Steps to Deploy

1. Push your code to GitHub (already done ✅)

2. In Render Dashboard:
   - Create a new Web Service
   - Connect your GitHub repository
   - Set build command: `npm install`
   - Set start command: `npm start` or `node src/index.js`

3. Add all environment variables listed above

4. Deploy!

## Important Notes

- **Never commit** `credentials.json` or `tokens.json` to git
- These files are only for local development
- In production (Render), the app uses environment variables instead
- Make sure to add your Render URL to Google Cloud Console's authorized redirect URIs
