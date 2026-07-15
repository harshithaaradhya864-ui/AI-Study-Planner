// server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import nodemailer from "nodemailer";
import cron from "node-cron";
import admin from "firebase-admin";
import { createRequire } from "module";
const require = createRequire(import.meta.url);

dotenv.config();

// ===============================
// 🔑 Load Firebase Service Account
// ===============================
let serviceAccount;

if (process.env.FIREBASE_KEY) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_KEY);
  } catch (err) {
    console.error("❌ Failed to parse FIREBASE_KEY:", err);
  }
} else {
  console.warn("⚠ No FIREBASE_KEY found in env. Using local JSON file.");
  serviceAccount = require("./serviceAccountKey.json");
}

// ===============================
// 🔥 Initialize Firebase Admin
// ===============================
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://ai-study-planner-ab3e3.firebaseio.com",
});

const db = admin.firestore();
const app = express();

// ===============================
// 🌍 Enable CORS
// ===============================
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
  })
);

app.use(express.json());

// ===============================
// ✉ Email Service
// ===============================
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ===============================
// 🔧 Plan Parser (improved)
// ===============================
function parsePlan(data) {
  if (!data.plan || data.plan.length === 0) {
    console.log("⚠ Plan exists but is empty:", data.plan);
    return null;
  }

  console.log("📌 Raw plan:", data.plan);

  // We'll try to find the first time token in the plan lines.
  // Accepts patterns like "21:00", "10:00 pm", "10:00 pm → 11:00 pm", etc.
  // We'll prefer the start time (first time match).
  const text = Array.isArray(data.plan) ? data.plan.find(Boolean) : data.plan;
  if (!text) {
    console.log("⚠ First plan entry missing");
    return null;
  }

  // match "HH:MM" optionally followed by "am" or "pm"
  const timeMatch = text.match(/(\d{1,2}:\d{2})(?:\s?(am|pm))?/i);
  if (!timeMatch) {
    console.log("⚠ Couldn't extract time from:", text);
    return null;
  }

  let [, time, mer] = timeMatch;
  let [h, m] = time.split(":");
  h = parseInt(h, 10);
  m = m || "00";

  if (mer) {
    if (mer.toLowerCase() === "pm" && h !== 12) h += 12;
    if (mer.toLowerCase() === "am" && h === 12) h = 0;
  }

  const startTime24 = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  // subject usually appears after the last colon
  const subjectMatch = text.split(":").pop();
  const subject = subjectMatch ? subjectMatch.trim() : "Study";

  return { startTime: startTime24, subject };
}

// ===============================
// 🔹 CRON JOB — Runs every minute
// ===============================
cron.schedule("* * * * *", async () => {
  try {
    console.log("\n⏳ Checking study schedule reminders…");

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const snap = await db
      .collectionGroup("studyPlans")
      .where("date", "==", todayStr)
      .where("reminderSent", "==", false)
      .get();

    if (snap.empty) {
      // nothing to do this minute
      // console.log("📭 No plans found for today.");
      return;
    }

    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const { userEmail } = data;

      if (!userEmail || !data.plan || data.plan.length === 0) {
        console.log("⚠ Skipping — empty plan or missing userEmail:", data);
        continue;
      }

      const parsed = parsePlan(data);
      if (!parsed) {
        console.log("⚠ Failed to parse plan. Raw value:", JSON.stringify(data.plan, null, 2));
        continue;
      }

      const { startTime, subject } = parsed;
      const [hStr, mStr] = startTime.split(":");
      const startMinutes = parseInt(hStr, 10) * 60 + parseInt(mStr || "0", 10);
      const minutesLeft = startMinutes - nowMinutes;

      console.log(`⏰ Time now=${nowMinutes}, Start=${startMinutes}, Left=${minutesLeft}`);

      // Send reminder if within the next 30 minutes (but not in past)
      if (minutesLeft <= 30 && minutesLeft > 0) {
        console.log(`📨 Sending reminder to ${userEmail}`);

        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: userEmail,
          subject: "⏰ Study Reminder",
          text: `Reminder: You have "${subject}" at ${startTime}. Let’s study! 🚀`,
        });

        await docSnap.ref.update({ reminderSent: true });
        console.log(`✔ reminderSent updated for ${userEmail}`);
      }
    }
  } catch (err) {
    console.error("❌ Cron job error:", err);
  }
});

