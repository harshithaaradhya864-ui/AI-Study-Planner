// --- FULL UPDATED SETTINGS.TSX (GLOBAL SOUND + FIRESTORE SYNC) ---

import React, { useState, useEffect } from "react";
import { db } from "../../firebaseConfig";
import { doc, getDoc, setDoc } from "firebase/firestore";

// ✅ USE GLOBAL SOUND CONTEXT instead
import { useSoundContext } from "../../components/provider/SoundProvider";

type ThemeName = "neon" | "dark" | "slate" | "carbon" | "purple";

interface SettingsData {
  theme: ThemeName;
  pomodoro: number;
  shortBreak: number;
  longBreak: number;
  autoBreak: boolean;
  dailyGoal: number;
  pushNotifications: boolean;
  soundEffects: boolean;
}

const DEFAULT_SETTINGS: SettingsData = {
  theme: "neon",
  pomodoro: 25,
  shortBreak: 5,
  longBreak: 15,
  autoBreak: false,
  dailyGoal: 8,
  pushNotifications: false,
  soundEffects: false,
};

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  // 🔊 GLOBAL SOUND CONTROL (Fix: correct hook)
  const { setEnabled } = useSoundContext();

  const userEmail = typeof window !== "undefined"
    ? localStorage.getItem("userEmail")
    : null;

  // 🔥 Load settings from Firestore + apply theme + sync sound
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const storedTheme = localStorage.getItem("theme") as ThemeName | null;
        if (storedTheme) {
          document.documentElement.setAttribute("data-theme", storedTheme);
        }

        if (!userEmail) {
          setLoading(false);
          return;
        }

        const ref = doc(db, "userSettings", userEmail);
        const snap = await getDoc(ref);

        if (snap.exists()) {
          const data = snap.data() as Partial<SettingsData>;
          const merged: SettingsData = { ...DEFAULT_SETTINGS, ...data };
          setSettings(merged);

          // Apply theme
          document.documentElement.setAttribute("data-theme", merged.theme);
          localStorage.setItem("theme", merged.theme);

          // 🔊 Sync global sound state
          setEnabled(merged.soundEffects);
          localStorage.setItem("soundEnabled", String(merged.soundEffects));

        } else {
          await setDoc(ref, DEFAULT_SETTINGS);
          setSettings(DEFAULT_SETTINGS);
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [userEmail, setEnabled]);

  // 🔥 Save settings globally + Firestore + local
  const saveSettings = async (updated: Partial<SettingsData>) => {
    const newSettings = { ...settings, ...updated };
    setSettings(newSettings);

    // Apply theme immediately
    if (updated.theme) {
      document.documentElement.setAttribute("data-theme", updated.theme);
      localStorage.setItem("theme", updated.theme);
    }

    // 🔊 Apply global sound toggle immediately
    if (updated.soundEffects !== undefined) {
      setEnabled(updated.soundEffects);
      localStorage.setItem("soundEnabled", String(updated.soundEffects));
    }

    if (!userEmail) return;

    try {
      const ref = doc(db, "userSettings", userEmail);
      await setDoc(ref, newSettings, { merge: true });
    } catch (err) {
      console.error("Failed to save settings:", err);
    }
  };

  // HANDLERS
  const handleThemeChange = (theme: ThemeName) => saveSettings({ theme });
  const handlePomodoroChange = (value: number) => saveSettings({ pomodoro: value });
  const handleShortBreakChange = (value: number) => saveSettings({ shortBreak: value });
  const handleLongBreakChange = (value: number) => saveSettings({ longBreak: value });
  const handleDailyGoalChange = (value: number) => saveSettings({ dailyGoal: value });
  const handleAutoBreakToggle = (checked: boolean) => saveSettings({ autoBreak: checked });

  // 🔊 FIXED toggle handler
  const handleSoundToggle = (checked: boolean) => {
    setEnabled(checked);                 // <-- updates global sound immediately
    saveSettings({ soundEffects: checked });
  };

  const handlePushNotificationsToggle = async (checked: boolean) => {
    saveSettings({ pushNotifications: checked });

    try {
        await fetch("https://ai-study-planner-backend-5g49.onrender.com/api/settings/notifications"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: localStorage.getItem("userEmail"),
          notificationsEnabled: checked,
          schedule: ["18:00", "20:00"],
        }),
      };
    } catch (err) {
      console.error("Failed to update notification settings API:", err);
    }
  };

  if (loading)
    return <div className="min-h-screen px-10 py-10 text-white">Loading settings…</div>;

  return (
    <div className="min-h-screen px-10 py-10 text-white space-y-10">

      <h1 className="text-4xl font-bold mb-4">⚙️ Settings</h1>

      {/* 🌙 APPEARANCE SECTION */}
      <section className="neon-card p-6 rounded-2xl space-y-4">
        <h2 className="text-xl font-semibold">👁 Appearance</h2>

        <div className="flex gap-3 flex-wrap">
          {["neon", "dark", "slate", "carbon", "purple"].map((t) => (
            <button
              key={t}
              onClick={() => handleThemeChange(t as ThemeName)}
              className={`px-4 py-2 rounded-xl ${
                settings.theme === t ? "bg-[var(--accent)] text-black" : "bg-white/5"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      {/* 📚 STUDY SETTINGS */}
      <section className="neon-card p-6 rounded-2xl space-y-6">

        <div className="grid grid-cols-2 gap-6">

          {/* Pomodoro */}
          <div>
            <label className="block mb-2 text-sm">Pomodoro Length</label>
            <select
              className="bg-black/40 px-4 py-2 rounded-xl"
              value={settings.pomodoro}
              onChange={(e) => handlePomodoroChange(Number(e.target.value))}
            >
              <option value={25}>25 min</option>
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
            </select>
          </div>

          {/* Daily Goal */}
          <div>
            <label className="block mb-2 text-sm">Daily Study Goal</label>
            <select
              className="bg-black/40 px-4 py-2 rounded-xl"
              value={settings.dailyGoal}
              onChange={(e) => handleDailyGoalChange(Number(e.target.value))}
            >
              <option value={6}>6 sessions</option>
              <option value={8}>8 sessions</option>
              <option value={10}>10 sessions</option>
            </select>
          </div>

          {/* Short Break */}
          <div>
            <label className="block mb-2 text-sm">Short Break</label>
            <select
              className="bg-black/40 px-4 py-2 rounded-xl"
              value={settings.shortBreak}
              onChange={(e) => handleShortBreakChange(Number(e.target.value))}
            >
              <option value={5}>5 min</option>
              <option value={10}>10 min</option>
            </select>
          </div>

          {/* Long Break */}
          <div>
            <label className="block mb-2 text-sm">Long Break</label>
            <select
              className="bg-black/40 px-4 py-2 rounded-xl"
              value={settings.longBreak}
              onChange={(e) => handleLongBreakChange(Number(e.target.value))}
            >
              <option value={15}>15 min</option>
              <option value={20}>20 min</option>
              <option value={30}>30 min</option>
            </select>
          </div>
        </div>

        {/* Auto Break */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <span className="text-sm">Auto-start breaks</span>

          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={settings.autoBreak}
              onChange={(e) => handleAutoBreakToggle(e.target.checked)}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>
      </section>

      {/* 🔔 NOTIFICATIONS */}
      <section className="neon-card p-6 rounded-2xl space-y-4">
  <h2 className="text-xl font-semibold">🔔 Notifications</h2>

  <label className="toggle-switch">
    <input
      type="checkbox"
      checked={settings.pushNotifications}
      onChange={(e) => handlePushNotificationsToggle(e.target.checked)}
    />
    <span className="toggle-slider"></span>
  </label>
</section>


      {/* 🔊 SOUND EFFECTS */}
      <section className="neon-card p-6 rounded-2xl space-y-4">
  <h2 className="text-xl font-semibold">🔊 Sound Effects</h2>

  <label className="toggle-switch">
    <input
      type="checkbox"
      checked={settings.soundEffects}
      onChange={(e) => handleSoundToggle(e.target.checked)}
    />
    <span className="toggle-slider"></span>
  </label>
</section>


    </div>
  );
};

export default Settings;
