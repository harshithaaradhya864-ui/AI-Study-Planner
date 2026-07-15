import StatusCard from './dashboard/StatusCard';
import QuickActionCard from './dashboard/QuickActionCard';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from "react";
import { getStudyStats } from "../utils/getStudyStats";

import { auth, db } from "../firebaseConfig";
import {
  collection,
  getDocs,
  getDoc,
  query,
  orderBy,
  updateDoc,
  doc
} from "firebase/firestore";

interface UserData {
  name: string;
  email: string;
  studyGoal: string;
  weeklyGoalHours: number;
  subjects: string[];
}

interface StudyPlanDoc {
  id: string;
  plan: string[];
  createdAt?: string;
  completedLines?: string[];
}

const Dashboard = ({ userData }: { userData: UserData | null }) => {
  const [localUserData, setLocalUserData] = useState(userData);
  const navigate = useNavigate();

  // ----------------------------------------------------------
  // LOAD PROFILE (NO ONBOARDING NEEDED)
  // ----------------------------------------------------------
  useEffect(() => {
    const loadProfile = async () => {
      const email = localStorage.getItem("userEmail");
      if (!email) return;

      try {
        const ref = doc(db, "users", email);
        const snap = await getDoc(ref);

        if (snap.exists()) {
          const data = snap.data();

          const formatted: UserData = {
            name: data.name || "",
            email: data.email || "",
            studyGoal: data.studyGoal || "",
            weeklyGoalHours: Number(data.weeklyGoalHours) || 0,
            subjects: Array.isArray(data.subjects) ? data.subjects : [],
          };

          setLocalUserData(formatted);
        }
      } catch (err) {
        console.error("🔥 Error loading profile:", err);
      }
    };

    loadProfile();
  }, []);

  // ----------------------------------------------------------
  // LOAD STUDY STATS
  // ----------------------------------------------------------
  useEffect(() => {
    const fetchStats = async () => {
      const stats = await getStudyStats();
      console.log(stats);
    };
    fetchStats();
  }, []);

  // ----------------------------------------------------------
  // SAVED STUDY PLANS
  // ----------------------------------------------------------
  const [savedPlans, setSavedPlans] = useState<StudyPlanDoc[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const user = auth.currentUser;
        if (!user || !user.uid) return;

        // ✔ Correct: read from users/<uid>/studyPlans
        const colRef = collection(db, "users", user.uid, "studyPlans");
        const q = query(colRef, orderBy("createdAt", "desc"));

        const snap = await getDocs(q);

        const plans: StudyPlanDoc[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            plan: data.plan || [],
            createdAt: data.createdAt,
            completedLines: data.completedLines || []
          };
        });

        setSavedPlans(plans);
      } catch (err) {
        console.error("🔥 Error loading study plans:", err);
      } finally {
        setLoadingPlans(false);
      }
    };

    fetchPlans();
  }, []);

  // ----------------------------------------------------------
  // TOGGLE COMPLETED LINE
  // ----------------------------------------------------------
  const toggleLineCompleted = async (planId: string, line: string) => {
    const user = auth.currentUser;
    if (!user) return;

    setSavedPlans((prev) =>
      prev.map((p) => {
        if (p.id !== planId) return p;

        const updatedPlan = p.plan.filter((item) => item !== line);
        const updatedCompleted = [...(p.completedLines || []), line];

        // ✔ Correct Firestore path
        updateDoc(doc(db, "users", user.uid, "studyPlans", planId), {
          plan: updatedPlan,
          completedLines: updatedCompleted,
        });

        return {
          ...p,
          plan: updatedPlan,
          completedLines: updatedCompleted,
        };
      })
    );
  };

  // ----------------------------------------------------------
  // PROFILE EDIT MODAL
  // ----------------------------------------------------------
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editName, setEditName] = useState(userData?.name || "");
  const [editGoal, setEditGoal] = useState(userData?.studyGoal || "");
  const [editHours, setEditHours] = useState(userData?.weeklyGoalHours || "");
  const [editSubjects, setEditSubjects] = useState(
    userData?.subjects?.join(", ") || ""
  );

  const saveProfile = async () => {
    const userEmail = localStorage.getItem("userEmail");
    if (!userEmail) return alert("User email not found!");

    const updated = {
      name: editName,
      studyGoal: editGoal,
      weeklyGoalHours: editHours,
      subjects: editSubjects.split(",").map((s) => s.trim()).filter(Boolean),
    };

    try {
      await updateDoc(doc(db, "users", userEmail), updated);
      window.location.reload();
    } catch (err) {
      console.error("Error saving profile:", err);
    }
  };

  // ----------------------------------------------------------
  // ACTIVITY DISPLAY
  // ----------------------------------------------------------
  const [todayMinutes] = useState(25);
  const [animateActivity, setAnimateActivity] = useState(false);

  useEffect(() => {
    setTimeout(() => setAnimateActivity(true), 100);
  }, []);

  // ----------------------------------------------------------
  // UI STARTS HERE (UNCHANGED)
  // ----------------------------------------------------------
  return (
    <div className="max-w-7xl mx-auto px-6 pt-10 pb-20 min-h-screen text-gray-100">
      <div className="mb-10">
        <h1 className="text-4xl font-bold mb-2 text-white">
          Welcome back, {localUserData?.name?.split(" ")[0] || "there"}! 👋
        </h1>
        <p className="text-gray-400 text-lg">Here’s your study overview.</p>
      </div>

      {/* STATUS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
        <StatusCard title="Study Streak" value="5 days" subtitle="Best: 15 days" icon="🏆" />
        <StatusCard title="Today's Study Time" value="45 min" subtitle="+45 min from yesterday" icon="⏱️" />
        <StatusCard title="Weekly Progress" value="180 min" subtitle={`Goal: ${localUserData?.weeklyGoalHours || 10} hours/week`} icon="📈" progress={75} />
        <StatusCard title="Subject Progress" value="+12%" subtitle="Compared to last test" icon="📊" />
      </div>

      {/* QUICK ACTIONS */}
      <h2 className="text-2xl font-semibold mb-6 text-white">Quick Actions</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">

  <QuickActionCard
    title="Start Chat Session"
    description="Get instant help"
    color="blue"
    icon={
      <svg className="w-6 h-6 neon-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    }
    onClick={() => navigate('/chat')}
  />

  <QuickActionCard
    title="Generate Study Plan"
    description="Create timetable"
    color="green"
    icon={
      <svg className="w-6 h-6 neon-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4" />
      </svg>
    }
    onClick={() => navigate('/study-plan')}
  />

  <QuickActionCard
    title="Start Study Session"
    description="Focus timer"
    color="orange"
    icon={
      <svg className="w-6 h-6 neon-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    }
    onClick={() => navigate('/study')}
  />

  <QuickActionCard
    title="Track Progress"
    description="Score improvement"
    color="purple"
    icon={
      <svg className="w-6 h-6 neon-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 3v18h18" />
        <path d="M8 14l3-3 2 2 4-4" />
      </svg>
    }
    onClick={() => navigate('/progress')}
  />

</div>


      {/* PROFILE */}
      {localUserData && (
        <div className="mb-12 neon-card rounded-xl p-6 neon-border-hover">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-semibold mb-2 text-white">Your Profile</h3>
              <p className="text-gray-400">Study goal: {localUserData?.studyGoal}</p>
              <p className="text-gray-400">Weekly target: {localUserData?.weeklyGoalHours} hours</p>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#0b1620] hover:bg-[#0e2130] text-white"
            >
              Edit
            </button>
          </div>

          {localUserData.subjects?.length > 0 && (
            <div>
              <p className="text-sm text-gray-400 mb-3">Your subjects:</p>
              <div className="flex flex-wrap gap-2">
                {localUserData.subjects.map((subject) => (
                  <div
                    key={subject}
                    className="bg-[#0b1620] text-[#00e5ff] px-3 py-1 rounded-full text-sm font-medium"
                  >
                    {subject}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* RECENT ACTIVITY */}
      <h2 className="text-2xl font-semibold mb-6 text-white">Recent Activity</h2>

      <div
        className={`neon-card rounded-xl p-6 flex items-center gap-4 neon-border-hover transition-all transform 
          ${animateActivity ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"} duration-700`}
      >
        <div className="w-10 h-10 rounded-lg bg-[#00e5ff]/20 text-[#00e5ff] flex items-center justify-center">
          <svg className="w-5 h-5 neon-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>

        <div className="flex-1">
          <div className="font-semibold mb-1 text-gray-100">
            Completed {todayMinutes}-minute study session
          </div>
          <div className="text-gray-400 text-sm">2 hours ago</div>
        </div>

        <div className="px-4 py-2 bg-[#0b1620] rounded-lg font-semibold text-[#00e5ff]">
          +{todayMinutes} min
        </div>
      </div>

      <div className="mt-4 text-lg text-cyan-300 font-semibold">
        ⏱ Total Time Today: <span className="text-white">{todayMinutes} min</span>
      </div>

      {/* SAVED STUDY PLANS */}
      <div className="mt-12">
        <h2 className="text-2xl font-semibold mb-4 text-white">📌 Saved Study Timetables</h2>

        {loadingPlans && <p className="text-gray-400">Loading your timetables...</p>}

        {!loadingPlans && savedPlans.length === 0 && (
          <p className="text-gray-400">No saved timetables yet. Generate one in the Study Plan page.</p>
        )}

        {!loadingPlans && savedPlans.length > 0 && (
          <div className="neon-card p-6 rounded-xl mt-4">
            {savedPlans.map((entry, planIndex) => {
              const completed = entry.completedLines || [];
              const visibleLines = entry.plan;
              if (visibleLines.length === 0) return null;

              return (
                <div key={entry.id} className="mb-6 pb-4 border-b border-gray-800 last:border-b-0">
                  <h3 className="text-lg font-semibold mb-3 text-cyan-300">
                    🗓 Plan {planIndex + 1}{" "}
                    {entry.createdAt && (
                      <span className="text-sm text-gray-400">
                        — {new Date(entry.createdAt).toLocaleString()}
                      </span>
                    )}
                  </h3>

                  <ul className="space-y-2">
                    {visibleLines.map((line, i) => (
                      <li key={i} className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={completed.includes(line)}
                          className="w-5 h-5"
                          onChange={() => toggleLineCompleted(entry.id, line)}
                        />
                        <span className="text-gray-200">{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-[#0b1620] p-6 rounded-xl w-full max-w-md border border-cyan-500">
            <h2 className="text-xl text-white font-semibold mb-4">Edit Profile</h2>

            <label className="text-gray-300 text-sm">Name</label>
            <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full p-2 rounded bg-[#081018] text-white mb-3" />

            <label className="text-gray-300 text-sm">Study Goal</label>
            <input value={editGoal} onChange={(e) => setEditGoal(e.target.value)} className="w-full p-2 rounded bg-[#081018] text-white mb-3" />

            <label className="text-gray-300 text-sm">Weekly Target Hours</label>
            <input type="number" value={editHours} onChange={(e) => setEditHours(e.target.value)} className="w-full p-2 rounded bg-[#081018] text-white mb-3" />

            <label className="text-gray-300 text-sm">Subjects (comma separated)</label>
            <input value={editSubjects} onChange={(e) => setEditSubjects(e.target.value)} className="w-full p-2 rounded bg-[#081018] text-white mb-4" />

            <div className="flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 bg-gray-600 rounded text-white">Cancel</button>

              <button onClick={saveProfile} className="px-4 py-2 bg-cyan-500 rounded text-black font-semibold">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
