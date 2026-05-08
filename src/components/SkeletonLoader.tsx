import React from 'react';
import { StyleSheet, View, Animated } from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS } from '../theme';

const SkeletonLoader = () => {
  const animatedValue = new Animated.Value(0);

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const renderSkeletonCard = (key) => (
    <View key={key} style={styles.card}>
      <View style={styles.header}>
        <Animated.View style={[styles.avatar, { opacity }]} />
        <View>
          <Animated.View style={[styles.line, { width: 100, opacity }]} />
          <Animated.View style={[styles.line, { width: 60, height: 10, opacity }]} />
        </View>
      </View>
      <Animated.View style={[styles.line, { width: '100%', height: 80, opacity }]} />
      <View style={styles.footer}>
        <Animated.View style={[styles.circle, { opacity }]} />
        <Animated.View style={[styles.circle, { opacity }]} />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {[1, 2, 3].map(renderSkeletonCard)}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.border,
    marginRight: SPACING.sm,
  },
  line: {
    height: 15,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    marginTop: SPACING.md,
  },
  circle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.border,
    marginRight: SPACING.lg,
  },
});

export default SkeletonLoader;
