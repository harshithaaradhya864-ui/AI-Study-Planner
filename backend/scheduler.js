const cron = require("node-cron");
const { sendReminderEmail } = require("./mailer");
const admin = require("firebase-admin");

admin.initializeApp({
  credential: admin.credential.cert(require("./serviceAccountKey.json"))
});

const db = admin.firestore();

// Run every 5 minutes
cron.schedule("*/5 * * * *", async () => {
  console.log("⏰ Checking Firestore for upcoming study sessions...");

  const now = new Date();
  const target = new Date(now.getTime() + 30 * 60 * 1000); // +30 mins

  const today = target.toISOString().split("T")[0];

  const snapshot = await db.collectionGroup("studyPlans")
    .where("date", "==", today)
    .get();

  snapshot.forEach(async (doc) => {
    const data = doc.data();

    if (!data.userEmail) return;

    await sendReminderEmail(
      data.userEmail,
      "📚 Study Reminder",
      `Your session "${data.plan}" starts in 30 minutes!`
    );

    console.log("📨 Email sent to", data.userEmail);
  });
});
