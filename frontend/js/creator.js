// Card creator logic for Free & Paid (₹49) Card Flows
(function () {
  const cfg = window.VALENTINE_CONFIG || {};
  const messages = window.ROMANTIC_MESSAGES || [];
  const tracks = cfg.MUSIC_TRACKS || [];
  const api = window.ValentineAPI;

  const form = document.getElementById('cardCreatorForm');
  const setupNotice = document.getElementById('setupNotice');
  const partnerNameInput = document.getElementById('partnerNameInput');
  const partnerPhotoInput = document.getElementById('partnerPhotoInput');
  const uploadDropzone = document.getElementById('uploadDropzone');
  const photoPreviewBox = document.getElementById('photoPreviewBox');
  const photoPreviewImg = document.getElementById('photoPreviewImg');
  const changePhotoBtn = document.getElementById('changePhotoBtn');
  const removePhotoBtn = document.getElementById('removePhotoBtn');

  const filterBtns = Array.from(document.querySelectorAll('.chip-btn[data-lang]'));
  const searchInput = document.getElementById('messageSearchInput');
  const surpriseMeBtn = document.getElementById('surpriseMeBtn');
  const messageGrid = document.getElementById('messageGrid');
  const messageCountBadge = document.getElementById('messageCountBadge');
  const selectedMessagePreview = document.getElementById('selectedMessagePreview');
  const selectedMessageText = document.getElementById('selectedMessageText');

  const tierFreeBtn = document.getElementById('tierFreeBtn');
  const tierPaidBtn = document.getElementById('tierPaidBtn');
  const musicSelectorWrap = document.getElementById('musicSelectorWrap');
  const trackList = document.getElementById('trackList');
  const paidSupabaseHint = document.getElementById('paidSupabaseHint');

  const formError = document.getElementById('formError');
  const generateCardBtn = document.getElementById('generateCardBtn');

  const resultPanel = document.getElementById('resultPanel');
  const resultHeading = document.getElementById('resultHeading');
  const resultPartnerName = document.getElementById('resultPartnerName');
  const shareUrlInput = document.getElementById('shareUrlInput');
  const copyLinkBtn = document.getElementById('copyLinkBtn');
  const paidUnlockBox = document.getElementById('paidUnlockBox');
  const selectedTrackLabel = document.getElementById('selectedTrackLabel');
  const cardRefIdCode = document.getElementById('cardRefIdCode');
  const copyRefIdBtn = document.getElementById('copyRefIdBtn');
  const razorpayUnlockBtn = document.getElementById('razorpayUnlockBtn');
  const whatsappShareBtn = document.getElementById('whatsappShareBtn');
  const openCardBtn = document.getElementById('openCardBtn');
  const createAnotherBtn = document.getElementById('createAnotherBtn');

  let state = {
    selectedFile: null,
    previewObjectUrl: null,
    activeLang: 'all',
    searchQuery: '',
    selectedMessage: null,
    tier: 'free', // 'free' | 'paid'
    selectedTrackId: tracks.length ? tracks[0].id : null,
    previewingTrackId: null,
    isSubmitting: false,
  };

  let previewAudio = null;

  function stopTrackPreview() {
    if (previewAudio) {
      previewAudio.pause();
      previewAudio.currentTime = 0;
      previewAudio = null;
    }
    state.previewingTrackId = null;
  }

  function toggleTrackPreview(track) {
    if (state.previewingTrackId === track.id && previewAudio) {
      stopTrackPreview();
      renderTrackList();
      return;
    }

    stopTrackPreview();
    state.selectedTrackId = track.id;
    state.previewingTrackId = track.id;

    try {
      const audio = new Audio(`./assets/audio/${track.file}`);
      audio.addEventListener('ended', () => {
        if (state.previewingTrackId === track.id) {
          stopTrackPreview();
          renderTrackList();
        }
      });
      audio.addEventListener('error', () => {
        if (state.previewingTrackId === track.id) {
          stopTrackPreview();
          renderTrackList();
        }
      });
      previewAudio = audio;
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          stopTrackPreview();
          renderTrackList();
        });
      }
    } catch {
      stopTrackPreview();
    }
    renderTrackList();
  }

  if (api && !api.isSupabaseConfigured() && setupNotice) {
    setupNotice.classList.remove('hidden');
  }

  function showError(msg) {
    formError.textContent = msg;
    formError.classList.add('visible');
  }

  function clearError() {
    formError.textContent = '';
    formError.classList.remove('visible');
  }

  function updateSubmitButtonLabel() {
    if (state.isSubmitting) {
      generateCardBtn.textContent = 'Uploading & Creating Card...';
      return;
    }
    if (state.tier === 'paid') {
      generateCardBtn.textContent = `Generate Card & Unlock Music ${cfg.PAID_PRICE_LABEL || '₹49'} ❤️`;
    } else {
      generateCardBtn.textContent = 'Generate Free Card ❤️';
    }
  }

  function setTier(nextTier) {
    state.tier = nextTier === 'paid' ? 'paid' : 'free';
    const isPaid = state.tier === 'paid';

    tierFreeBtn.classList.toggle('active', !isPaid);
    tierFreeBtn.setAttribute('aria-pressed', String(!isPaid));
    tierPaidBtn.classList.toggle('active', isPaid);
    tierPaidBtn.setAttribute('aria-pressed', String(isPaid));

    musicSelectorWrap.classList.toggle('hidden', !isPaid);
    if (paidSupabaseHint && api) {
      paidSupabaseHint.classList.toggle('hidden', !isPaid || api.isSupabaseConfigured());
    }
    if (!isPaid) {
      stopTrackPreview();
    }
    if (isPaid && !state.selectedTrackId && tracks.length) {
      state.selectedTrackId = tracks[0].id;
    }

    clearError();
    renderTrackList();
    updateSubmitButtonLabel();
  }

  function renderTrackList() {
    trackList.innerHTML = '';
    const frag = document.createDocumentFragment();
    tracks.forEach((track) => {
      const card = document.createElement('div');
      const isSelected = state.selectedTrackId === track.id;
      const isPreviewing = state.previewingTrackId === track.id;
      card.className = `track-card${isSelected ? ' selected' : ''}`;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', String(isSelected));
      card.setAttribute('tabindex', '0');

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = `track-play-btn${isPreviewing ? ' playing' : ''}`;
      playBtn.setAttribute('aria-label', `${isPreviewing ? 'Pause' : 'Preview'} ${track.title}`);
      playBtn.textContent = isPreviewing ? '⏸' : '▶';
      playBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTrackPreview(track);
      });

      const info = document.createElement('div');
      info.className = 'track-info';

      const title = document.createElement('span');
      title.className = 'track-title';
      title.textContent = track.title;

      const sub = document.createElement('span');
      sub.className = 'track-sub';
      sub.textContent = isPreviewing ? 'Playing preview...' : track.subtitle;

      info.appendChild(title);
      info.appendChild(sub);

      const radio = document.createElement('span');
      radio.className = 'track-radio';
      radio.textContent = isSelected ? '✓' : '';

      card.appendChild(playBtn);
      card.appendChild(info);
      card.appendChild(radio);

      card.addEventListener('click', () => {
        state.selectedTrackId = track.id;
        renderTrackList();
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          state.selectedTrackId = track.id;
          renderTrackList();
        }
      });

      frag.appendChild(card);
    });
    trackList.appendChild(frag);
  }

  function getFilteredMessages() {
    const q = state.searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      const langMatch = state.activeLang === 'all' || m.lang === state.activeLang;
      if (!langMatch) return false;
      if (!q) return true;
      return (
        m.text.toLowerCase().includes(q) ||
        m.tag.toLowerCase().includes(q) ||
        m.langLabel.toLowerCase().includes(q)
      );
    });
  }

  function selectMessage(msgObj) {
    state.selectedMessage = msgObj;
    selectedMessageText.textContent = msgObj.text;
    selectedMessagePreview.classList.remove('hidden');
    clearError();
    renderMessageGrid();
  }

  function renderMessageGrid() {
    const filtered = getFilteredMessages();
    messageCountBadge.textContent = `${filtered.length} of ${messages.length}`;
    messageGrid.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('p');
      empty.style.margin = '12px 4px';
      empty.style.fontSize = '0.86rem';
      empty.style.color = '#7a4251';
      empty.textContent = 'No matching messages found. Try another keyword or language.';
      messageGrid.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((msg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'msg-card';
      if (state.selectedMessage && state.selectedMessage.id === msg.id) {
        btn.classList.add('selected');
      }
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', state.selectedMessage?.id === msg.id ? 'true' : 'false');

      const meta = document.createElement('div');
      meta.className = 'msg-card-meta';

      const langSpan = document.createElement('span');
      langSpan.textContent = msg.langLabel;

      const tagSpan = document.createElement('span');
      tagSpan.className = 'msg-card-tag';
      tagSpan.textContent = msg.tag;

      meta.appendChild(langSpan);
      meta.appendChild(tagSpan);

      const textP = document.createElement('p');
      textP.className = 'msg-card-text';
      textP.textContent = msg.text;

      btn.appendChild(meta);
      btn.appendChild(textP);
      btn.addEventListener('click', () => selectMessage(msg));
      frag.appendChild(btn);
    });

    messageGrid.appendChild(frag);
  }

  function setPhotoFile(file) {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      showError('Please upload a JPG, PNG, WebP, or GIF image.');
      partnerPhotoInput.value = '';
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showError('Image is too large. Please pick a photo under 15 MB.');
      partnerPhotoInput.value = '';
      return;
    }

    clearError();
    if (state.previewObjectUrl) {
      URL.revokeObjectURL(state.previewObjectUrl);
    }
    state.selectedFile = file;
    state.previewObjectUrl = URL.createObjectURL(file);
    photoPreviewImg.src = state.previewObjectUrl;
    uploadDropzone.classList.add('hidden');
    photoPreviewBox.classList.add('active');
  }

  function clearPhotoFile() {
    if (state.previewObjectUrl) {
      URL.revokeObjectURL(state.previewObjectUrl);
      state.previewObjectUrl = null;
    }
    state.selectedFile = null;
    partnerPhotoInput.value = '';
    photoPreviewImg.src = '';
    photoPreviewBox.classList.remove('active');
    uploadDropzone.classList.remove('hidden');
  }

  // Event bindings
  partnerPhotoInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) setPhotoFile(file);
  });

  uploadDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadDropzone.classList.add('drag-over');
  });

  uploadDropzone.addEventListener('dragleave', () => {
    uploadDropzone.classList.remove('drag-over');
  });

  uploadDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadDropzone.classList.remove('drag-over');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) setPhotoFile(file);
  });

  changePhotoBtn.addEventListener('click', () => {
    partnerPhotoInput.click();
  });

  removePhotoBtn.addEventListener('click', clearPhotoFile);

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeLang = btn.dataset.lang || 'all';
      renderMessageGrid();
    });
  });

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value || '';
    renderMessageGrid();
  });

  surpriseMeBtn.addEventListener('click', () => {
    const pool = getFilteredMessages();
    const list = pool.length ? pool : messages;
    if (!list.length) return;
    const randomMsg = list[Math.floor(Math.random() * list.length)];
    selectMessage(randomMsg);
    const activeEl = messageGrid.querySelector('.msg-card.selected');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  tierFreeBtn.addEventListener('click', () => setTier('free'));
  tierPaidBtn.addEventListener('click', () => setTier('paid'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.isSubmitting) return;
    clearError();

    const partnerName = partnerNameInput.value.trim();
    if (!partnerName) {
      showError("Please enter your partner's name.");
      partnerNameInput.focus();
      return;
    }
    if (!state.selectedFile) {
      showError('Please upload your partner image.');
      return;
    }
    if (!state.selectedMessage) {
      showError('Please select a romantic message.');
      return;
    }

    const isPaidTier = state.tier === 'paid';
    const chosenTrackId = isPaidTier ? state.selectedTrackId : null;
    if (isPaidTier && !chosenTrackId) {
      showError('Please pick a background music track.');
      return;
    }

    if (isPaidTier && !api.isSupabaseConfigured()) {
      showError('Supabase credentials in frontend/js/config.js are required for Paid Music Cards.');
      return;
    }

    state.isSubmitting = true;
    stopTrackPreview();
    generateCardBtn.disabled = true;
    updateSubmitButtonLabel();

    try {
      const { photoUrl, photoPath } = await api.uploadPartnerPhoto(state.selectedFile, {
        requireSupabase: isPaidTier,
      });

      const { card } = await api.createCard({
        partnerName,
        message: state.selectedMessage.text,
        messageId: state.selectedMessage.id,
        photoUrl,
        photoPath,
        selectedTrack: chosenTrackId,
      });

      const cardUrl = new URL(
        `./card/?id=${encodeURIComponent(card.id)}`,
        window.location.href
      ).href;

      resultPartnerName.textContent = card.partner_name;
      shareUrlInput.value = cardUrl;
      openCardBtn.href = cardUrl;

      const waText = `Hey ${card.partner_name}, I made a special Valentine's card for you ❤️ Open it here: ${cardUrl}`;
      whatsappShareBtn.href = `https://wa.me/?text=${encodeURIComponent(waText)}`;

      if (isPaidTier) {
        const trackObj = tracks.find((t) => t.id === chosenTrackId);
        resultHeading.textContent = 'Card Created — Unlock Music!';
        selectedTrackLabel.textContent = trackObj ? trackObj.title : chosenTrackId;
        cardRefIdCode.textContent = card.id;
        razorpayUnlockBtn.href = cfg.RAZORPAY_PAYMENT_LINK || '#';
        paidUnlockBox.classList.remove('hidden');
      } else {
        resultHeading.textContent = 'Your Valentine Card is Ready!';
        paidUnlockBox.classList.add('hidden');
      }

      form.classList.add('hidden');
      resultPanel.classList.add('visible');
      resultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      showError(err && err.message ? err.message : 'Something went wrong. Please try again.');
    } finally {
      state.isSubmitting = false;
      generateCardBtn.disabled = false;
      updateSubmitButtonLabel();
    }
  });

  async function copyText(text, btnEl, defaultLabel) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const tmp = document.createElement('textarea');
      tmp.value = text;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      document.body.removeChild(tmp);
    }
    btnEl.textContent = 'Copied!';
    setTimeout(() => {
      btnEl.textContent = defaultLabel;
    }, 2000);
  }

  copyLinkBtn.addEventListener('click', () => copyText(shareUrlInput.value, copyLinkBtn, 'Copy'));
  copyRefIdBtn.addEventListener('click', () => copyText(cardRefIdCode.textContent, copyRefIdBtn, 'Copy ID'));

  createAnotherBtn.addEventListener('click', () => {
    form.reset();
    clearPhotoFile();
    state.selectedMessage = null;
    state.activeLang = 'all';
    state.searchQuery = '';
    setTier('free');
    filterBtns.forEach((b) => b.classList.toggle('active', b.dataset.lang === 'all'));
    selectedMessagePreview.classList.add('hidden');
    clearError();
    renderMessageGrid();
    resultPanel.classList.remove('visible');
    form.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Initial render
  renderMessageGrid();
  renderTrackList();
  updateSubmitButtonLabel();
})();
