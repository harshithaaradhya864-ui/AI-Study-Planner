import { useState } from "react";
import { auth } from "../firebaseConfig";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";

const Signup = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignup = async () => {
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      navigate("/dashboard");
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="h-screen flex items-center justify-center bg-[#05060a] text-white">
      <div className="bg-[#0b1620] p-10 rounded-2xl border border-cyan-700 w-full max-w-md">
        <h1 className="text-3xl font-bold mb-6 text-center">Sign Up</h1>

        <input
          className="w-full p-3 bg-black/40 border border-cyan-700 rounded-lg mb-4"
          placeholder="Email"
          type="email"
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="w-full p-3 bg-black/40 border border-cyan-700 rounded-lg mb-4"
          placeholder="Password"
          type="password"
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={handleSignup}
          className="w-full py-3 bg-green-700 hover:bg-green-900 rounded-xl font-bold"
        >
          Create Account
        </button>

        <p
          className="text-center mt-4 text-cyan-400 cursor-pointer"
          onClick={() => navigate("/login")}
        >
          Already have an account? Login →
        </p>
      </div>
    </div>
  );
};

export default Signup;

