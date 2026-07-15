import { useState, useEffect } from "react";
import { auth, db } from "../firebaseConfig";
import { collection, addDoc } from "firebase/firestore";

interface Subject {
  name: string;
  difficulty: number;
}

interface TimeSlot {
  enabled: boolean;
  start: string;
  end: string;
}

const StudyPlan = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubject, setNewSubject] = useState({
    name: "",
    difficulty: 1,
  });

  const [dailyHours, setDailyHours] = useState<number>(4);

  const [slots, setSlots] = useState<Record<string, TimeSlot>>({
    morning: { enabled: false, start: "06:00", end: "10:00" },
    afternoon: { enabled: false, start: "12:00", end: "16:00" },
    evening: { enabled: false, start: "18:00", end: "22:00" },
    lateNight: { enabled: false, start: "22:00", end: "01:00" },
  });

  const [plan, setPlan] = useState<string[]>([]);

  // ---------------------- ⭐ ASK FOR PERMISSION ----------------------
  useEffect(() => {
    if ("Notification" in window) {
      Notification.requestPermission();
    }
  }, []);

  // ---------------------- ⭐ CALCULATE REQUIRED MINUTES ----------------------
  const getRequiredStudyMinutes = () => {
    let total = 0;

    plan.forEach((line) => {
      const match = line.match(/(\d{2}:\d{2}).*→.*(\d{2}:\d{2})/);
      if (match) {
        const [_, start, end] = match;

        const startDate = new Date(`2025-01-01T${start}:00`);
        let endDate = new Date(`2025-01-01T${end}:00`);

        if (endDate < startDate) endDate.setDate(endDate.getDate() + 1);

        total += (endDate.getTime() - startDate.getTime()) / 60000;
      }
    });

    return total;
  };

  // ---------------------- ⭐ CALCULATE REQUIRED HOURS VIA DIFFICULTY ----------------------
  const getRequiredDifficultyHours = () => {
    const difficultyToHours = [0, 1, 2, 3, 4, 5]; // easy=1 ... extreme=5
    let total = 0;

    subjects.forEach((s) => {
      total += difficultyToHours[s.difficulty];
    });

    return total;
  };

  // ---------------------- ⭐ WARNING BASED ON DIFFICULTY WORKLOAD ----------------------
  useEffect(() => {
    if (subjects.length === 0) return;

    const required = getRequiredDifficultyHours();

    if (dailyHours < required) {
      alert(
        `⚠ Your daily study hours (${dailyHours} hrs) are LESS than the required hours (${required} hrs) based on subject difficulty!`
      );
    }
  }, [dailyHours, subjects]);

  // ---------------------- ⭐ AUTO WARNING IF LESS HOURS DURING TIMETABLE ----------------------
  useEffect(() => {
    if (plan.length === 0) return;

    const interval = setInterval(() => {
      const requiredMinutes = getRequiredStudyMinutes();
      const plannedMinutes = dailyHours * 60;

      if (plannedMinutes < requiredMinutes) {
        if (Notification.permission === "granted") {
          new Notification("⚠ Low Study Hours", {
            body: "Your daily study hours are less than your timetable requires!",
          });
        }
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [plan, dailyHours]);

  // ----------------- SLOT TOGGLE -----------------
  const toggleSlot = (slot: string) => {
    setSlots((prev) => ({
      ...prev,
      [slot]: { ...prev[slot], enabled: !prev[slot].enabled },
    }));
  };

  // ----------------- ADD SUBJECT -----------------
  const addSubject = () => {
    if (!newSubject.name.trim()) return alert("Enter a subject name!");

    setSubjects([
      ...subjects,
      {
        name: newSubject.name,
        difficulty: newSubject.difficulty,
      },
    ]);

    setNewSubject({ name: "", difficulty: 1 });
  };

  // ----------------- GENERATE PLAN -----------------
  const generatePlan = () => {
    const activeSlots = Object.entries(slots).filter(([_, v]) => v.enabled);
    if (activeSlots.length === 0) return alert("Select at least one time slot.");
    if (subjects.length === 0) return alert("Add subjects first!");

    const difficultyToHours = [0, 1, 2, 3, 4, 5];
    const getPriority = (diff: number) => Math.ceil(diff / 2);

    let subjectQueue = subjects.map((s) => ({
      name: s.name,
      remaining: difficultyToHours[s.difficulty] * 60,
      priority: getPriority(s.difficulty),
    }));

    subjectQueue.sort((a, b) => {
      if (b.priority === a.priority) return b.remaining - a.remaining;
      return b.priority - a.priority;
    });

    const results: string[] = [];
    let subjectIndex = 0;

    for (const [label, info] of activeSlots) {
      let pointer = new Date(`2025-01-01 ${info.start}`);
      let slotEnd = new Date(`2025-01-01 ${info.end}`);

      if (slotEnd < pointer) slotEnd.setDate(slotEnd.getDate() + 1);

      while (pointer < slotEnd && subjectIndex < subjectQueue.length) {
        const subject = subjectQueue[subjectIndex];

        if (subject.remaining <= 0) {
          subjectIndex++;
          continue;
        }

        const availableMinutes =
          (slotEnd.getTime() - pointer.getTime()) / 60000;
        const block = Math.min(subject.remaining, availableMinutes);

        if (block <= 0) break;

        const endTime = new Date(pointer.getTime() + block * 60000);

        results.push(
          `${label.toUpperCase()} — ${pointer.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })} → ${endTime.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })} : ${subject.name}`
        );

        subject.remaining -= block;
        pointer = endTime;

        if (subject.remaining <= 0) subjectIndex++;
      }
    }

    setPlan(results);
  };

  // ----------------- SAVE PLAN -----------------
  const savePlanToFirestore = async () => {
    if (plan.length === 0)
      return alert("⚠ Generate a timetable before saving!");

    const user = auth.currentUser;

    if (!user || !user.uid) {
      return alert("⚠ You must be logged in to save a study plan.");
    }

    try {
      const colRef = collection(db, "users", user.uid, "studyPlans");

      await addDoc(colRef, {
        plan,
        createdAt: new Date().toISOString(),
        date: new Date().toISOString().slice(0, 10),
        completedLines: [],
        reminderSent: false,
        userEmail: user.email ?? "",
      });

      alert("💾 Study Plan Saved Successfully!");
    } catch (error) {
      console.error(error);
      alert("❌ Failed to save study plan!");
    }
  };

  // ----------------- AI TIMETABLE -----------------
  const generateAITimetable = async () => {
    if (subjects.length === 0) {
      return alert("Add subjects first!");
    }

    const activeSlots = Object.entries(slots).filter(([_, v]) => v.enabled);
    if (activeSlots.length === 0) {
      return alert("Select at least one time slot!");
    }

    try {
      const response = await fetch("http://localhost:5000/generate-ai-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dailyHours,
          subjects,
          slots,
        }),
      });

      const data = await response.json();

      if (!data.plan) {
        alert("AI generation failed!");
        return;
      }

      setPlan(data.plan);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to connect to backend");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 text-cyan-100">
      <h1 className="text-3xl font-bold mb-6 neon-text">📅 Study Plan Generator</h1>

      {/* Daily Hours */}
      <div className="neon-card p-6 rounded-xl mb-8">
        <h2 className="text-xl font-semibold mb-4">⏱ Daily Study Hours</h2>
        <input
          type="number"
          min={1}
          max={16}
          value={dailyHours}
          onChange={(e) => setDailyHours(Number(e.target.value))}
          className="p-3 bg-black/40 border border-cyan-700 rounded-lg w-full"
        />
      </div>

      {/* SUBJECT ENTRY */}
      <div className="neon-card p-6 rounded-xl mb-8">
        <h2 className="text-xl font-semibold mb-4">📚 Add Subjects</h2>

        <div className="flex gap-4 mb-4">
          <input
            type="text"
            placeholder="Subject name"
            value={newSubject.name}
            onChange={(e) =>
              setNewSubject({ ...newSubject, name: e.target.value })
            }
            className="p-3 bg-black/40 rounded-lg border border-cyan-700 w-full"
          />

          <select
            value={newSubject.difficulty}
            onChange={(e) =>
              setNewSubject({
                ...newSubject,
                difficulty: Number(e.target.value),
              })
            }
            className="p-3 bg-black/40 border border-cyan-700 rounded-lg"
          >
            <option value={1}>Easy</option>
            <option value={2}>Medium</option>
            <option value={3}>Hard</option>
            <option value={4}>Very Hard</option>
            <option value={5}>Extreme</option>
          </select>

          <button
            onClick={addSubject}
            className="px-4 py-2 bg-cyan-600/40 rounded-lg"
          >
            ➕ Add
          </button>
        </div>
      </div>

      {/* TIME SLOTS */}
      <div className="neon-card p-6 rounded-xl mb-8">
        <h2 className="text-xl font-semibold mb-4">⏰ Select Time Preferences</h2>

        {Object.entries(slots).map(([slot, data]) => (
          <div key={slot} className="mb-4 border-b border-cyan-900 pb-3">
            <label className="flex items-center gap-3 mb-2">
              <input
                type="checkbox"
                checked={data.enabled}
                onChange={() => toggleSlot(slot)}
              />
              <span className="text-lg capitalize">
                {slot.replace(/([A-Z])/g, " $1")}
              </span>
            </label>

            {data.enabled && (
              <div className="flex gap-4">
                <input
                  type="time"
                  value={data.start}
                  onChange={(e) =>
                    setSlots({
                      ...slots,
                      [slot]: { ...data, start: e.target.value },
                    })
                  }
                  className="p-2 bg-black/40 border border-cyan-700 rounded-lg"
                />

                <input
                  type="time"
                  value={data.end}
                  onChange={(e) =>
                    setSlots({
                      ...slots,
                      [slot]: { ...data, end: e.target.value },
                    })
                  }
                  className="p-2 bg-black/40 border border-cyan-700 rounded-lg"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* BUTTONS */}
      <div className="flex flex-col gap-4">
        <button
          onClick={generatePlan}
          className="w-full py-3 bg-blue-700 hover:bg-blue-900 rounded-xl font-bold text-lg"
        >
          ⚙ Generate Manual Timetable
        </button>

        <button
          onClick={generateAITimetable}
          className="w-full py-3 bg-purple-700 hover:bg-purple-900 rounded-xl font-bold text-lg"
        >
          🤖 Generate AI Timetable
        </button>
      </div>

      {/* SAVE BUTTON */}
      <button
        onClick={savePlanToFirestore}
        className="w-full py-3 bg-green-700 hover:bg-green-900 rounded-xl font-bold text-lg mt-4"
      >
        💾 Save Plan
      </button>

      {/* OUTPUT */}
      {plan.length > 0 && (
        <div className="neon-card p-6 rounded-xl mt-8">
          <h2 className="text-2xl font-semibold mb-4 neon-text">
            📌 Your Study Plan
          </h2>
          <ul className="space-y-3 text-lg">
            {plan.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default StudyPlan;
