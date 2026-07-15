// src/components/Tracker.tsx
import React, { useEffect, useState } from "react";
import { db, auth } from "../firebaseConfig";
import {
  collection,
  addDoc,
  updateDoc,
  onSnapshot,
  doc,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

// ---------- Types ----------
interface Subject {
  id: string;
  name: string;
}

interface TestDoc {
  id: string;
  testName: string;
  scores: Record<string, number>; // key = subjectId
  createdAt?: any;
}

// ---------- Component ----------
const Tracker: React.FC = () => {
  const user = auth.currentUser;
  const userId = user?.uid ?? "";

  if (!userId) {
    return <div className="text-white">Loading...</div>;
  }

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tests, setTests] = useState<TestDoc[]>([]);

  const [newSubjectName, setNewSubjectName] = useState("");
  const [selectedTest, setSelectedTest] = useState("");
  const [testScores, setTestScores] = useState<Record<string, string>>({});

  // Fixed IA names
  const TEST_OPTIONS = ["IA 1", "IA 2", "IA 3"];

  const COLORS = ["#00eaff", "#ff6b6b", "#feca57", "#1dd1a1", "#54a0ff", "#ff9ff3"];

  // -----------------------------
  // LOAD SUBJECTS
  // -----------------------------
  useEffect(() => {
    const subRef = collection(db, "users", userId, "subjects");

    const unsub = onSnapshot(subRef, (snap) => {
      const list: Subject[] = [];
      snap.forEach((d) =>
        list.push({
          id: d.id,
          ...(d.data() as { name: string }),
        })
      );
      setSubjects(list);

      // initialise score inputs for each subject
      const scores: Record<string, string> = {};
      list.forEach((s) => {
        scores[s.id] = "";
      });
      setTestScores(scores);
    });

    return unsub;
  }, [userId]);

  // -----------------------------
  // LOAD TESTS
  // -----------------------------
  useEffect(() => {
    const testsRef = collection(db, "users", userId, "tests");
    const q = query(testsRef, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(q, (snap) => {
      const list: TestDoc[] = [];
      snap.forEach((d) =>
        list.push({
          id: d.id,
          ...(d.data() as Omit<TestDoc, "id">),
        })
      );
      setTests(list);
    });

    return unsub;
  }, [userId]);

  // -----------------------------
  // ADD SUBJECT
  // -----------------------------
  const addSubject = async () => {
    const name = newSubjectName.trim();
    if (!name) return;

    await addDoc(collection(db, "users", userId, "subjects"), {
      name,
    });

    setNewSubjectName("");
  };

  // -----------------------------
  // SAVE TEST (IA 1 / IA 2 / IA 3)
  // -----------------------------
  const saveTest = async () => {
    if (!selectedTest) {
      alert("Please choose IA test (IA 1, IA 2 or IA 3)");
      return;
    }

    // build a *fresh* scores object using current inputs
    const freshScores: Record<string, number> = {};
    subjects.forEach((s) => {
      const raw = testScores[s.id];
      const num = raw !== "" && !isNaN(Number(raw)) ? Number(raw) : 0;
      freshScores[s.id] = num;
    });

    // does this IA already exist?
    const existing = tests.find(
      (t) => t.testName.toLowerCase() === selectedTest.toLowerCase()
    );

    if (existing) {
      await updateDoc(doc(db, "users", userId, "tests", existing.id), {
        testName: selectedTest,
        scores: freshScores,
      });
    } else {
      await addDoc(collection(db, "users", userId, "tests"), {
        testName: selectedTest,
        scores: freshScores,
        createdAt: serverTimestamp(),
      });
    }

    // clear inputs
    const cleared: Record<string, string> = {};
    subjects.forEach((s) => {
      cleared[s.id] = "";
    });
    setTestScores(cleared);
    setSelectedTest("");
  };

  // -----------------------------
  // GRAPH DATA (IA 1 → IA 2 → IA 3)
  // -----------------------------
  const sortedTests: TestDoc[] = TEST_OPTIONS
    .map((label) =>
      tests.find((t) => t.testName.toLowerCase() === label.toLowerCase())
    )
    .filter((t): t is TestDoc => Boolean(t));

  const graphData = sortedTests.map((t) => {
    const row: Record<string, number | string> = {
      testName: t.testName,
    };
    subjects.forEach((s) => {
      row[s.name] = t.scores[s.id] ?? 0;
    });
    return row;
  });

  // -----------------------------
  // RENDER
  // -----------------------------
  return (
  <div className="px-28 py-10 space-y-12">

    {/* PAGE TITLE */}
    <h1 className="text-3xl font-bold text-cyan-300 flex items-center gap-3">
      <span className="text-4xl">📈</span>
      Study Progress
    </h1>

    {/* SUBJECTS */}
    <div className="neon-card p-6 rounded-2xl shadow-lg space-y-4">
      <h2 className="text-xl font-semibold text-cyan-300">📚 Subjects</h2>

      <div className="flex gap-3 max-w-xl">
        <input
          value={newSubjectName}
          onChange={(e) => setNewSubjectName(e.target.value)}
          placeholder="Add subject (e.g., CN)"
          className="bg-[#031E2F] text-white px-4 py-2 rounded-lg border border-[#0AE3FF] flex-1"
        />

        <button
          onClick={addSubject}
          className="bg-cyan-400 text-black font-semibold px-5 py-2 rounded-lg"
        >
          Add Subject
        </button>
      </div>

      <div className="space-y-1">
        {subjects.map((s) => (
          <div key={s.id} className="text-white text-lg">{s.name}</div>
        ))}
      </div>
    </div>

    {/* ENTER MARKS */}
    <div className="neon-card p-6 rounded-2xl shadow-lg space-y-5">
      <h2 className="text-xl font-semibold text-cyan-300">📝 Enter IA Marks</h2>

      {/* IA DROPDOWN */}
      <select
        value={selectedTest}
        onChange={(e) => setSelectedTest(e.target.value)}
        className="bg-[#031E2F] text-white px-4 py-2 rounded-lg border border-[#0AE3FF] w-full max-w-md"
      >
        <option value="">Choose IA Test</option>
        {TEST_OPTIONS.map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>

      {/* SCORE INPUTS */}
      <div className="grid gap-3 max-w-3xl">
        {subjects.map((s) => (
          <input
            key={s.id}
            value={testScores[s.id] ?? ""}
            onChange={(e) =>
              setTestScores((prev) => ({ ...prev, [s.id]: e.target.value }))
            }
            placeholder={`Score for ${s.name}`}
            className="bg-[#031E2F] text-white px-4 py-2 rounded-lg border border-[#0AE3FF] w-full"
          />
        ))}
      </div>

      <button
        onClick={saveTest}
        className="bg-cyan-400 text-black font-semibold px-5 py-2 rounded-lg w-full max-w-md mx-auto"
      >
        Save Marks
      </button>
    </div>

    {/* GRAPH */}
    <div className="neon-card p-6 rounded-2xl shadow-lg h-[380px]">
      <h2 className="text-xl font-semibold text-cyan-300 mb-3">
        📊 Subject Progress
      </h2>

      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={graphData}>
          <CartesianGrid stroke="#0a2235" strokeDasharray="3 3" />
          <XAxis dataKey="testName" stroke="#00eaff" />
          <YAxis stroke="#00eaff" />
          <Tooltip />
          <Legend verticalAlign="bottom" height={36} />

          {subjects.map((s, i) => (
            <Line
              key={s.id}
              type="monotone"
              dataKey={s.name}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={3}
              dot
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  </div>
);
};
export default Tracker;
