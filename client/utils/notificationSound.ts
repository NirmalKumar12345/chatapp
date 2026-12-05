
let audioContext: AudioContext | null = null;

export const NOTIFICATION_SOUND_KEY = "chatapp-notification-sound";

const getAudioContext = () => {
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext ||
      (window as typeof window & {
        webkitAudioContext?: typeof AudioContext;
      }).webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error("Web Audio API is not supported");
    }

    audioContext = new AudioContextClass();
  }

  return audioContext;
};

// Call this from a user click to unlock browser audio.
export const enableNotificationSound = async (): Promise<boolean> => {
  try {
    const context = getAudioContext();

    if (context.state !== "running") {
      await context.resume();
    }

    return context.state === "running";
  } catch (error) {
    console.error("Failed to enable notification sound:", error);
    return false;
  }
};

// Play the custom notification beep.
export const playNotificationSound = async (): Promise<boolean> => {
  try {
    const context = getAudioContext();

    if (context.state !== "running") {
      await context.resume();
    }

    if (context.state !== "running") {
      return false;
    }

    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    const now = context.currentTime;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, now);

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.26);

    return true;
  } catch (error) {
    console.error("Failed to play notification sound:", error);
    return false;
  }
};
