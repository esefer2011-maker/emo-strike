import type { WeaponId } from './types';

class TacticalAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer && this.ctx) {
      const length = this.ctx.sampleRate * 1.5;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public playWeaponFire(weaponId: WeaponId, distanceAtten = 1) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const pitchVar = 0.94 + Math.random() * 0.12;
    const gainScale = Math.max(0.08, Math.min(1, distanceAtten));

    if (weaponId === 'knife') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(500, now + 0.12);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22 * gainScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.15);
      return;
    }

    if (
      weaponId === 'hegrenade' ||
      weaponId === 'flashbang' ||
      weaponId === 'smokegrenade' ||
      weaponId === 'molotov'
    ) {
      this.playTick(
        weaponId === 'flashbang'
          ? 860
          : weaponId === 'smokegrenade'
            ? 620
            : weaponId === 'molotov'
              ? 520
              : 720,
        0.06,
        0.15,
      );
      return;
    }

    // Gunfire noise burst + low punch body
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = weaponId === 'm4a1' ? 'bandpass' : 'lowpass';

    const osc = ctx.createOscillator();
    osc.type = weaponId === 'awp' ? 'sawtooth' : 'triangle';

    const noiseGain = ctx.createGain();
    const oscGain = ctx.createGain();

    if (weaponId === 'awp') {
      filter.frequency.setValueAtTime(2800 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.42);
      noiseGain.gain.setValueAtTime(0.62 * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      osc.frequency.setValueAtTime(190 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.25);
      oscGain.gain.setValueAtTime(0.55 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      // Bolt cycle click after shot
      setTimeout(() => this.playReloadClick(0.5), 450);
    } else if (weaponId === 'm3') {
      // Heavy booming 12-gauge shotgun blast + pump rack
      filter.frequency.setValueAtTime(3200 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 0.34);
      noiseGain.gain.setValueAtTime(0.66 * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc.frequency.setValueAtTime(160 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
      oscGain.gain.setValueAtTime(0.58 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      setTimeout(() => this.playReloadClick(0.32), 260);
    } else if (weaponId === 'ak47') {
      filter.frequency.setValueAtTime(3400 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.15);
      noiseGain.gain.setValueAtTime(0.42 * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      osc.frequency.setValueAtTime(175 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
      oscGain.gain.setValueAtTime(0.38 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else if (weaponId === 'famas') {
      filter.frequency.setValueAtTime(3800 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.12);
      noiseGain.gain.setValueAtTime(0.34 * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.frequency.setValueAtTime(210 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.075);
      oscGain.gain.setValueAtTime(0.3 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    } else if (weaponId === 'm249') {
      // Heavy belt-fed 5.56 LMG thump
      filter.frequency.setValueAtTime(3600 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(290, now + 0.14);
      noiseGain.gain.setValueAtTime(0.44 * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.frequency.setValueAtTime(165 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.085);
      oscGain.gain.setValueAtTime(0.4 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else if (weaponId === 'aug') {
      filter.frequency.setValueAtTime(3900 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(460, now + 0.11);
      noiseGain.gain.setValueAtTime(0.32 * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.125);

      osc.frequency.setValueAtTime(220 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.07);
      oscGain.gain.setValueAtTime(0.28 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else if (weaponId === 'mp5') {
      // Crisp tight 9mm SMG pop
      filter.frequency.setValueAtTime(2900 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.09);
      noiseGain.gain.setValueAtTime(0.28 * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.frequency.setValueAtTime(250 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.055);
      oscGain.gain.setValueAtTime(0.24 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    } else if (weaponId === 'm4a1' || weaponId === 'usp') {
      // Suppressed tactical carbine / USP snap
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((weaponId === 'usp' ? 1650 : 1850) * pitchVar, now);
      filter.Q.value = 1.25;
      noiseGain.gain.setValueAtTime((weaponId === 'usp' ? 0.18 : 0.24) * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.frequency.setValueAtTime(230 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.06);
      oscGain.gain.setValueAtTime(0.2 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else {
      // Desert Eagle heavy bark
      filter.frequency.setValueAtTime(4200 * pitchVar, now);
      filter.frequency.exponentialRampToValueAtTime(360, now + 0.2);
      noiseGain.gain.setValueAtTime(0.48 * gainScale, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.frequency.setValueAtTime(240 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.13);
      oscGain.gain.setValueAtTime(0.42 * gainScale, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    }

    noise.connect(filter).connect(noiseGain).connect(ctx.destination);
    osc.connect(oscGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.52);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playReloadClick(vol = 0.22) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playHitConfirm(headshot: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (headshot) {
      // Classic metallic helmet dink
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1950, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.06);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    }
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playPlayerHurt() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playFootstep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420 + Math.random() * 140, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.085);
  }

  public playExplosion() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(70, now + 0.85);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.75, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.95);
  }

  public playSniperTelegraph() {
    this.playTick(1320, 0.08, 0.11);
  }

  public playRoundChime(win: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = win ? [440, 554.37, 659.25] : [349.23, 293.66, 220];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTick(freq, 0.18, 0.16), idx * 110);
    });
  }

  public playBombBeep(urgent = false) {
    this.playTick(urgent ? 2250 : 1850, 0.075, urgent ? 0.22 : 0.14);
  }

  public playDefuseComplete() {
    this.playTick(880, 0.1, 0.2);
    setTimeout(() => this.playTick(1320, 0.16, 0.22), 110);
  }

  public playFlashbangPop() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1800, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.35);

    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(3250, now);
    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(0.09, now);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    ring.connect(rGain).connect(ctx.destination);
    ring.start(now);
    ring.stop(now + 1.3);
  }

  public playRadioBeep() {
    this.playTick(1480, 0.045, 0.14);
    setTimeout(() => this.playTick(1120, 0.055, 0.12), 65);
  }

  public playKillstreakSting(streak: number) {
    const base = 523.25 + Math.min(4, streak) * 85;
    this.playTick(base, 0.11, 0.16);
    setTimeout(() => this.playTick(base * 1.25, 0.14, 0.18), 80);
  }

  public playSmokeHiss() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(950, now + 0.9);
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.0);
  }

  public playWeaponPickup() {
    this.playTick(540, 0.06, 0.16);
    setTimeout(() => this.playTick(810, 0.08, 0.18), 55);
  }

  public playKnifeHeavySlash() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.22);
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.25);
  }

  public playBombPlanting() {
    this.playTick(1400, 0.04, 0.12);
    setTimeout(() => this.playTick(1650, 0.04, 0.12), 90);
  }

  public playBombDroppedAlert() {
    this.playTick(660, 0.08, 0.14);
    setTimeout(() => this.playTick(520, 0.1, 0.14), 90);
  }

  public playMolotovBurst() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    // Crisp high-frequency glass shatter + whooshing ignition roar
    const glass = ctx.createBufferSource();
    glass.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2600, now);
    const gGain = ctx.createGain();
    gGain.gain.setValueAtTime(0.32, now);
    gGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    glass.connect(hp).connect(gGain).connect(ctx.destination);
    glass.start(now);
    glass.stop(now + 0.18);

    const flame = ctx.createBufferSource();
    flame.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(650, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.75);
    bp.Q.value = 0.7;
    const fGain = ctx.createGain();
    fGain.gain.setValueAtTime(0.45, now);
    fGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    flame.connect(bp).connect(fGain).connect(ctx.destination);
    flame.start(now);
    flame.stop(now + 0.82);
  }

  public playBarrelExplosion() {
    this.playExplosion();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.48, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playEnemyGrenadeAlert() {
    this.playTick(980, 0.05, 0.13);
    setTimeout(() => this.playTick(1160, 0.06, 0.13), 75);
  }

  private playTick(freq: number, duration: number, vol: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }
}

export const audioEngine = new TacticalAudioEngine();
