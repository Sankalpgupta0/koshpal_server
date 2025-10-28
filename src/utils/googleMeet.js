import fs from "fs";
import { google } from "googleapis";
import path from "path";

// Load credentials from environment variables or file
let client_id, client_secret, redirect_uri;

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  // Use environment variables (production)
  client_id = process.env.GOOGLE_CLIENT_ID;
  client_secret = process.env.GOOGLE_CLIENT_SECRET;
  redirect_uri = process.env.GOOGLE_REDIRECT_URI || "http://localhost:5000/oauth2callback";
} else {
  // Use credentials.json file (local development)
  const credentialsPath = path.resolve("credentials.json");
  const credentials = JSON.parse(fs.readFileSync(credentialsPath));
  ({ client_secret, client_id } = credentials.web);
  redirect_uri = credentials.web.redirect_uris[0];
}

const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uri);

// Load tokens from environment variables or file
if (process.env.GOOGLE_ACCESS_TOKEN && process.env.GOOGLE_REFRESH_TOKEN) {
  // Use environment variables (production)
  oAuth2Client.setCredentials({
    access_token: process.env.GOOGLE_ACCESS_TOKEN,
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
    scope: process.env.GOOGLE_SCOPE || "https://www.googleapis.com/auth/calendar",
    token_type: process.env.GOOGLE_TOKEN_TYPE || "Bearer",
    expiry_date: process.env.GOOGLE_EXPIRY_DATE ? parseInt(process.env.GOOGLE_EXPIRY_DATE) : null
  });
} else {
  // Use tokens.json file (local development)
  const tokensPath = path.resolve("tokens.json");
  if (fs.existsSync(tokensPath)) {
    const tokens = JSON.parse(fs.readFileSync(tokensPath));
    oAuth2Client.setCredentials(tokens);
  }
}

export const createGoogleMeet = async (employeeEmail, coachEmail, timestamp) => {
  try {
    const calendar = google.calendar({ version: "v3", auth: oAuth2Client });

    // ✅ Convert Unix timestamp to ISO strings
    const startDate = new Date(timestamp).toISOString();
    const endDate = new Date(timestamp + 30 * 60 * 1000).toISOString(); // 30-min session

    const event = {
      summary: "Coaching Session",
      description: `Session between ${employeeEmail} and ${coachEmail}`,
      start: { dateTime: startDate },
      end: { dateTime: endDate },
      attendees: [
        { email: employeeEmail },
        { email: coachEmail },
      ],
      conferenceData: {
        createRequest: {
          requestId: `meet-${Date.now()}`,
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    };

    const response = await calendar.events.insert({
      calendarId: "primary",
      resource: event,
      conferenceDataVersion: 1,
    });

    return response.data.hangoutLink; // Google Meet link
  } catch (error) {
    console.error("Error creating Google Meet:", error);
    throw error;
  }
};
