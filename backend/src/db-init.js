// Apply schema.sql and (optionally) seed.sql against the configured DATABASE_URL.
// Usage:
//   npm run db:init           # schema only
//   npm run db:init -- --seed # schema + seed data
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { neon } from '@neondatabase/serverless';

const __dirname = dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env and paste your Neon connection string.');
}

const sql = neon(process.env.DATABASE_URL);

// Split SQL into individual statements, respecting single-quoted strings and
// `-- line comments`. This is good enough for our hand-written schema/seed
// files (no dollar-quoted blocks, no nested comments).
const splitSql = (text) => {
  const out = [];
  let buf = '';
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (!inString && c === '-' && text[i + 1] === '-') {
      // skip until end of line
      while (i < text.length && text[i] !== '\n') i++;
      continue;
    }
    if (c === "'") {
      inString = !inString;
      buf += c;
      continue;
    }
    if (c === ';' && !inString) {
      const stmt = buf.trim();
      if (stmt) out.push(stmt);
      buf = '';
      continue;
    }
    buf += c;
  }
  const tail = buf.trim();
  if (tail) out.push(tail);
  return out;
};

const runFile = async (relPath) => {
  const text = readFileSync(join(__dirname, relPath), 'utf8');
  const statements = splitSql(text);
  for (const stmt of statements) {
    await sql(stmt);
    console.log('✓', stmt.split('\n')[0].slice(0, 80));
  }
};

console.log(`Applying schema.sql…`);
await runFile('schema.sql');

if (process.argv.includes('--seed')) {
  console.log(`\nApplying seed.sql…`);
  await runFile('seed.sql');
}

console.log('\nDone.');
