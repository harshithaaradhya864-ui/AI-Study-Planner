import { useSoundContext } from "../components/provider/SoundProvider";

const useSound = () => {
  const { enabled } = useSoundContext();

  const playSound = (path: string) => {
    if (!enabled) return;

    const audio = new Audio(path);
    audio.volume = 0.4;
    audio.play().catch(() => {});
  };

  return { playSound };
};

export default useSound;
