import { createGoogleMeet } from "../utils/googleMeet.js";
import { sendMail } from "../utils/mailer.js";
import Session from "../models/sessions.model.js";
import Employee from "../models/employee.model.js";
import CFO from "../models/cfo.model.js";

const bookSession = async (req, res) => {
  try {
    const { employeeEmail, coachEmail, timestamp, notes } = req.body;

    // Validate required fields
    if (!employeeEmail || !coachEmail || !timestamp) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // ✅ Find employee and coach from DB
    const employee = await Employee.findOne({ email: employeeEmail });
    const coach = await CFO.findOne({ email: coachEmail });

    if (!employee || !coach) {
      return res.status(404).json({ message: "Employee or Coach not found" });
    }

    // ✅ Create Google Meet link
    const meetLink = await createGoogleMeet(employeeEmail, coachEmail, timestamp);

    // ✅ Create Session in database
    const session = await Session.create({
      employee: employee._id,
      coach: coach._id,
      timestamp,
      notes: notes || "",
      status: "booked",
      meetingLink: meetLink,
    });

    // ✅ Email content
    const sessionDate = new Date(timestamp).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'full',
      timeStyle: 'short'
    });
    
    const htmlContent = `
      <h2>🎉 Coaching Session Confirmed</h2>
      <p><strong>Date & Time:</strong> ${sessionDate}</p>
      <p><strong>Notes:</strong> ${notes || "N/A"}</p>
      <p><strong>Google Meet:</strong> <a href="${meetLink}">${meetLink}</a></p>
      <br/>
      <p>Please join the meeting on time.</p>
    `;

    // ✅ Send confirmation email to both
    await sendMail(
      [employeeEmail, coachEmail],
      "🎉 Session Booked Successfully",
      htmlContent
    );

    res.status(201).json({
      message: "Session booked successfully",
      session,
    });
  } catch (err) {
    console.error("❌ Error booking session:", err);
    res.status(500).json({ message: "Server error while booking session" });
  }
};

export { bookSession };
