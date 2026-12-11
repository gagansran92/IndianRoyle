import type { WeaponId } from './types';

class ProceduralGameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private masterVolume = 0.85;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted || this.masterVolume <= 0.01) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, sampleRate * 1.2, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
  }

  public setVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playGunshot(weaponId: WeaponId, volume = 0.28) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const scaledVol = Math.max(0.002, volume * this.masterVolume);
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();

    let duration = 0.14;
    let filterFreq = 1600;
    let startPitch = 150;

    switch (weaponId) {
      case 'ak47':
        duration = 0.16;
        filterFreq = 1400;
        startPitch = 135;
        break;
      case 'groza':
        duration = 0.15;
        filterFreq = 1500;
        startPitch = 142;
        break;
      case 'scar':
      case 'm4a1':
        duration = 0.12;
        filterFreq = 1900;
        startPitch = 165;
        break;
      case 'm249':
        duration = 0.14;
        filterFreq = 1650;
        startPitch = 148;
        break;
      case 'woodpecker':
        duration = 0.2;
        filterFreq = 1350;
        startPitch = 128;
        break;
      case 'mp40':
      case 'p90':
        duration = 0.08;
        filterFreq = 2500;
        startPitch = 210;
        break;
      case 'ump':
        duration = 0.1;
        filterFreq = 2150;
        startPitch = 185;
        break;
      case 'm1887':
      case 'm1014':
        duration = 0.28;
        filterFreq = 900;
        startPitch = 95;
        break;
      case 'awm':
      case 'kar98k':
        duration = 0.42;
        filterFreq = 1100;
        startPitch = 85;
        break;
      case 'deagle':
        duration = 0.18;
        filterFreq = 1750;
        startPitch = 155;
        break;
      case 'pan':
        duration = 0.1;
        filterFreq = 800;
        startPitch = 280;
        break;
    }

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(0.8, now);

    gain.gain.setValueAtTime(scaledVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);

    osc.type = weaponId === 'pan' ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(startPitch, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + duration * 0.7);
    oscGain.gain.setValueAtTime(scaledVol * 0.55, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.7);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration * 0.7);
  }

  public playHit(isHeadshot: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (isHeadshot) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1250, now);
      osc.frequency.exponentialRampToValueAtTime(1950, now + 0.08);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.05);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  }

  public playGlooDeploy() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.05, 0.28 * this.masterVolume);
    // Snappy crystal cryo-lock + deep sub thud for fast gloo rush
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.11);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    if (this.noiseBuffer) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(vol * 0.45, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      snap.connect(bp);
      bp.connect(sg);
      sg.connect(ctx.destination);
      snap.start(now);
      snap.stop(now + 0.065);
    }
  }

  public playEmoteVoice(emoteId: string, spokenLine: string, charId?: string) {
    if (this.muted || this.masterVolume <= 0.01) return;
    const isFemale = charId === 'kavya' || charId === 'meera' || charId === 'zoya' || charId === 'roshni';

    // 1. Real spoken voice via Web Speech API (with Indian English / Hindi voice preference)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(spokenLine);
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice =
          voices.find((v) => /hi-IN/i.test(v.lang)) ??
          voices.find((v) => /en-IN/i.test(v.lang)) ??
          voices.find((v) => /india/i.test(v.name)) ??
          voices[0];
        if (preferredVoice) utter.voice = preferredVoice;
        utter.lang = preferredVoice?.lang || 'hi-IN';
        utter.volume = Math.min(1, this.masterVolume);
        utter.pitch = isFemale ? 1.24 : 0.88;
        utter.rate = emoteId === 'laugh' ? 1.12 : emoteId === 'pushups' ? 1.06 : 1.02;
        window.speechSynthesis.speak(utter);
      } catch {
        // Fallback smoothly to procedural SFX below
      }
    }

    // 2. Signature procedural vocal/emote SFX so every emote sounds alive immediately
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.04, 0.24 * this.masterVolume);

    if (emoteId === 'laugh') {
      // Rhythmic Ha-Ha-Ha-Ha vocal formant bursts
      const baseHz = isFemale ? 275 : 152;
      const syllables = [0, 0.22, 0.43, 0.65, 0.88, 1.12];
      syllables.forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const formant = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const f0 = baseHz * (1 - idx * 0.035);
        osc.frequency.setValueAtTime(f0 * 1.12, now + offset);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.86, now + offset + 0.16);
        formant.type = 'bandpass';
        formant.frequency.setValueAtTime(isFemale ? 980 : 760, now + offset);
        formant.Q.setValueAtTime(3.2, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(vol * 0.9, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.17);
        osc.connect(formant);
        formant.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.18);
      });
      return;
    }

    if (emoteId === 'bhangra') {
      // Energetic Punjabi Dhol bass & treble beats
      const beats = [
        { t: 0, hz: 92, w: 0.18 },
        { t: 0.22, hz: 220, w: 0.1 },
        { t: 0.36, hz: 96, w: 0.18 },
        { t: 0.58, hz: 240, w: 0.1 },
        { t: 0.72, hz: 92, w: 0.2 },
      ];
      beats.forEach((b) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(b.hz, now + b.t);
        osc.frequency.exponentialRampToValueAtTime(48, now + b.t + b.w);
        gain.gain.setValueAtTime(vol, now + b.t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + b.t + b.w);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + b.t);
        osc.stop(now + b.t + b.w + 0.01);
      });
      return;
    }

    if (emoteId === 'salute') {
      // Crisp Para-SF bugle triad
      [392, 523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.11);
        gain.gain.setValueAtTime(vol * 0.75, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.25);
      });
      return;
    }

    if (emoteId === 'cobra') {
      // Cobra hissing noise + dramatic crimson bass drop
      if (this.noiseBuffer) {
        const n = ctx.createBufferSource();
        n.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3400, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(vol * 0.55, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        n.connect(hp);
        hp.connect(ng);
        ng.connect(ctx.destination);
        n.start(now);
        n.stop(now + 0.46);
      }
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.38);
      g.gain.setValueAtTime(vol * 0.7, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.41);
      return;
    }

    if (emoteId === 'namaste') {
      // Resonant Indian temple chime triad
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        g.gain.setValueAtTime(vol * 0.5, now + idx * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + idx * 0.05);
        osc.stop(now + 0.66);
      });
      return;
    }

    // Flex / Pushups power pulse
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.22);
    gain.gain.setValueAtTime(vol * 0.75, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playExplosion() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(540, now);
    filter.frequency.exponentialRampToValueAtTime(75, now + 0.65);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.75);
  }

  public playPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.setValueAtTime(760, now + 0.05);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playReload() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.setValueAtTime(480, now + 0.08);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playBooyah() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.18, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.36);
    });
  }

  public playLevelUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.14 * this.masterVolume, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.36);
    });
  }
}

export const gameAudio = new ProceduralGameAudio();
