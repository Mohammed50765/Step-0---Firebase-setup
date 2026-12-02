import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

export const SW_BUILD_ID_PLACEHOLDER = '__MAYDAN_BUILD_ID__';

export function resolveSwBuildId(
  env: Record<string, string | undefined> = process.env,
  nowMs: number = Date.now()
): string {
  const rawSha = String(env.CF_PAGES_COMMIT_SHA || '').trim();
  const shortSha = rawSha.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  const stamp = Math.max(0, Math.floor(nowMs)).toString(36);
  return shortSha ? `${shortSha}-${stamp}` : stamp;
}

export function injectSwBuildId(source: string, buildId: string): string {
  const cleanId = String(buildId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return source;
  return source.split(SW_BUILD_ID_PLACEHOLDER).join(cleanId);
}

export function maydanSwVersionPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'maydan-sw-version-plugin',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir || 'dist';
    },
    closeBundle() {
      const distSwPath = path.resolve(process.cwd(), outDir, 'sw.js');
      if (!fs.existsSync(distSwPath)) return;
      const source = fs.readFileSync(distSwPath, 'utf8');
      if (!source.includes(SW_BUILD_ID_PLACEHOLDER)) return;
      const buildId = resolveSwBuildId(process.env, Date.now());
      const updated = injectSwBuildId(source, buildId);
      fs.writeFileSync(distSwPath, updated, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [maydanSwVersionPlugin()],
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: process.env.DISABLE_HMR !== 'true',
  },
  preview: {
    port: 3000,
    host: '0.0.0.0',
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'firebase';
          }
          return undefined;
        },
      },
    },
  },
});
