import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import "./theme.css";
import NeonAssistant from "./assistant/NeonAssistant";

// Components
import Navbar from "./components/layout/Navbar";
import Dashboard from "./components/Dashboard";
import Chat from "./components/Chat";
import Study from "./components/ui/Study";
import StudyPlan from "./components/StudyPlan";
import Settings from "./components/ui/Settings";
import Tracker from "./components/Tracker";
import Auth from "./components/Auth";

// Firebase
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "./firebaseConfig";

// Firestore
import { doc, getDoc } from "firebase/firestore";
import type { DocumentData } from "firebase/firestore";

// Sound Provider
import SoundProvider, { useSoundContext } from "./components/provider/SoundProvider";


/* -----------------------------------------------
   InitSound Component
------------------------------------------------ */
const InitSound = () => {
  const { setEnabled } = useSoundContext();

  useEffect(() => {
    const saved = localStorage.getItem("soundEnabled");
    if (saved !== null) setEnabled(saved === "true");
  }, [setEnabled]);

  return null;
};


/* -----------------------------------------------
   MAIN APP COMPONENT
------------------------------------------------ */
const App = () => {
  const [firebaseUser, setFirebaseUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [onboarded, setOnboarded] = useState<boolean>(false);
  const [userProfile, setUserProfile] = useState<DocumentData | null>(null);
  // Fix flashing unwanted background
useEffect(() => {
  document.body.classList.add("app-loaded");
}, []);


  /* ⭐ Listen to Authentication */
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthLoading(false);

      if (user) console.log("Logged in UID:", user.uid);
    });

    return () => unsubscribe();
  }, []);

  /* ⭐ Load the User Profile From Firestore */
  useEffect(() => {
    const fetchProfile = async () => {
      if (!firebaseUser?.uid) return;

      const ref = doc(db, "users", firebaseUser.uid);
      const snap = await getDoc(ref);

      if (snap.exists()) {
        const data = snap.data();
        setUserProfile(data);
        setOnboarded(data.onboarding === true); // Firestore decides onboarding
      } else {
        setUserProfile(null);
        setOnboarded(false);
      }
    };

    fetchProfile();
  }, [firebaseUser]);

  /* Theme loading */
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "neon";
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  if (authLoading)
    return <div className="text-white p-10 text-center">Loading...</div>;

  return (
    <BrowserRouter>
      <SoundProvider>
        <InitSound />
        <MainLayout
          firebaseUser={firebaseUser}
          onboarded={onboarded}
          userProfile={userProfile}
        />
        <NeonAssistant />
      </SoundProvider>
    </BrowserRouter>
  );
};

export default App;



/* -------------------------------------------------
   MAIN LAYOUT + ROUTING
------------------------------------------------- */
const MainLayout = ({ firebaseUser, onboarded, userProfile }: any) => {
  const location = useLocation();
  const navigate = useNavigate();

  /* Redirect user AUTOMATICALLY after onboarding */
  useEffect(() => {
    if (firebaseUser && onboarded && location.pathname === "/onboarding") {
      navigate("/dashboard", { replace: true });
    }
  }, [firebaseUser, onboarded, location.pathname, navigate]);

  return (
    <>
      {/* Hide navbar only on /auth */}
      {location.pathname !== "/auth" && <Navbar />}

      {!firebaseUser ? (
        /* --------------------------------
           UNAUTHENTICATED ROUTES
        -------------------------------- */
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="*" element={<Navigate to="/auth" replace />} />
        </Routes>
      ) : (
        /* --------------------------------
           AUTHENTICATED ROUTES
        -------------------------------- */
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />


          {/* Main Screens */}
          <Route path="/dashboard" element={<Dashboard userData={userProfile} />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/study" element={<Study />} />
          <Route path="/study-plan" element={<StudyPlan />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/progress" element={<Tracker />} />

          {/* If not onboarded → force onboarding */}
          {!onboarded && (
            <Route path="*" element={<Navigate to="/onboarding" replace />} />
          )}

          {/* If onboarded already → no onboarding route allowed */}
          {onboarded && (
            <Route path="/onboarding" element={<Navigate to="/dashboard" replace />} />
          )}
        </Routes>
      )}
    </>
  );
};
