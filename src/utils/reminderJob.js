import cron from "node-cron";
import Session from "../models/sessions.model.js";
import { sendMail } from "./mailer.js";

export const startReminderJob = () => {
  // Runs every 1 minute
  cron.schedule(
    "* * * * *",
    async () => {
      try {
        const now = Date.now(); // current Unix timestamp in ms
        const reminderTime = now + 5 * 60 * 1000; // 5 minutes ahead in ms

        const sessions = await Session.find({
          timestamp: { $gte: now, $lte: reminderTime },
          status: "booked",
          reminderSent5m: false,
        }).populate("employee coach");

        for (const session of sessions) {
          const sessionDate = new Date(session.timestamp).toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            dateStyle: 'full',
            timeStyle: 'short'
          });
          
          const html = `
            <h3>⏰ Reminder: Upcoming Coaching Session</h3>
            <p><strong>Time:</strong> ${sessionDate}</p>
            <p><strong>Google Meet:</strong> <a href="${session.meetingLink}">${session.meetingLink}</a></p>
          `;
          
          await sendMail(
            [session.employee.email, session.coach.email],
            "⏰ Reminder: Your session starts in 5 minutes",
            html
          );

          // Mark as reminded to avoid duplicate emails
          await Session.updateOne(
            { _id: session._id },
            { $set: { reminderSent5m: true } }
          );
        }
      } catch (err) {
        console.error("Reminder job error:", err);
      }
    },
    {
      timezone: process.env.CRON_TZ || "UTC",
    }
  );

  console.log("✅ Reminder job started (runs every 1 minute)");
};

