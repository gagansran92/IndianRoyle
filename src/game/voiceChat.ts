import type { VoiceChannel, VoiceSpeakerInfo } from './types';

export interface VoiceChatState {
  micEnabled: boolean;
  speakerMuted: boolean;
  channel: VoiceChannel;
  localSpeaking: boolean;
  activeSpeakers: VoiceSpeakerInfo[];
  error: string | null;
}

type VoiceListener = (state: VoiceChatState) => void;
type SendPacketFn = (payload: {
  type: 'voice_audio';
  channel: VoiceChannel;
  senderUid: string;
  senderName: string;
  sampleRate: number;
  pcmBase64: string;
}) => void;

const TARGET_SAMPLE_RATE = 8000;

function downsampleToInt16Base64(input: Float32Array, inputRate: number): { base64: string; rms: number } {
  const ratio = Math.max(1, inputRate / TARGET_SAMPLE_RATE);
  const outLength = Math.floor(input.length / ratio);
  const int16 = new Int16Array(outLength);

  let sumSq = 0;
  for (let i = 0; i < outLength; i++) {
    const srcIdx = Math.min(input.length - 1, Math.floor(i * ratio));
    const sample = Math.max(-1, Math.min(1, input[srcIdx]));
    sumSq += sample * sample;
    int16[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }

  const rms = Math.sqrt(sumSq / Math.max(1, outLength));
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return { base64: btoa(binary), rms };
}

function decodeBase64Int16(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const out = new Float32Array(new ArrayBuffer(int16.length * 4));
  for (let i = 0; i < int16.length; i++) {
    out[i] = int16[i] / 0x8000;
  }
  return out;
}

export class VoiceChatManager {
  private micEnabled = false;
  private speakerMuted = false;
  private channel: VoiceChannel = 'squad';
  private localSpeaking = false;
  private error: string | null = null;

  private uid = '';
  private playerName = 'Veer_IN';
  private sendPacket: SendPacketFn | null = null;

  private audioCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private silentGain: GainNode | null = null;

  private playCursors = new Map<string, number>();
  private speakerExpiry = new Map<string, VoiceSpeakerInfo & { expiresAt: number }>();
  private listeners = new Set<VoiceListener>();
  private cleanupTimer = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      this.cleanupTimer = window.setInterval(() => {
        const now = Date.now();
        let changed = false;
        for (const [k, v] of this.speakerExpiry.entries()) {
          if (v.expiresAt <= now) {
            this.speakerExpiry.delete(k);
            changed = true;
          }
        }
        if (changed) this.emit();
      }, 300);
    }
  }

  public setIdentity(uid: string, playerName: string) {
    this.uid = uid;
    this.playerName = playerName;
  }

  public setSender(fn: SendPacketFn | null) {
    this.sendPacket = fn;
  }

  public subscribe(listener: VoiceListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): VoiceChatState {
    return {
      micEnabled: this.micEnabled,
      speakerMuted: this.speakerMuted,
      channel: this.channel,
      localSpeaking: this.localSpeaking,
      activeSpeakers: Array.from(this.speakerExpiry.values()).map(({ id, uid, name, channel }) => ({
        id,
        uid,
        name,
        channel,
      })),
      error: this.error,
    };
  }

  private emit() {
    const snap = this.getState();
    for (const l of this.listeners) {
      l(snap);
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.audioCtx) {
      this.audioCtx = new Ctor();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public async setMicEnabled(enabled: boolean) {
    if (enabled === this.micEnabled) return;
    if (!enabled) {
      this.stopMicCapture();
      this.micEnabled = false;
      this.localSpeaking = false;
      this.error = null;
      this.emit();
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.error = 'Mic browser mein supported nahi hai';
      this.micEnabled = false;
      this.emit();
      return;
    }

    try {
      const ctx = this.ensureAudioContext();
      if (!ctx) {
        this.error = 'AudioContext unavailable';
        this.emit();
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      this.micStream = stream;
      this.sourceNode = ctx.createMediaStreamSource(stream);
      this.processorNode = ctx.createScriptProcessor(2048, 1, 1);
      this.silentGain = ctx.createGain();
      this.silentGain.gain.value = 0;

      this.processorNode.onaudioprocess = (ev) => {
        if (!this.micEnabled || !this.sendPacket) return;
        const input = ev.inputBuffer.getChannelData(0);
        const { base64, rms } = downsampleToInt16Base64(input, ctx.sampleRate);
        const speakingNow = rms > 0.012;
        if (speakingNow !== this.localSpeaking) {
          this.localSpeaking = speakingNow;
          this.emit();
        }
        if (speakingNow) {
          this.sendPacket({
            type: 'voice_audio',
            channel: this.channel,
            senderUid: this.uid,
            senderName: this.playerName,
            sampleRate: TARGET_SAMPLE_RATE,
            pcmBase64: base64,
          });
        }
      };

      this.sourceNode.connect(this.processorNode);
      this.processorNode.connect(this.silentGain);
      this.silentGain.connect(ctx.destination);

      this.micEnabled = true;
      this.error = null;
      this.emit();
    } catch {
      this.stopMicCapture();
      this.micEnabled = false;
      this.localSpeaking = false;
      this.error = 'Mic permission allow karein';
      this.emit();
    }
  }

  public toggleMic() {
    void this.setMicEnabled(!this.micEnabled);
  }

  public toggleSpeakerMuted() {
    this.speakerMuted = !this.speakerMuted;
    this.emit();
  }

  public setChannel(channel: VoiceChannel) {
    this.channel = channel;
    this.emit();
  }

  public toggleChannel() {
    this.setChannel(this.channel === 'squad' ? 'all' : 'squad');
  }

  public receiveRemoteAudio(msg: {
    playerId?: string;
    senderUid?: string;
    senderName?: string;
    channel?: string;
    sampleRate?: number;
    pcmBase64?: string;
  }) {
    if (!msg.pcmBase64) return;
    const id = String(msg.playerId || msg.senderUid || 'peer');
    const uid = String(msg.senderUid || '');
    const name = String(msg.senderName || 'Teammate');
    const ch: VoiceChannel = msg.channel === 'all' ? 'all' : 'squad';

    this.speakerExpiry.set(id, {
      id,
      uid,
      name,
      channel: ch,
      expiresAt: Date.now() + 650,
    });
    this.emit();

    if (this.speakerMuted) return;
    if (this.channel === 'squad' && ch !== 'squad') return;

    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    try {
      const floatSamples = decodeBase64Int16(msg.pcmBase64);
      if (floatSamples.length === 0) return;
      const sampleRate = Math.max(4000, Math.min(48000, Number(msg.sampleRate) || TARGET_SAMPLE_RATE));
      const buffer = ctx.createBuffer(1, floatSamples.length, sampleRate);
      buffer.copyToChannel(floatSamples, 0);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);

      const now = ctx.currentTime;
      const prevCursor = this.playCursors.get(id) ?? now;
      const startAt = Math.max(now + 0.02, prevCursor);
      src.start(startAt);
      this.playCursors.set(id, startAt + buffer.duration);
    } catch {
      // Ignore malformed audio frame
    }
  }

  private stopMicCapture() {
    try {
      this.processorNode?.disconnect();
      this.sourceNode?.disconnect();
      this.silentGain?.disconnect();
    } catch {
      // Ignore node disconnect errors
    }
    this.processorNode = null;
    this.sourceNode = null;
    this.silentGain = null;
    if (this.micStream) {
      for (const t of this.micStream.getTracks()) {
        t.stop();
      }
      this.micStream = null;
    }
  }

  public dispose() {
    clearInterval(this.cleanupTimer);
    this.stopMicCapture();
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
    this.listeners.clear();
  }
}
