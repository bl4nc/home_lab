import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const DEFAULT_ALLOWED_HOSTS = [
  'localhost',
  '127.0.0.1',
];

function parseAllowedHosts(rawHosts?: string): string[] {
  if (!rawHosts) {
    return DEFAULT_ALLOWED_HOSTS;
  }

  const hosts = rawHosts
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean);

  return hosts.length > 0 ? hosts : DEFAULT_ALLOWED_HOSTS;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const allowedHosts = parseAllowedHosts(process.env.VITE_ALLOWED_HOSTS ?? env.VITE_ALLOWED_HOSTS);

  return {
    base: './',
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 5173,
      allowedHosts,
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
      allowedHosts,
    },
  };
});
