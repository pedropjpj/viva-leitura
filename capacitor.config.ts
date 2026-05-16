import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.vivaleitura',
  appName: 'Viva Leitura',
  webDir: 'dist',
  server: {
    // Aponta o app nativo para o site publicado (SSR no Lovable Cloud).
    // Assim o APK sempre carrega a versão mais recente sem rebuild.
    url: 'https://viva-leitura-essentials.lovable.app',
    cleartext: true,
  },
};

export default config;
