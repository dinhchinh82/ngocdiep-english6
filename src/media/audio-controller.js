/**
 * Persistent audio group controller & Web Speech API helper.
 * Keeps a single <audio> instance alive across questions sharing the same audioRef,
 * prevents overlapping audio, handles errors gracefully, and tracks persisted `two-starts` play counts.
 */

export function createAudioController({ onMediaStateChange, onError, onPlayCountBlocked } = {}) {
  let audioEl = null;
  let currentRef = null;
  let currentPolicy = 'unlimited';
  let currentMediaState = { positionSeconds: 0, starts: 0 };
  let hasActivePlaythrough = false;
  let preferredRate = 1;
  let lastSavedPos = 0;

  function ensureElement() {
    if (audioEl) return audioEl;
    if (typeof document === 'undefined') return null;
    audioEl = document.createElement('audio');
    audioEl.controls = true;
    audioEl.preload = 'metadata';
    audioEl.className = 'audio-el';

    audioEl.addEventListener('play', () => {
      // One "start" = starting a fresh playthrough from beginning (not pause/resume)
      if (!hasActivePlaythrough) {
        if (currentPolicy === 'two-starts' && (currentMediaState.starts || 0) >= 2) {
          audioEl.pause();
          audioEl.currentTime = 0;
          if (onPlayCountBlocked) onPlayCountBlocked(currentRef, currentMediaState.starts);
          return;
        }
        hasActivePlaythrough = true;
        if (currentPolicy === 'two-starts') {
          currentMediaState = {
            ...currentMediaState,
            starts: (currentMediaState.starts || 0) + 1,
          };
          if (onMediaStateChange && currentRef) {
            onMediaStateChange(currentRef, { ...currentMediaState });
          }
        }
      }
    });

    audioEl.addEventListener('ended', () => {
      hasActivePlaythrough = false;
      currentMediaState = { ...currentMediaState, positionSeconds: 0 };
      lastSavedPos = 0;
      if (onMediaStateChange && currentRef) {
        onMediaStateChange(currentRef, { ...currentMediaState });
      }
    });

    audioEl.addEventListener('timeupdate', () => {
      const pos = audioEl.currentTime || 0;
      if (Math.abs(pos - lastSavedPos) >= 2) {
        lastSavedPos = pos;
        currentMediaState = { ...currentMediaState, positionSeconds: pos };
        if (onMediaStateChange && currentRef) {
          onMediaStateChange(currentRef, { ...currentMediaState });
        }
      }
    });

    audioEl.addEventListener('error', () => {
      if (onError && currentRef) {
        onError(currentRef, 'Không tải được tệp âm thanh. Kiểm tra kết nối mạng hoặc thử lại.');
      }
    });

    return audioEl;
  }

  function mount(hostEl, { audioRef, src, policy = 'unlimited', mediaState = null, rate = 1 }) {
    const el = ensureElement();
    if (!el || !hostEl) return null;
    preferredRate = rate;
    currentPolicy = policy;

    const switching = currentRef !== audioRef;
    if (switching) {
      // Save old group's position before switching
      if (currentRef) {
        const oldPos = el.currentTime || 0;
        if (onMediaStateChange && oldPos > 0) {
          onMediaStateChange(currentRef, { ...currentMediaState, positionSeconds: oldPos });
        }
        el.pause();
      }
      currentRef = audioRef;
      currentMediaState = mediaState ? { ...mediaState } : { positionSeconds: 0, starts: 0 };
      hasActivePlaythrough = (currentMediaState.positionSeconds || 0) > 0.25 && !el.ended;
      lastSavedPos = currentMediaState.positionSeconds || 0;

      el.src = src;
      el.playbackRate = preferredRate;
      if (currentMediaState.positionSeconds > 0) {
        el.addEventListener(
          'loadedmetadata',
          () => {
            try {
              el.currentTime = Math.min(currentMediaState.positionSeconds, el.duration || currentMediaState.positionSeconds);
            } catch { /* ignore */ }
          },
          { once: true }
        );
      }
    } else if (mediaState) {
      currentMediaState = { ...currentMediaState, starts: Math.max(currentMediaState.starts || 0, mediaState.starts || 0) };
      el.playbackRate = preferredRate;
    }

    if (el.parentNode !== hostEl) {
      hostEl.innerHTML = '';
      hostEl.appendChild(el);
    }
    return el;
  }

  function setRate(rate) {
    preferredRate = rate;
    if (audioEl) audioEl.playbackRate = rate;
  }

  function retry() {
    if (!audioEl || !currentRef) return;
    audioEl.load();
  }

  function stop() {
    if (audioEl) {
      if (currentRef && onMediaStateChange && audioEl.currentTime > 0) {
        onMediaStateChange(currentRef, { ...currentMediaState, positionSeconds: audioEl.currentTime });
      }
      audioEl.pause();
    }
    if (typeof window !== 'undefined') {
      window.speechSynthesis?.cancel();
    }
  }

  function resetGroup() {
    stop();
    currentRef = null;
    hasActivePlaythrough = false;
    lastSavedPos = 0;
  }

  function getState() {
    return {
      currentRef,
      starts: currentMediaState.starts || 0,
      policy: currentPolicy,
      positionSeconds: audioEl?.currentTime || currentMediaState.positionSeconds || 0,
      paused: audioEl ? audioEl.paused : true,
      element: audioEl,
    };
  }

  return { mount, setRate, retry, stop, resetGroup, getState };
}

/**
 * Checks whether browser supports Web Speech Synthesis.
 */
export function isSpeechSupported() {
  return typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
}

/**
 * Speaks a word/phrase using browser TTS with graceful fallback.
 * Returns { ok: boolean, message?: string }.
 */
export function speakText(text, { lang = 'en-GB', rate = 0.95 } = {}) {
  if (!isSpeechSupported()) {
    return { ok: false, message: 'Trình duyệt này không hỗ trợ giọng đọc tự động (TTS).' };
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text || ''));
    utter.lang = lang;
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const match = voices.find((v) => v.lang === lang) || voices.find((v) => v.lang?.startsWith('en'));
    if (match) utter.voice = match;
    window.speechSynthesis.speak(utter);
    return { ok: true };
  } catch {
    return { ok: false, message: 'Không thể phát giọng đọc lúc này.' };
  }
}
