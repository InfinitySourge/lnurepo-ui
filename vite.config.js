import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  const origin = new URL(env.VITE_API_ORIGIN || 'https://api.lnurepo.info');
  if (origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password
      || !['http:', 'https:'].includes(origin.protocol) || (command === 'build' && origin.protocol !== 'https:')) {
    throw new Error('Invalid API origin');
  }
  return {
    plugins: [react(), tailwindcss(), {
      name: 'production-csp',
      transformIndexHtml(html) {
        if (command !== 'build') return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
        const csp = html.replaceAll('https://api.lnurepo.info', origin.origin);
        // MSAL exchanges the sign-in code for tokens with fetch to Entra.
        return env.VITE_ENTRA_CLIENT_ID ? csp.replace("connect-src 'self' " + origin.origin, "connect-src 'self' " + origin.origin + ' https://login.microsoftonline.com') : csp;
      },
    }],
    build: { sourcemap: false },
    test: { include: ['src/**/*.test.{js,jsx}'], environment: 'jsdom', globals: true, setupFiles: ['./src/test-setup.js'] },
  };
});
