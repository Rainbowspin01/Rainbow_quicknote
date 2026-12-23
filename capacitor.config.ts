import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rainbow.quicknote',
  appName: 'Rainbow简记',
  webDir: 'dist',
  android: {
    // 由 MainActivity.java 统一处理 systemBars + displayCutout + ime（软键盘）安全区与视口缩放
    adjustMarginsForEdgeToEdge: 'disable',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
    },
  },
};

export default config;
