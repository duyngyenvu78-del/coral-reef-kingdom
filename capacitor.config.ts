import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.coralreefkingdom.game',
  appName: 'Đế Chế Rạn San Hô',
  webDir: 'dist',
  backgroundColor: '#04263f',
  // App chạy từ https://localhost; không cho phép http thường.
  server: { androidScheme: 'https', cleartext: false },
  android: { allowMixedContent: false },
};

export default config;
