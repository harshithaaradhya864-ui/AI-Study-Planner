import { useState, useEffect } from "react";
import { auth, db } from "../../firebaseConfig";
import { addDoc, collection } from "firebase/firestore";

type Mode = "focus" | "short" | "long";

const FOCUS_PRESETS = [
  { label: "15 minutes (Quick)", value: 15 },
  { label: "25 minutes (Classic)", value: 25 },
  { label: "50 minutes (Deep focus)", value: 50 },
];

const Study = () => {
  const [time, setTime] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<Mode>("focus");
  const [duration, setDuration] = useState(25);
  const [subject, setSubject] = useState("");
  const [notes, setNotes] = useState("");

  const [sessionMinutes, setSessionMinutes] = useState(0); // tracked study time

  // ⏱ TIMER TICK
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    if (running) {
      interval = setInterval(() => {
        setTime((t) => {
          if (t <= 1) {
            finishSession();
            return 0;
          }
          return t - 1;
        });

        // 🔹 Convert seconds to minutes properly
        setSessionMinutes((m) => m + 1 / 60);
      }, 1000);
    }

    // 🔥 Clean interval properly (fix TS error)
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [running]);

  // 🔄 RESET TIME WHEN MODE CHANGES
  useEffect(() => {
    if (mode === "focus") setTime(duration * 60);
    if (mode === "short") setTime(5 * 60);
    if (mode === "long") setTime(15 * 60);

    setSessionMinutes(0);
  }, [mode, duration]);

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(
      2,
      "0"
    )}`;

  const start = () => {
    if (!subject.trim()) return alert("Enter a subject first!");
    if (time > 0) setRunning(true);
  };

  const stop = () => setRunning(false);

  const switchMode = (m: Mode) => {
    setMode(m);
    setRunning(false);
    setSessionMinutes(0);
  };

  const handleDurationChange = (value: number) => {
    setDuration(value);
    if (mode === "focus") {
      setRunning(false);
      setTime(value * 60);
    }
  };

  /** 🔥 SAVE SESSION TO FIRESTORE */
  /** 🔥 SAVE SESSION TO FIRESTORE (per user) */
const finishSession = async () => {
  setRunning(false);

  if (sessionMinutes < 0.1) return; // Ignore tiny sessions

  const user = auth.currentUser;

  if (!user) {
    alert("❌ You must be logged in to save your session.");
    resetSession();
    return;
  }

  try {
    // ⭐ NEW → Save under: users/<uid>/studySessions
    await addDoc(collection(db, "users", user.uid, "studySessions"), {
      subject,
      notes,
      minutes: Math.round(sessionMinutes),
      mode,
      date: new Date().toISOString().split("T")[0], // yyyy-mm-dd (for stats)
      timestamp: new Date().toISOString(),
    });

    alert("📌 Study session saved!");
  } catch (err) {
    console.error(err);
    alert("❌ Failed to save session");
  }

  resetSession();
};

  const resetSession = () => {
    setRunning(false);
    setTime(duration * 60);
    setSessionMinutes(0);
    setNotes("");
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 text-cyan-100">
      <h1 className="text-4xl font-bold mb-2 neon-text">Study Session</h1>
      <p className="mb-8 text-cyan-300">
        Focus with the Pomodoro Technique and track your progress
      </p>

      <div className="grid lg:grid-cols-[2fr,1fr] gap-8 items-start">
        {/* TIMER */}
        <div className="neon-card rounded-2xl p-10 border neon-border-hover">
          <div className="text-center mb-8">
            <p className="text-lg opacity-80 mb-2">Focus Time</p>
            <p className="text-6xl font-extrabold neon-text">
              {formatTime(time)}
            </p>
          </div>

          <div className="flex justify-center gap-4 mb-8">
            <button
              onClick={start}
              className="px-6 py-2 rounded-xl bg-cyan-600/70 hover:bg-cyan-500 transition"
            >
              ▶ Start
            </button>
            <button
              onClick={stop}
              className="px-6 py-2 rounded-xl bg-red-600/70 hover:bg-red-500 transition"
            >
              ⏹ Stop
            </button>
          </div>

          <div className="flex justify-center gap-4">
            {(["focus", "short", "long"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  mode === m
                    ? "bg-cyan-500 text-black"
                    : "bg-cyan-800/40 text-cyan-200"
                }`}
              >
                {m === "focus" && "Focus"}
                {m === "short" && "Short Break"}
                {m === "long" && "Long Break"}
              </button>
            ))}
          </div>
        </div>

        {/* SETTINGS */}
        <div className="space-y-6">
          <div className="neon-card rounded-2xl p-6 border neon-border-hover">
            <h2 className="text-2xl font-semibold mb-6 neon-text">
              Session Settings
            </h2>

            <div className="mb-5">
              <label className="block mb-2 text-sm text-cyan-300">
                Focus Duration
              </label>
              <select
                value={duration}
                onChange={(e) => handleDurationChange(Number(e.target.value))}
                className="w-full bg-black/40 border border-cyan-800 rounded-lg px-3 py-2 text-sm"
              >
                {FOCUS_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-5">
              <label className="block mb-2 text-sm text-cyan-300">
                Current Subject
              </label>
              <input
                type="text"
                placeholder="What are you studying?"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full p-3 bg-black/40 border border-cyan-900 rounded-lg text-sm"
              />
            </div>

            <button
              onClick={resetSession}
              className="mt-2 px-4 py-2 bg-black/50 hover:bg-black/70 border border-cyan-700 rounded-lg"
            >
              🔄 Reset Session
            </button>
          </div>

          {/* NOTES */}
          <div className="neon-card rounded-2xl p-6 border neon-border-hover">
            <h2 className="text-2xl font-semibold mb-4 neon-text">
              Study Notes
            </h2>
            <textarea
              rows={5}
              placeholder="What did you learn today?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 bg-black/40 border border-cyan-900 rounded-lg text-sm resize-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Study;
