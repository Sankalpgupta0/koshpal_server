import fs from "fs";
import { google } from "googleapis";

// Load credentials
const credentials = JSON.parse(fs.readFileSync("credentials.json"));
const { client_secret, client_id, redirect_uris } = credentials.web;
const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);

// Load previously saved tokens
const tokens = JSON.parse(fs.readFileSync("tokens.json"));
oAuth2Client.setCredentials(tokens);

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
