# Supabase Setup & Operations Notes

## 1. Initial Setup (Free Tier)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and paste/run the contents of `schema.sql`.
3. Go to **Project Settings -> API** and copy:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **anon / public key**
4. Paste both into `frontend/js/config.js` (`SUPABASE_URL` and `SUPABASE_ANON_KEY`).

## 2. Security & RLS Summary

- `public.cards` allows anonymous `SELECT` (anyone with the unique card link can view it) and anonymous `INSERT` **only** when `is_paid = false`.
- `UPDATE` and `DELETE` are blocked for anonymous users, preventing clients from marking their own cards as paid.
- `card-photos` storage bucket allows public image reads and uploads up to 5 MB (`image/jpeg`, `image/png`, `image/webp`, `image/gif`).

## 3. Manual Payment Verification (First 50–100 Orders — Paid Tier ₹49)

1. A user selects one of the 3 music tracks (`track-1-warm-piano`, `track-2-acoustic-love`, or `track-3-dreamy-strings`) and generates a card (`is_paid = false`, `selected_track = <track_id>`).
2. The app displays their **Card Reference ID** (`id`) and the **Unlock Music ₹49** button (which opens your Razorpay Payment Link in a new tab).
3. After the user completes the ₹49 payment, open **Supabase Dashboard -> Table Editor -> `cards`**:
   - Find the row by `id` (Card Reference ID)
   - Change `is_paid` from `false` to `true` and save.
4. Refreshing the same `card/?id=<id>` link will show the **Tap to Open ❤️** gate, start the selected music track upon user tap, and hide the watermark.
