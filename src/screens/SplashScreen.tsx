import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, TYPOGRAPHY, SPACING, BORDER_RADIUS } from '../theme';

const SplashScreen = ({ navigation }) => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Text style={styles.logo}>TEXT</Text>
          <Text style={styles.subtitle}>THE OBSIDIAN GALLERY</Text>
          <Text style={styles.slogan}>Lis. Ressens. Passe.</Text>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.button}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.buttonText}>Commencer</Text>
          </TouchableOpacity>

          <View style={styles.links}>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>CONNEXION</Text>
            </TouchableOpacity>
            <Text style={styles.separator}> / </Text>
            <TouchableOpacity>
              <Text style={styles.linkText}>AIDE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logo: {
    ...TYPOGRAPHY.logo,
  },
  subtitle: {
    ...TYPOGRAPHY.subtitle,
    marginTop: SPACING.sm,
  },
  slogan: {
    ...TYPOGRAPHY.slogan,
  },
  footer: {
    position: 'absolute',
    bottom: SPACING.xxl,
    width: '100%',
    alignItems: 'center',
  },
  button: {
    backgroundColor: COLORS.accent,
    width: '100%',
    height: 56,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  buttonText: {
    color: COLORS.accentText,
    fontSize: 16,
    fontWeight: '600',
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  linkText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    letterSpacing: 1,
  },
  separator: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
});

export default SplashScreen;
