import { collection, getDocs } from "firebase/firestore";
import { auth, db } from "../firebaseConfig";

export const getStudyStats = async () => {
  const user = auth.currentUser;

  if (!user || !user.uid) {
    console.log("User not logged in → returning empty stats");
    return {
      todayMinutes: 0,
      weeklyMinutes: 0,
      streak: 0,
      subjectTotals: {},
    };
  }

  // ⭐ Read from: users/<uid>/studySessions
  const sessionsRef = collection(db, "users", user.uid, "studySessions");
  const snapshot = await getDocs(sessionsRef);

  const data = snapshot.docs.map((doc) => doc.data() as any);

  const today = new Date().toISOString().split("T")[0];
  const now = new Date();

  let todayMinutes = 0;
  let weeklyMinutes = 0;
  let streak = 0;
  const subjectTotals: Record<string, number> = {};

  // ⭐ SORT BY DATE (newest first)
  data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  let lastDate: string | null = null;

  data.forEach((s) => {
    if (!s.date || !s.minutes) return;

    const sessionDate = s.date;

    // Today minutes
    if (sessionDate === today) {
      todayMinutes += s.minutes;
    }

    // Weekly minutes (last 7 days)
    const diffDays =
      (now.getTime() - new Date(sessionDate).getTime()) /
      (1000 * 3600 * 24);

    if (diffDays <= 7) weeklyMinutes += s.minutes;

    // Streak logic
    if (!lastDate) {
      lastDate = sessionDate;
      streak = 1;
    } else {
      const prev = new Date(lastDate);
      const curr = new Date(sessionDate);

      const diff =
        (prev.getTime() - curr.getTime()) / (1000 * 3600 * 24);

      if (diff === 1) {
        streak++;
        lastDate = sessionDate;
      }
    }

    // Subject totals
    if (s.subject) {
      subjectTotals[s.subject] =
        (subjectTotals[s.subject] || 0) + s.minutes;
    }
  });

  return {
    todayMinutes,
    weeklyMinutes,
    streak,
    subjectTotals,
  };
};
