// Capacitor configuration for wrapping the built `dist/` bundle into an Android APK
export default {
  appId: 'com.apexfit.app',
  appName: 'APEX FIT',
  webDir: 'dist',
  backgroundColor: '#000000',
  android: {
    allowMixedContent: false,
    backgroundColor: '#000000',
  },
  server: {
    androidScheme: 'https',
  },
};
