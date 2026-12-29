export type ShutterSoundController = {
  stop: () => void;
};

/**
 * Synthesizes a short, subtle metallic rolling-shutter sound using Web Audio API.
 * Avoids shipping large audio files and never blocks the UI if autoplay is denied.
 */
export function playShutterOpenSound(
  durationSec = 1.65,
): ShutterSoundController {
  let ctx: AudioContext | null = null;
  let stopped = false;
  let closeTimer: number | null = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {
        // Ignore AudioContext close errors
      });
    }
    ctx = null;
  };

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      return { stop };
    }

    ctx = new AudioCtx();
    // If browser blocks autoplay without user gesture, stay silent and never block
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {
        stop();
      });
    }

    const now = ctx.currentTime;
    const totalLen = Math.max(0.6, durationSec);
    const sampleCount = Math.floor(ctx.sampleRate * totalLen);

    // Master output kept intentionally subtle for morning shop opening feel
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    masterGain.gain.setValueAtTime(0.16, now + totalLen * 0.65);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + totalLen);
    masterGain.connect(ctx.destination);

    // 1. Metallic rolling noise (filtered white/pink mix)
    const noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < sampleCount; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.85 * b0 + white * 0.15;
      b1 = 0.96 * b1 + white * 0.04;
      data[i] = (white * 0.35 + b0 * 0.45 + b1 * 0.2);
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;

    // Bandpass resonance simulating galvanized steel shutter slats
    const metalBand = ctx.createBiquadFilter();
    metalBand.type = 'bandpass';
    metalBand.frequency.setValueAtTime(620, now);
    metalBand.frequency.exponentialRampToValueAtTime(980, now + totalLen * 0.55);
    metalBand.frequency.exponentialRampToValueAtTime(540, now + totalLen);
    metalBand.Q.setValueAtTime(2.6, now);

    // Secondary high metallic shimmer
    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'highpass';
    shimmerFilter.frequency.setValueAtTime(1400, now);

    // Slat rattle AM modulation (accelerates slightly as shutter rolls up)
    const slatModGain = ctx.createGain();
    slatModGain.gain.setValueAtTime(0.62, now);

    const lfo = ctx.createOscillator();
    lfo.type = 'triangle';
    lfo.frequency.setValueAtTime(14, now);
    lfo.frequency.linearRampToValueAtTime(26, now + totalLen * 0.55);
    lfo.frequency.linearRampToValueAtTime(16, now + totalLen);

    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(0.36, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(slatModGain.gain);

    noiseSrc.connect(metalBand);
    metalBand.connect(slatModGain);
    slatModGain.connect(masterGain);

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.22, now);
    noiseSrc.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(masterGain);

    // 2. Low coil-drum rumble overhead
    const drumOsc = ctx.createOscillator();
    drumOsc.type = 'sawtooth';
    drumOsc.frequency.setValueAtTime(62, now);
    drumOsc.frequency.linearRampToValueAtTime(92, now + totalLen * 0.5);
    drumOsc.frequency.linearRampToValueAtTime(54, now + totalLen);

    const drumFilter = ctx.createBiquadFilter();
    drumFilter.type = 'lowpass';
    drumFilter.frequency.setValueAtTime(145, now);

    const drumGain = ctx.createGain();
    drumGain.gain.setValueAtTime(0.0001, now);
    drumGain.gain.linearRampToValueAtTime(0.26, now + 0.12);
    drumGain.gain.exponentialRampToValueAtTime(0.0001, now + totalLen * 0.92);

    drumOsc.connect(drumFilter);
    drumFilter.connect(drumGain);
    drumGain.connect(masterGain);

    // 3. Initial soft latch click at start of lift
    const latchOsc = ctx.createOscillator();
    latchOsc.type = 'triangle';
    latchOsc.frequency.setValueAtTime(240, now);
    latchOsc.frequency.exponentialRampToValueAtTime(95, now + 0.055);
    const latchGain = ctx.createGain();
    latchGain.gain.setValueAtTime(0.35, now);
    latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    latchOsc.connect(latchGain);
    latchGain.connect(masterGain);

    // 4. Subtle top-stop settle near end of roll
    const stopTime = now + Math.max(0.2, totalLen - 0.18);
    const stopOsc = ctx.createOscillator();
    stopOsc.type = 'sine';
    stopOsc.frequency.setValueAtTime(125, stopTime);
    stopOsc.frequency.exponentialRampToValueAtTime(58, stopTime + 0.11);
    const stopGain = ctx.createGain();
    stopGain.gain.setValueAtTime(0.0001, now);
    stopGain.gain.setValueAtTime(0.28, stopTime);
    stopGain.gain.exponentialRampToValueAtTime(0.0001, stopTime + 0.14);
    stopOsc.connect(stopGain);
    stopGain.connect(masterGain);

    noiseSrc.start(now);
    noiseSrc.stop(now + totalLen);
    lfo.start(now);
    lfo.stop(now + totalLen);
    drumOsc.start(now);
    drumOsc.stop(now + totalLen);
    latchOsc.start(now);
    latchOsc.stop(now + 0.08);
    stopOsc.start(stopTime);
    stopOsc.stop(stopTime + 0.15);

    closeTimer = window.setTimeout(stop, Math.ceil((totalLen + 0.15) * 1000));
  } catch {
    stop();
  }

  return { stop };
}
