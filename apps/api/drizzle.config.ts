import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';
import { validateEnvironment } from './src/config/env.schema';

const env = validateEnvironment(process.env);
const hostname = new URL(env.DATABASE_URL).hostname;
const isLoopback =
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: env.DATABASE_URL,
    ssl: isLoopback ? false : 'require',
  },
});
