// Card viewer logic for Free & Paid (₹49) Flows
// - Free / unpaid (!is_paid): NO <audio> element, watermark visible, immediate card reveal
// - Paid (is_paid === true): watermark hidden; if selected_track exists, shows sealed Tap-to-Open gate
//   and creates/plays <audio> synchronously inside user tap handler (iOS Safari & Android Chrome safe).
(function () {
  const api = window.ValentineAPI;
  const cfg = window.VALENTINE_CONFIG || {};
  const tracks = cfg.MUSIC_TRACKS || [];

  const loadingState = document.getElementById('loadingState');
  const errorState = document.getElementById('errorState');
  const errorStateText = document.getElementById('errorStateText');
  const tapGate = document.getElementById('tapGate');
  const tapGateTitle = document.getElementById('tapGateTitle');
  const tapOpenBtn = document.getElementById('tapOpenBtn');

  const cardView = document.getElementById('cardView');
  const musicBar = document.getElementById('musicBar');
  const eqBars = document.getElementById('eqBars');
  const musicTrackLabel = document.getElementById('musicTrackLabel');
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  const cardPhoto = document.getElementById('cardPhoto');
  const cardDear = document.getElementById('cardDear');
  const cardMessage = document.getElementById('cardMessage');
  const cardWatermark = document.getElementById('cardWatermark');
  const watermarkText = document.getElementById('watermarkText');
  const viewerFooterCta = document.getElementById('viewerFooterCta');
  const celebrationLayer = document.getElementById('celebrationLayer');
  const audioMount = document.getElementById('audioMount');

  let activeAudio = null;

  function showError(message) {
    loadingState.classList.add('hidden');
    tapGate.classList.add('hidden');
    cardView.classList.add('hidden');
    errorStateText.textContent = message;
    errorState.classList.remove('hidden');
  }

  function spawnCelebrationPetals() {
    if (!celebrationLayer) return;
    celebrationLayer.innerHTML = '';
    const count = 24;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      const isHeart = i % 3 === 0;
      el.className = `petal ${isHeart ? 'petal--heart' : 'petal--rose'}`;
      if (isHeart) el.textContent = i % 6 === 0 ? '♥' : '♡';

      const left = Math.round((i / count) * 96 + Math.random() * 4);
      const dur = (5.2 + Math.random() * 3.4).toFixed(2);
      const delay = (Math.random() * 1.4).toFixed(2);
      const sway = Math.round((Math.random() - 0.5) * 110);
      const spin = Math.round(180 + Math.random() * 320);

      el.style.left = `${left}%`;
      el.style.setProperty('--fall-dur', `${dur}s`);
      el.style.setProperty('--fall-delay', `${delay}s`);
      el.style.setProperty('--sway', `${sway}px`);
      el.style.setProperty('--spin', `${spin}deg`);
      if (isHeart) {
        el.style.setProperty('--w', `${12 + Math.round(Math.random() * 8)}px`);
      } else {
        el.style.setProperty('--w', `${10 + Math.round(Math.random() * 6)}px`);
        el.style.setProperty('--h', `${14 + Math.round(Math.random() * 7)}px`);
      }
      frag.appendChild(el);
    }
    celebrationLayer.appendChild(frag);
  }

  function revealCard(withCelebration) {
    loadingState.classList.add('hidden');
    tapGate.classList.add('hidden');
    cardView.classList.remove('hidden');
    viewerFooterCta.classList.remove('hidden');
    if (withCelebration) {
      spawnCelebrationPetals();
    }
  }

  function updateMusicButton(isPlaying) {
    musicToggleBtn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
    musicToggleBtn.setAttribute('aria-pressed', String(isPlaying));
    if (eqBars) {
      eqBars.classList.toggle('paused', !isPlaying);
    }
  }

  function setupPaidAudioGate(card, track) {
    tapGateTitle.textContent = `For ${card.partner_name}`;
    loadingState.classList.add('hidden');
    tapGate.classList.remove('hidden');

    tapOpenBtn.addEventListener('click', function onTapOpen() {
      // Create & play audio synchronously inside the user tap gesture
      // so iOS Safari and Android Chrome permit playback without NotAllowedError.
      if (!activeAudio) {
        const audio = document.createElement('audio');
        audio.src = `../assets/audio/${track.file}`;
        audio.loop = true;
        audio.preload = 'auto';
        audio.setAttribute('playsinline', '');
        audio.setAttribute('webkit-playsinline', '');
        audioMount.appendChild(audio);
        activeAudio = audio;

        audio.addEventListener('play', () => updateMusicButton(true));
        audio.addEventListener('pause', () => updateMusicButton(false));
        audio.addEventListener('error', () => {
          musicTrackLabel.textContent = `${track.title} (audio unavailable)`;
          updateMusicButton(false);
        });
      }

      musicTrackLabel.textContent = track.title;
      musicBar.classList.remove('hidden');

      try {
        const playResult = activeAudio.play();
        if (playResult && typeof playResult.then === 'function') {
          playResult
            .then(() => updateMusicButton(true))
            .catch(() => updateMusicButton(false));
        } else {
          updateMusicButton(true);
        }
      } catch {
        updateMusicButton(false);
      }

      revealCard(true);
    }, { once: true });

    musicToggleBtn.addEventListener('click', () => {
      if (!activeAudio) return;
      if (activeAudio.paused) {
        const p = activeAudio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => updateMusicButton(false));
        }
      } else {
        activeAudio.pause();
      }
    });
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    const cardId = params.get('id');

    if (!cardId) {
      showError('No card ID was provided in this link.');
      return;
    }

    try {
      const card = await api.fetchCardById(cardId);
      if (!card) {
        showError('We could not find a Valentine card with this link.');
        return;
      }

      document.title = `Dear ${card.partner_name} ❤️ Happy Valentine's Day`;
      cardPhoto.src = card.photo_url;
      cardPhoto.alt = `Photo for ${card.partner_name}`;
      cardDear.textContent = `Dear ${card.partner_name},`;
      cardMessage.textContent = card.message;

      if (watermarkText && cfg.WATERMARK_TEXT) {
        watermarkText.textContent = cfg.WATERMARK_TEXT;
      }

      // Free / unpaid card: keep watermark visible, NEVER create <audio>, reveal immediately
      if (!card.is_paid) {
        cardWatermark.classList.remove('hidden');
        musicBar.classList.add('hidden');
        revealCard(false);
        return;
      }

      // Paid card: hide watermark
      cardWatermark.classList.add('hidden');

      const track = tracks.find((t) => t.id === card.selected_track);
      if (track) {
        setupPaidAudioGate(card, track);
      } else {
        musicBar.classList.add('hidden');
        revealCard(true);
      }
    } catch (err) {
      showError(err && err.message ? err.message : 'Failed to load this Valentine card.');
    }
  }

  init();
})();
