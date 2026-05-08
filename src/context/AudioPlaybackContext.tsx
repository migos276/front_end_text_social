import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Audio } from "expo-av";

const AudioPlaybackContext = createContext(undefined);

export const AudioPlaybackProvider = ({ children }) => {
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    Audio.setAudioModeAsync({
      staysActiveInBackground: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
    }).catch(() => null);
  }, []);

  const value = useMemo(
    () => ({
      isMuted,
      toggleMuted: () => setIsMuted((current) => !current),
      setMuted: setIsMuted,
    }),
    [isMuted],
  );

  return (
    <AudioPlaybackContext.Provider value={value}>
      {children}
    </AudioPlaybackContext.Provider>
  );
};

export const useAudioPlayback = () => {
  const context = useContext(AudioPlaybackContext);
  if (!context) {
    throw new Error("useAudioPlayback doit etre utilise dans un AudioPlaybackProvider");
  }
  return context;
};
