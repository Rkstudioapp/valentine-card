// App configuration for Valentine's Day Digital Card Generator
// Replace SUPABASE_URL, SUPABASE_ANON_KEY, and RAZORPAY_PAYMENT_LINK before deploying.

window.VALENTINE_CONFIG = {
  SUPABASE_URL: 'https://cbfwbdqmztwxgvakshyo.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_-bzAvwqcLMrSNo5mO5sSMw_kwZtI9Nf',
  STORAGE_BUCKET: 'card-photos',
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024, // 5 MB
  WATERMARK_TEXT: 'Made with ❤️ Valentine Card Maker',

  // Razorpay Payment Link (opens in a new tab when user clicks "Unlock Music ₹49")
  RAZORPAY_PAYMENT_LINK: 'https://rzp.io/l/AAPKA_RAZORPAY_LINK_YAHAN_PASTE_KARO',
  PAID_PRICE_LABEL: '₹49',

  // 3 romantic royalty-free background music tracks placed in frontend/assets/audio/
  MUSIC_TRACKS: [
    {
      id: 'track-1-warm-piano',
      title: 'Warm Piano',
      subtitle: 'Soft romantic piano melody',
      file: 'track-1-warm-piano.mp3',
    },
    {
      id: 'track-2-acoustic-love',
      title: 'Acoustic Love',
      subtitle: 'Gentle acoustic guitar serenade',
      file: 'track-2-acoustic-love.mp3',
    },
    {
      id: 'track-3-dreamy-strings',
      title: 'Dreamy Strings',
      subtitle: 'Warm cinematic love strings',
      file: 'track-3-dreamy-strings.mp3',
    },
  ],

  // Free-tier local demo fallback when Supabase keys are not yet configured.
  // Paid cards strictly require Supabase and never fall back to localStorage.
  ALLOW_LOCAL_DEMO: true,
};