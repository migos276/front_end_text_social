import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { Volume2, VolumeX } from "lucide-react-native";

import { useAudioPlayback } from "../context/AudioPlaybackContext";
import { BORDER_RADIUS, COLORS, SPACING } from "../theme";

const GlobalMuteButton = () => {
  const { isMuted, toggleMuted } = useAudioPlayback();

  return (
    <TouchableOpacity style={styles.button} onPress={toggleMuted}>
      {isMuted ? (
        <VolumeX color={COLORS.text} size={16} />
      ) : (
        <Volume2 color={COLORS.text} size={16} />
      )}
      <Text style={styles.label}>{isMuted ? "Son coupe" : "Son actif"}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.28)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  label: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    marginLeft: SPACING.xs,
  },
});

export default GlobalMuteButton;
