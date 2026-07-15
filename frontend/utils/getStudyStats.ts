import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";


export interface StudyStats {
  todayMinutes: number;
  weeklyMinutes: number;
  streak: number;
  subjectTotals: Record<string, number>;
}

export const getStudyStats = async (): Promise<StudyStats> => {
  const sessionsRef = collection(db, "studySessions");
  const snapshot = await getDocs(sessionsRef);

  const data = snapshot.docs.map((doc) => doc.data() as any);

  const today = new Date().toISOString().split("T")[0];
  const now = new Date();

  let todayMinutes = 0;
  let weeklyMinutes = 0;
  let subjectTotals: Record<string, number> = {};

  // ---- 🔁 Calculate streak ----
  let streak = 0;
  let dayPointer = new Date();

  while (true) {
    const dayStr = dayPointer.toISOString().split("T")[0];

    const sessionsOnDay = data.filter((s) => s.date === dayStr);

    if (sessionsOnDay.length > 0) {
      streak++;
      dayPointer.setDate(dayPointer.getDate() - 1);
    } else break;
  }

  // ---- 📊 Aggregate minutes ----
  data.forEach((s) => {
    const date = s.date ?? null;
    if (!date || !s.minutes) return;

    // Today
    if (date === today) {
      todayMinutes += s.minutes;
    }

    // Past week (7 days)
    const sessionDate = new Date(date);
    const diffDays =
      (now.getTime() - sessionDate.getTime()) / (1000 * 3600 * 24);

    if (diffDays <= 7) {
      weeklyMinutes += s.minutes;
    }

    // Subject totals
    if (s.subject) {
      subjectTotals[s.subject] = (subjectTotals[s.subject] || 0) + s.minutes;
    }
  });

  return {
    todayMinutes: Math.round(todayMinutes),
    weeklyMinutes: Math.round(weeklyMinutes),
    streak,
    subjectTotals,
  };
};
