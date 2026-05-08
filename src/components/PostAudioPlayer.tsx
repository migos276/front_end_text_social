import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Audio } from "expo-av";
import { Pause, Play } from "lucide-react-native";

import { useAudioPlayback } from "../context/AudioPlaybackContext";
import { BORDER_RADIUS, COLORS, SPACING } from "../theme";
import AudioIndicator from "./AudioIndicator";

const formatAudioDuration = (durationMs) => {
  if (!durationMs) {
    return null;
  }

  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

const PostAudioPlayer = ({ audioUrl, audioTitle, audioDurationMs, shouldPlay = false }) => {
  const { isMuted } = useAudioPlayback();
  const soundRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadSound = async () => {
      if (!audioUrl) {
        return;
      }

      setIsPreparing(true);
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: audioUrl },
          {
            shouldPlay: false,
            isLooping: true,
            volume: isMuted ? 0 : 1,
          },
        );

        if (!isMounted) {
          await sound.unloadAsync();
          return;
        }

        soundRef.current = sound;
        setIsLoaded(true);
      } catch {
        setIsLoaded(false);
      } finally {
        if (isMounted) {
          setIsPreparing(false);
        }
      }
    };

    loadSound();

    return () => {
      isMounted = false;
      const currentSound = soundRef.current;
      soundRef.current = null;
      if (currentSound) {
        currentSound.unloadAsync().catch(() => null);
      }
    };
  }, [audioUrl]);

  useEffect(() => {
    const syncPlayback = async () => {
      const sound = soundRef.current;
      if (!sound) {
        return;
      }

      try {
        await sound.setVolumeAsync(isMuted ? 0 : 1);

        if (shouldPlay && !isMuted) {
          await sound.playAsync();
          setIsPlaying(true);
        } else {
          await sound.pauseAsync();
          setIsPlaying(false);
        }
      } catch {
        setIsPlaying(false);
      }
    };

    syncPlayback();
  }, [isMuted, shouldPlay]);

  const handleToggle = async () => {
    const sound = soundRef.current;
    if (!sound || !isLoaded) {
      return;
    }

    try {
      if (isPlaying) {
        await sound.pauseAsync();
        setIsPlaying(false);
      } else {
        await sound.playAsync();
        setIsPlaying(true);
      }
    } catch {
      setIsPlaying(false);
    }
  };

  if (!audioUrl) {
    return null;
  }

  return (
    <TouchableOpacity style={styles.container} onPress={handleToggle} activeOpacity={0.85}>
      <View style={styles.left}>
        {isPreparing ? (
          <ActivityIndicator color={COLORS.text} size="small" />
        ) : isPlaying ? (
          <Pause color={COLORS.text} size={16} />
        ) : (
          <Play color={COLORS.text} size={16} />
        )}
        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>
            {audioTitle || "Ambiance audio"}
          </Text>
          <Text style={styles.subtitle}>
            {formatAudioDuration(audioDurationMs) || "Audio"} {isMuted ? "• muet" : ""}
          </Text>
        </View>
      </View>
      <AudioIndicator active={isPlaying && !isMuted} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginTop: SPACING.md,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: SPACING.md,
  },
  meta: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  title: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
});

export default PostAudioPlayer;
