import { defineConfig } from '@playwright/test';

export default defineConfig({
	use: { baseURL: 'http://127.0.0.1:4174' },
	webServer: {
		command: 'pnpm run build && pnpm exec vite preview --host 127.0.0.1 --port 4174',
		port: 4174,
		timeout: 120_000,
		env: { ORIGIN: 'http://127.0.0.1:4174', DEMO_MODE: 'true' }
	},
	testMatch: '**/*.e2e.{ts,js}'
});
