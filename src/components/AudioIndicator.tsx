import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

import { COLORS, SPACING } from "../theme";

const AudioIndicator = ({ active = false }) => {
  const first = useRef(new Animated.Value(0.4)).current;
  const second = useRef(new Animated.Value(0.7)).current;
  const third = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (!active) {
      first.setValue(0.4);
      second.setValue(0.7);
      third.setValue(0.5);
      return;
    }

    const animateBar = (value, toValue) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue,
            duration: 320,
            useNativeDriver: false,
          }),
          Animated.timing(value, {
            toValue: 0.35,
            duration: 320,
            useNativeDriver: false,
          }),
        ]),
      );

    const animation = Animated.parallel([
      animateBar(first, 1),
      animateBar(second, 0.85),
      animateBar(third, 1.1),
    ]);

    animation.start();
    return () => animation.stop();
  }, [active, first, second, third]);

  return (
    <View style={styles.container}>
      <Text style={styles.note}>🎵</Text>
      <View style={styles.bars}>
        {[first, second, third].map((value, index) => (
          <Animated.View
            key={index}
            style={[
              styles.bar,
              {
                height: value.interpolate({
                  inputRange: [0, 1.2],
                  outputRange: [6, 18],
                }),
                opacity: active ? 1 : 0.5,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  note: {
    fontSize: 14,
    marginRight: SPACING.xs,
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 18,
  },
  bar: {
    width: 3,
    marginRight: 2,
    borderRadius: 4,
    backgroundColor: COLORS.text,
  },
});

export default AudioIndicator;
