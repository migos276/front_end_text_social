# TEXT – The Obsidian Gallery (Frontend Mobile)

Cette application est le frontend mobile de "TEXT – The Obsidian Gallery", une plateforme littéraire minimaliste.

## Stack Technique
- **React Native** avec **Expo** (SDK 51)
- **React Navigation** (Stack + Bottom Tabs)
- **Axios** pour les appels API
- **AsyncStorage** pour la persistance des sessions
- **Context API** pour la gestion d'état global
- **React Native Reanimated** pour les animations fluides
- **Lucide React Native** pour l'iconographie

## Installation

1. Assurez-vous d'avoir Node.js installé.
2. Installez les dépendances :
   ```bash
   npm install
   ```
3. Installez l'application Expo Go sur votre téléphone (iOS ou Android).

## Lancement

Pour lancer le serveur de développement Expo :
```bash
npm start
```

Scannez le code QR affiché dans votre terminal avec l'application Expo Go pour voir l'application sur votre appareil.

## Structure du Projet
- `src/theme/` : Centralisation des couleurs, typographies et espacements.
- `src/navigation/` : Configuration de la navigation (Auth vs Main).
- `src/screens/` : Tous les écrans de l'application.
- `src/components/` : Composants UI réutilisables.
- `src/services/` : Logique de communication avec le backend Django.
- `src/context/` : Gestion de l'authentification.

## Identité Visuelle
L'application respecte un design "Obsidian" :
- Fond noir pur (#000000)
- Typographie blanche minimaliste
- Expérience immersive pour la lecture
- Animations de swipe vertical pour le flux de pensées
