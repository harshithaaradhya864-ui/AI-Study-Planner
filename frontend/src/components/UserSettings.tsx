import { useState, useEffect } from 'react';

import { auth, db } from "../firebaseConfig";
import { doc, setDoc, getDoc } from "firebase/firestore";

interface UserSettingsProps {
  userData: any | null;
  onClose: () => void;
  onUpdate: (data: any) => void;
  onResetOnboarding: () => void;
}

// Local fallback structure so TypeScript does NOT complain
const emptyUserData = {
  name: '',
  email: '',
  studyGoal: '',
  weeklyGoalHours: 10,
  subjects: [],
};

const UserSettings = ({ userData, onClose, onUpdate, onResetOnboarding }: UserSettingsProps) => {
  const [editedData, setEditedData] = useState<any>(
    userData || emptyUserData
  );

  const [customSubject, setCustomSubject] = useState('');

  // ⭐ Load user settings from Firestore
  useEffect(() => {
    const loadSettings = async () => {
      const user = auth.currentUser;
      if (!user) return;

      const settingsRef = doc(db, "users", user.uid, "userSettings", "settings");
      const snap = await getDoc(settingsRef);

      if (snap.exists()) {
        setEditedData(snap.data());
      } else if (userData) {
        setEditedData(userData);
      }
    };

    loadSettings();
  }, [userData]);

  const handleAddSubject = () => {
    if (customSubject.trim() && !editedData.subjects.includes(customSubject.trim())) {
      setEditedData({
        ...editedData,
        subjects: [...editedData.subjects, customSubject.trim()],
      });
      setCustomSubject('');
    }
  };

  const handleRemoveSubject = (subject: string) => {
    setEditedData({
      ...editedData,
      subjects: editedData.subjects.filter((s: string) => s !== subject),
    });
  };

  // ⭐ Save settings BOTH to Firestore and parent component
  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return alert("You must be logged in.");

    try {
      const settingsRef = doc(db, "users", user.uid, "userSettings", "settings");

      // Save settings inside Firestore
      await setDoc(settingsRef, editedData, { merge: true });

      // Update parent state
      onUpdate(editedData);

      onClose();
    } catch (error) {
      console.error(error);
      alert("Failed to save user settings");
    }
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset and go through onboarding again? This will clear all your current settings.')) {
      onResetOnboarding();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="sticky top-0 bg-gray-900 border-b border-gray-800 px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">User Settings</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded-lg transition"
          >
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">

          {/* Basic Info */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Basic Information</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Name</label>
                <input
                  type="text"
                  value={editedData.name}
                  onChange={(e) => setEditedData({ ...editedData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 text-white rounded-xl focus:ring-2 focus:ring-purple-600 focus:border-transparent outline-none transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                <input
                  type="email"
                  value={editedData.email}
                  onChange={(e) => setEditedData({ ...editedData, email: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 text-white rounded-xl focus:ring-2 focus:ring-purple-600 focus:border-transparent outline-none transition"
                />
              </div>
            </div>
          </div>

          {/* Study Goals */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Study Goals</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Primary Goal</label>
                <select
                  value={editedData.studyGoal}
                  onChange={(e) => setEditedData({ ...editedData, studyGoal: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 text-white rounded-xl focus:ring-2 focus:ring-purple-600 focus:border-transparent outline-none transition"
                >
                  <option value="Prepare for exams">Prepare for exams</option>
                  <option value="Learn new skills">Learn new skills</option>
                  <option value="Career development">Career development</option>
                  <option value="Personal growth">Personal growth</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Weekly study goal: <span className="font-bold text-purple-400">{editedData.weeklyGoalHours} hours</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="40"
                  value={editedData.weeklyGoalHours}
                  onChange={(e) => setEditedData({ ...editedData, weeklyGoalHours: parseInt(e.target.value) })}
                  className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-purple-600"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-2">
                  <span>1 hr/week</span>
                  <span>40 hrs/week</span>
                </div>
              </div>
            </div>
          </div>

          {/* Subjects */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Subjects</h3>

            <div className="mb-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddSubject()}
                  placeholder="Add a subject"
                  className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 text-white rounded-xl focus:ring-2 focus:ring-purple-600 focus:border-transparent outline-none transition placeholder-gray-500"
                />
                <button
                  onClick={handleAddSubject}
                  disabled={!customSubject.trim()}
                  className="px-6 py-3 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add
                </button>
              </div>
            </div>

            {editedData.subjects.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {editedData.subjects.map((subject: string) => (
                  <div
                    key={subject}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2"
                  >
                    {subject}
                    <button
                      onClick={() => handleRemoveSubject(subject)}
                      className="hover:bg-white/20 rounded-full p-0.5 transition"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No subjects added yet</p>
            )}
          </div>

          {/* Danger Zone */}
          <div className="pt-4 border-t border-gray-800">
            <h3 className="text-lg font-semibold text-red-400 mb-3">Danger Zone</h3>
            <button
              onClick={handleReset}
              className="px-6 py-3 bg-red-600/10 border border-red-600 text-red-400 font-semibold rounded-xl hover:bg-red-600/20 transition"
            >
              Reset & Restart Onboarding
            </button>
            <p className="text-gray-500 text-sm mt-2">This will clear all your settings and show the onboarding again.</p>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-900 border-t border-gray-800 px-6 py-4 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 border-2 border-gray-700 text-white font-semibold rounded-xl hover:bg-gray-800 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl hover:shadow-lg transition"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserSettings;