// ===============================
// 🔹 OPENAI CLIENT
// ===============================
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ===============================
// ✅ PATCHED /chat endpoint
// Accepts body: { message: string, system?: string, userProfile?: { name, studyGoal, subjects, ... } }
// Returns: { reply: string }
// ===============================
app.post("/chat", async (req, res) => {
  try {
    const { message, system, userProfile } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Missing 'message' string in request body" });
    }

    // Build messages array for the OpenAI chat completion
    // Start with a helpful default system prompt, then append user-provided system prompt (if any),
    // then include a short user-profile context (if provided) so the assistant can personalize guidance.
    const messages = [
      {
        role: "system",
        content:
          "You are an assistant for the AI Study Planner web app. Be friendly, concise, and give UI-specific guidance (e.g., 'Go to Settings → Theme to change colors', 'Open Dashboard → Saved Timetables to view saved plans'). Avoid hallucination — when unsure, ask clarifying questions.",
      },
    ];

    if (system && typeof system === "string") {
      messages.push({ role: "system", content: system });
    }

    // Attach user profile summary for personalization (non-sensitive)
    if (userProfile && typeof userProfile === "object") {
      try {
        const profileParts = [];
        if (userProfile.name) profileParts.push(`name: ${userProfile.name}`);
        if (userProfile.studyGoal) profileParts.push(`studyGoal: ${userProfile.studyGoal}`);
        if (userProfile.weeklyGoalHours) profileParts.push(`weeklyGoalHours: ${userProfile.weeklyGoalHours}`);
        if (userProfile.subjects) profileParts.push(`subjects: ${Array.isArray(userProfile.subjects) ? userProfile.subjects.join(", ") : userProfile.subjects}`);

        if (profileParts.length > 0) {
          messages.push({
            role: "system",
            content: `User profile — ${profileParts.join(" • ")}. Use this to personalize guidance.`,
          });
        }
      } catch (e) {
        // ignore profile formatting errors
      }
    }

    // Final user message
    messages.push({ role: "user", content: message });

    // Call OpenAI chat completion
    const response = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages,
      temperature: 0.2,
      max_tokens: 600,
    });

    const reply = response?.choices?.[0]?.message?.content ?? "Sorry, I couldn't generate a reply.";

    return res.json({ reply });
  } catch (err) {
    console.error("🔥 /chat error:", err);
    return res.status(500).json({ error: "Chat endpoint failed", details: String(err) });
  }
});

