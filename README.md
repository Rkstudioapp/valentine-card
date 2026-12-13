# Valentine's Day Digital Card Generator

A mobile-first, static web app for creating and sharing personalized Valentine's Day digital cards with optional ₹49 background music unlock.

## Folder Structure

- `frontend/` — Static HTML/CSS/JS site deployable directly to GitHub Pages
  - `index.html` — Card creator (partner name, partner photo upload, 108 Hindi/English/Hinglish messages, optional 3-track music & ₹49 unlock flow)
  - `card/index.html` — Shareable card viewer (`card/?id=<id>`) with static Open Graph tags, Tap-to-Open audio gate for paid cards, and watermark for free cards
  - `assets/audio/` — Place your 3 MP3 tracks here (`track-1-warm-piano.mp3`, `track-2-acoustic-love.mp3`, `track-3-dreamy-strings.mp3`)
- `supabase/` — Database schema, storage bucket policies, and manual payment verification notes

## Setup Checklist

1. **Supabase**:
   - Create a free project on [Supabase](https://supabase.com).
   - Run `supabase/schema.sql` in the Supabase SQL Editor.
   - Copy your Project URL and `anon` public key into `frontend/js/config.js`.
2. **Razorpay Payment Link**:
   - Create a ₹49 Payment Link in Razorpay.
   - Paste it into `RAZORPAY_PAYMENT_LINK` in `frontend/js/config.js`.
3. **Music Files**:
   - Place `track-1-warm-piano.mp3`, `track-2-acoustic-love.mp3`, and `track-3-dreamy-strings.mp3` in `frontend/assets/audio/`.
4. **GitHub Pages & WhatsApp Preview**:
   - Deploy `frontend/` to GitHub Pages.
   - Update `og:image` and `twitter:image` in `frontend/card/index.html` to your live URL (`https://<user>.github.io/<repo>/assets/images/og-default.png`).
