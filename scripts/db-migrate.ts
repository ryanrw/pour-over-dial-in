// Apply db/schema.sql to the database in DATABASE_URL (pull it with `vercel env pull .env.local`).
import { neon } from '@neondatabase/serverless'
import { readFileSync } from 'node:fs'

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL
if (!url) {
  console.error('DATABASE_URL is not set. Run `vercel env pull .env.local` first.')
  process.exit(1)
}

const sql = neon(url)
const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')
const statements = schema
  .replace(/--.*$/gm, '')
  .split(';')
  .map((s) => s.trim())
  .filter(Boolean)

for (const statement of statements) {
  await sql.query(statement)
  console.log('ok:', statement.split('\n')[0])
}
