// Card viewer logic for Free & Paid (₹49) Flows
// - Free / unpaid (!is_paid): NO <audio> element, watermark visible, immediate card reveal
// - Paid (is_paid === true): watermark hidden; if selected_track exists, shows Tap-to-Open gate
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
  const musicTrackLabel = document.getElementById('musicTrackLabel');
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  const cardPhoto = document.getElementById('cardPhoto');
  const cardDear = document.getElementById('cardDear');
  const cardMessage = document.getElementById('cardMessage');
  const cardWatermark = document.getElementById('cardWatermark');
  const watermarkText = document.getElementById('watermarkText');
  const viewerFooterCta = document.getElementById('viewerFooterCta');
  const audioMount = document.getElementById('audioMount');

  let activeAudio = null;

  function showError(message) {
    loadingState.classList.add('hidden');
    tapGate.classList.add('hidden');
    cardView.classList.add('hidden');
    errorStateText.textContent = message;
    errorState.classList.remove('hidden');
  }

  function revealCard() {
    loadingState.classList.add('hidden');
    tapGate.classList.add('hidden');
    cardView.classList.remove('hidden');
    viewerFooterCta.classList.remove('hidden');
  }

  function updateMusicButton(isPlaying) {
    musicToggleBtn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
    musicToggleBtn.setAttribute('aria-pressed', String(isPlaying));
  }

  function setupPaidAudioGate(card, track) {
    tapGateTitle.textContent = `Dear ${card.partner_name}, a Valentine's surprise awaits ❤️`;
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
          musicTrackLabel.textContent = `🎵 ${track.title} (audio unavailable)`;
          updateMusicButton(false);
        });
      }

      musicTrackLabel.textContent = `🎵 ${track.title}`;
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

      revealCard();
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
        revealCard();
        return;
      }

      // Paid card: hide watermark
      cardWatermark.classList.add('hidden');

      const track = tracks.find((t) => t.id === card.selected_track);
      if (track) {
        setupPaidAudioGate(card, track);
      } else {
        musicBar.classList.add('hidden');
        revealCard();
      }
    } catch (err) {
      showError(err && err.message ? err.message : 'Failed to load this Valentine card.');
    }
  }

  init();
})();
