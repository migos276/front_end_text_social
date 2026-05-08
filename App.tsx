import React from 'react';
import { registerRootComponent } from 'expo';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { AudioPlaybackProvider } from './src/context/AudioPlaybackContext';
import Navigation from './src/navigation';
import { COLORS } from './src/theme';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AudioPlaybackProvider>
          <AuthProvider>
            <View style={styles.container}>
              <StatusBar style="light" />
              <Navigation />
            </View>
          </AuthProvider>
        </AudioPlaybackProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});

registerRootComponent(App);
