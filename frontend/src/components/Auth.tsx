import { useState } from "react";
import { auth, googleProvider, db } from "../firebaseConfig";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,   // ⬅️ ADDED HERE
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";

const Auth = () => {
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      alert("Logged in successfully!");
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEmailLogin = async () => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      alert("Login successful!");
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEmailSignup = async () => {
    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, password);

      await setDoc(doc(db, "users", userCred.user.uid), {
        email: userCred.user.email,
        onboarding: false,
        createdAt: new Date(),
      });

      alert("Account created! You can now log in.");
      setActiveTab("login");
    } catch (error: any) {
      alert(error.message);
    }
  };

  // 🔥 ADD THIS EXACTLY HERE — FORCE PASSWORD RESET
  const handleForceReset = async () => {
    try {
      await sendPasswordResetEmail(auth, email);
      alert("Password reset email sent. Check your inbox.");
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6">

      <div className="
        backdrop-blur-xl 
        bg-[#0b1620]/60 
        border border-cyan-500/20 
        shadow-[0_0_35px_rgba(0,255,255,0.25)] 
        rounded-3xl 
        p-14 
        w-full 
        max-w-xl
        scale-[1.05]
        transition
      ">

        <div className="flex mb-8 border-b border-white/30">
          <button
            onClick={() => setActiveTab("login")}
            className={`flex-1 py-3 text-lg ${
              activeTab === "login"
                ? "text-white border-b-2 border-white"
                : "text-gray-300"
            }`}
          >
            Login
          </button>

          <button
            onClick={() => setActiveTab("signup")}
            className={`flex-1 py-3 text-lg ${
              activeTab === "signup"
                ? "text-white border-b-2 border-white"
                : "text-gray-300"
            }`}
          >
            Sign Up
          </button>
        </div>

        <input
          type="email"
          className="w-full p-3 bg-white/20 text-white placeholder-gray-200
          border border-white/30 rounded-xl mb-4 outline-none"
          placeholder="Email address"
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          className="w-full p-3 bg-white/20 text-white placeholder-gray-200
          border border-white/30 rounded-xl mb-6 outline-none"
          placeholder="Password"
          onChange={(e) => setPassword(e.target.value)}
        />

        {activeTab === "login" ? (
          <button
            onClick={handleEmailLogin}
            className="w-full py-3 bg-white/20 hover:bg-white/30
            text-white rounded-xl text-lg transition"
          >
            Login
          </button>
        ) : (
          <button
            onClick={handleEmailSignup}
            className="w-full py-3 bg-white/20 hover:bg-white/30
            text-white rounded-xl text-lg transition"
          >
            Create Account
          </button>
        )}

        {/* 🔥 TEMPORARY FIX BUTTON — CLICK THIS TO RECEIVE RESET EMAIL */}
        <button
          onClick={handleForceReset}
          className="w-full py-2 mt-3 text-cyan-300 underline"
        >
          Forgot Password? (Reset & Enable Email Login)
        </button>

        <div className="text-center text-gray-200 my-4">— OR —</div>

        <button
          onClick={handleGoogleLogin}
          className="w-full py-3 bg-red-600 hover:bg-red-500 rounded-xl text-lg text-white transition"
        >
          Continue with Google
        </button>
      </div>
    </div>
  );
};

export default Auth;
