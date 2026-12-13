// Supabase client & storage/card helpers for Valentine's Day Digital Card Generator
(function () {
  const cfg = window.VALENTINE_CONFIG || {};
  const LOCAL_STORAGE_KEY = 'valentine_demo_cards_v1';

  function isSupabaseConfigured() {
    return (
      Boolean(cfg.SUPABASE_URL) &&
      Boolean(cfg.SUPABASE_ANON_KEY) &&
      !cfg.SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
      !cfg.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
    );
  }

  let _client = null;
  function getClient() {
    if (!isSupabaseConfigured()) return null;
    if (_client) return _client;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('Supabase JS library failed to load.');
    }
    _client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    return _client;
  }

  function generateLocalId() {
    const bytes = new Uint8Array(6);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function readLocalCards() {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function writeLocalCards(map) {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(map));
    } catch {
      throw new Error('Browser storage is full. Please try a smaller photo or configure Supabase.');
    }
  }

  // Compress large images on client so mobile uploads stay fast and under 5 MB
  async function compressImageIfNeeded(file) {
    const maxBytes = cfg.MAX_UPLOAD_BYTES || 5 * 1024 * 1024;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      throw new Error('Please upload a JPG, PNG, WebP, or GIF image.');
    }
    if (file.type === 'image/gif') {
      if (file.size > maxBytes) {
        throw new Error('GIF image must be smaller than 5 MB.');
      }
      return file;
    }

    if (file.size <= 900 * 1024) {
      return file;
    }

    const bitmapUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not read the selected image.'));
        el.src = bitmapUrl;
      });

      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.84)
      );
      if (!blob) return file;
      if (blob.size > maxBytes) {
        throw new Error('Compressed image still exceeds 5 MB. Please choose a smaller photo.');
      }
      return new File([blob], 'partner-photo.jpg', { type: 'image/jpeg' });
    } finally {
      URL.revokeObjectURL(bitmapUrl);
    }
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadPartnerPhoto(rawFile, options = {}) {
    const requireSupabase = Boolean(options.requireSupabase);
    const client = getClient();

    if (!client && requireSupabase) {
      throw new Error('Supabase credentials in frontend/js/config.js are required for Paid Music Cards (cross-device unlock).');
    }

    const file = await compressImageIfNeeded(rawFile);

    if (!client) {
      if (!cfg.ALLOW_LOCAL_DEMO) {
        throw new Error('Supabase is not configured. Add your keys in frontend/js/config.js.');
      }
      const dataUrl = await fileToDataUrl(file);
      return { photoUrl: dataUrl, photoPath: 'local-demo', isLocalDemo: true };
    }

    const extMap = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    const ext = extMap[file.type] || 'jpg';
    const bucket = cfg.STORAGE_BUCKET || 'card-photos';
    const filePath = `cards/${Date.now()}-${generateLocalId()}.${ext}`;

    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: '31536000',
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Photo upload failed: ${uploadError.message}`);
    }

    const { data: publicData } = client.storage.from(bucket).getPublicUrl(filePath);
    if (!publicData || !publicData.publicUrl) {
      throw new Error('Could not obtain public URL for uploaded photo.');
    }

    return {
      photoUrl: publicData.publicUrl,
      photoPath: filePath,
      isLocalDemo: false,
    };
  }

  async function createCard({ partnerName, message, messageId, photoUrl, photoPath, selectedTrack }) {
    const cleanName = (partnerName || '').trim();
    const cleanMessage = (message || '').trim();
    const trackId = selectedTrack ? String(selectedTrack).trim() : null;
    if (!cleanName) throw new Error("Please enter your partner's name.");
    if (!cleanMessage) throw new Error('Please select a romantic message.');
    if (!photoUrl) throw new Error('Please upload your partner image.');

    const client = getClient();
    if (!client) {
      // Paid cards strictly require Supabase—never fall back to localStorage
      if (trackId) {
        throw new Error('Supabase credentials in frontend/js/config.js are required for Paid Music Cards.');
      }
      if (!cfg.ALLOW_LOCAL_DEMO) {
        throw new Error('Supabase is not configured.');
      }
      const id = generateLocalId();
      const card = {
        id,
        partner_name: cleanName,
        message: cleanMessage,
        message_id: messageId || null,
        photo_url: photoUrl,
        photo_path: photoPath || 'local-demo',
        is_paid: false,
        selected_track: null,
        created_at: new Date().toISOString(),
      };
      const all = readLocalCards();
      all[id] = card;
      writeLocalCards(all);
      return { card, isLocalDemo: true };
    }

    const { data, error } = await client
      .from('cards')
      .insert([
        {
          partner_name: cleanName,
          message: cleanMessage,
          message_id: messageId || null,
          photo_url: photoUrl,
          photo_path: photoPath || null,
          is_paid: false,
          selected_track: trackId,
        },
      ])
      .select('id, partner_name, message, message_id, photo_url, is_paid, selected_track, created_at')
      .single();

    if (error) {
      throw new Error(`Could not save card: ${error.message}`);
    }

    return { card: data, isLocalDemo: false };
  }

  async function fetchCardById(cardId) {
    const cleanId = (cardId || '').trim();
    if (!cleanId) return null;

    const client = getClient();
    if (client) {
      const { data, error } = await client
        .from('cards')
        .select('id, partner_name, message, message_id, photo_url, is_paid, selected_track, created_at')
        .eq('id', cleanId)
        .maybeSingle();

      if (error) {
        throw new Error(`Could not load card: ${error.message}`);
      }
      if (data) return data;
    }

    if (cfg.ALLOW_LOCAL_DEMO) {
      const localMap = readLocalCards();
      if (localMap[cleanId]) return localMap[cleanId];
    }

    return null;
  }

  window.ValentineAPI = {
    isSupabaseConfigured,
    uploadPartnerPhoto,
    createCard,
    fetchCardById,
  };
})();