// ===============================
// 📌 Assistant hints endpoint
// Returns structured UI hints to help the assistant guide the user
// GET /assistant-hints?email=user@example.com
// ===============================
app.get("/assistant-hints", async (req, res) => {
  try {
    const email = req.query.email;
    let profile = null;

    if (email) {
      const docRef = db.collection("users").doc(String(email));
      const snap = await docRef.get();
      if (snap.exists) profile = snap.data();
    }

    // Basic hint library that the assistant can use to direct users:
    const hints = {
      navigation: [
        { route: "/dashboard", label: "Dashboard", description: "View study overview, saved timetables, and quick actions." },
        { route: "/study-plan", label: "Study Plan", description: "Generate and edit timetables." },
        { route: "/study", label: "Study Timer", description: "Start Pomodoro sessions and track time." },
        { route: "/chat", label: "AI Chat", description: "Ask study questions and get instant help." },
        { route: "/settings", label: "Settings", description: "Change theme, sound and notification preferences." },
        { route: "/progress", label: "Progress", description: "View subject-wise and weekly progress charts." },
      ],
      uiControls: [
        { id: "theme", name: "Theme Selector", location: "Settings → Appearance", description: "Change the website color theme." },
        { id: "sound", name: "Sound Effects Toggle", location: "Settings → Sound Effects", description: "Enable/disable click sounds across the site." },
        { id: "notifications", name: "Notifications Toggle", location: "Settings → Notifications", description: "Enable/disable email/push reminders." },
        { id: "editProfile", name: "Edit Profile", location: "Dashboard → Edit", description: "Edit your name, study goal, weekly hours and subjects." },
      ],
      quickTips: [
        "To change color/theme: go to Settings → Appearance and pick a theme.",
        "To disable click sounds: go to Settings → Sound Effects and toggle off.",
        "To view or hide completed timetable items: check the box next to an item in Dashboard's Saved Study Timetables.",
        "To generate a personalized schedule: go to Study Plan → Generate Study Plan and provide subjects & hours.",
      ],
      profile,
    };

    return res.json(hints);
  } catch (err) {
    console.error("🔥 /assistant-hints error:", err);
    return res.status(500).json({ error: "Failed to fetch assistant hints" });
  }
});

// ===============================
// 🤖 AI TIMETABLE GENERATOR ENDPOINT (unchanged)
// ===============================
// ===============================
// 🤖 AI TIMETABLE GENERATOR (MERGES SUBJECT SLOTS)
// ===============================
app.post("/generate-ai-plan", async (req, res) => {
  try {
    const { dailyHours, subjects, slots } = req.body;

    const prompt = `
Generate a chronological study timetable.

Daily Study Hours: ${dailyHours}

Subjects:
${Array.isArray(subjects) ? subjects.map(s => `• ${s.name} (difficulty ${s.difficulty})`).join("\n") : ""}

Available Time Slots:
${slots ? Object.entries(slots)
      .filter(([_, v]) => v.enabled)
      .map(([label, v]) => `• ${label}: ${v.start} → ${v.end}`)
      .join("\n") : ""}

Rules:
- Harder subjects get more total time.
- Use available time slots.
- If a subject needs more than one slot, keep listing times.
- Use EXACT format:
  Morning — 06:00 → 07:00 : Math
  Afternoon — 13:00 → 14:00 : Physics
  Evening — 18:00 → 19:00 : OS
`;

    // 1) Call OpenAI
    const response = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });

    const text = response.choices[0].message.content || "";

    // 2) Convert raw AI lines → array
    let rawPlan = text
      .split("\n")
      .map(l => l.trim())
      .filter(l => l.includes("→") && l.includes(":"));

    // 3) Parse and group by subject
    const grouped = {}; 
    // { "DBMS": { start:"01:00", end:"05:00", label:"lateNight" } }

    for (const line of rawPlan) {
      // Format: LABEL — HH:MM → HH:MM : SUBJECT
      const parts = line.split("—");
      if (!parts[1]) continue;

      const timePart = parts[1].split(":");
      const label = parts[0].trim();
      const subject = line.split(":").pop().trim();

      const match = line.match(/(\d{1,2}:\d{2})\s*→\s*(\d{1,2}:\d{2})/);
      if (!match) continue;

      const start = match[1];
      const end = match[2];

      if (!grouped[subject]) {
        grouped[subject] = { label, start, end };
      } else {
        // extend the end time
        grouped[subject].end = end;
      }
    }

    // 4) Build merged final plan
    const mergedPlan = Object.entries(grouped).map(([subject, data]) => {
      return `${data.label} — ${data.start} → ${data.end} : ${subject}`;
    });

    res.json({ plan: mergedPlan });

  } catch (err) {
    console.error("❌ AI timetable error:", err);
    res.status(500).json({ error: "AI timetable generation failed" });
  }
});

// ===============================
// 🚀 START SERVER
// ===============================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
