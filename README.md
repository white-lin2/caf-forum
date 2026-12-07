# CAF — 校園匿名論壇

A responsive single-page campus discussion UI built with React + Vite + Supabase.

## Local development
`npm install` then `npm run dev`.

## Supabase setup
1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Vercel Project Settings → Environment Variables, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (the publishable/anon key only; never use a service-role key in the browser).
4. Redeploy the project.

Posts are submitted with status `pending`. An administrator must review and set status to `approved` in Supabase before they appear publicly. Never expose private student information. The browser client must only use the public anon/publishable key with RLS enabled.
