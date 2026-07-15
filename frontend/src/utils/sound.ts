import { useSoundContext } from "../components/provider/SoundProvider";

export const playSound = (audioSrc: string) => {
  const { enabled } = useSoundContext();
  if (!enabled) return; // 🔥 no playback if disabled

  const audio = new Audio(audioSrc);
  audio.volume = 0.4;
  audio.play().catch(() => {});
};
