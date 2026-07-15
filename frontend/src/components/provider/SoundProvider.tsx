import { createContext, useContext, useEffect, useState } from "react";

const SoundContext = createContext<any>(null);

const SoundProvider = ({ children }: any) => {
  const [enabled, setEnabled] = useState(true);

  // Load saved sound setting on startup
  useEffect(() => {
    const saved = localStorage.getItem("soundEnabled");
    if (saved !== null) setEnabled(saved === "true");
  }, []);

  // Save whenever updated
  useEffect(() => {
    localStorage.setItem("soundEnabled", String(enabled));
  }, [enabled]);

  // 🔊 GLOBAL CLICK LISTENER — UPDATED TO REMOVE LISTENER WHEN OFF
  useEffect(() => {
    const handleClick = () => {
      const audio = new Audio("/sounds/click.mp3");
      audio.volume = 0.4;
      audio.play().catch(() => {});
    };

    if (enabled) {
      // ✅ Only add listener when sound is ON
      document.addEventListener("click", handleClick, true);
    } else {
      // ❌ Remove listener when sound is OFF
      document.removeEventListener("click", handleClick, true);
    }

    // 🧹 cleanup ensures no duplicated listeners
    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, [enabled]);

  return (
    <SoundContext.Provider value={{ enabled, setEnabled }}>
      {children}
    </SoundContext.Provider>
  );
};

export const useSoundContext = () => useContext(SoundContext);
export default SoundProvider;
