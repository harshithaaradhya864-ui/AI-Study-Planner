import { db } from "../firebaseConfig";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  addDoc
} from "firebase/firestore";

/**
 * MIGRATION STEP:
 * Converts old per-row study plan documents into ARRAY-based documents
 * Example:
 *  OLD: One doc per line {startTime, endTime, subject, date}
 *  NEW: One doc per day {plan: [...], date, userEmail}
 */
export const migrateStudyPlans = async () => {
  const snap = await getDocs(collection(db, "studyPlans"));

  const grouped: Record<string, { docId: string; userEmail: string; line: string }[]> = {};

  snap.docs.forEach((d) => {
    const data = d.data() as any;

    // Skip already migrated docs
    if (data.plan) return;

    // Construct display line
    const line = `${data.startTime} → ${data.endTime} : ${data.subject}`;
    const dateKey = data.date;
    const email = data.userEmail;

    if (!grouped[dateKey]) grouped[dateKey] = [];

    grouped[dateKey].push({
      docId: d.id,
      userEmail: email,
      line,
    });
  });

  // CREATE NEW DOCUMENTS
  for (const dateKey of Object.keys(grouped)) {
    const lines = grouped[dateKey].map((d) => d.line);

    await addDoc(collection(db, "studyPlans"), {
      userEmail: grouped[dateKey][0].userEmail,
      plan: lines,
      date: dateKey,
      createdAt: new Date().toISOString(),
      completedLines: []
    });

    console.log(`✔ Created new grouped doc for date: ${dateKey}`);
  }

  // DELETE OLD DOCS
  for (const dateKey of Object.keys(grouped)) {
    for (const entry of grouped[dateKey]) {
      await deleteDoc(doc(db, "studyPlans", entry.docId));
      console.log(`🗑 Deleted old doc: ${entry.docId}`);
    }
  }

  console.log("🚀 Migration complete!");
};
