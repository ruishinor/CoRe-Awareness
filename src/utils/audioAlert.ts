// Web Audio API tactical sound generator
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Play a high-contrast emergency distress beacon (pulsing high-low tone)
 */
let sosInterval: number | null = null;

export function startSosAlarm(): void {
  try {
    const ctx = getAudioContext();
    if (sosInterval) return;

    let high = true;
    const playTone = () => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(high ? 880 : 587.33, ctx.currentTime); // A5 and D5 siren
      
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.35);
      high = !high;
    };

    playTone();
    sosInterval = window.setInterval(playTone, 400);
  } catch (e) {
    console.warn('Audio not allowed or supported', e);
  }
}

export function stopSosAlarm(): void {
  if (sosInterval) {
    clearInterval(sosInterval);
    sosInterval = null;
  }
}

/**
 * Radio squelch / message transmission chirp
 */
export function playRadioChirp(isEmergency = false): void {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isEmergency ? 'square' : 'sine';
    const now = ctx.currentTime;
    
    if (isEmergency) {
      osc.frequency.setValueAtTime(900, now);
      osc.frequency.exponentialRampToValueAtTime(1400, now + 0.15);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else {
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.setValueAtTime(1600, now + 0.05);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
  } catch (e) {
    console.warn('Audio error', e);
  }
}
