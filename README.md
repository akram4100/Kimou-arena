# Capacitor Integration Guide

## Installation
1. Install Capacitor packages:
   ```bash
   npm install @capacitor/core @capacitor/cli
   npx cap init "Kimou Arena" com.kimou.arena
   npx cap add android
   ```

## Usage in React Components
To use Capacitor plugins in your React app:

1. Import Capacitor and plugins:
   ```javascript
   import { Capacitor } from '@capacitor/core';
   import { Plugins } from '@capacitor/core';
   const { Geolocation } = Plugins;
   ```

2. Access native features:
   ```javascript
   async function getCurrentLocation() {
     const coords = await Geolocation.getCurrentPosition();
     console.log('Latitude:', coords.coords.latitude);
   }
   ```

3. Call from React components:
   ```javascript
   useEffect(() => {
     if (Capacitor.isNativePlatform()) {
       getCurrentLocation();
     }
   }, []);
   ```

## Build Commands
- Sync assets: `npm run cap:sync`
- Build for Android: `npm run cap:build`
- Open Android project: `npm run cap:open:android`