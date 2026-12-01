/**
 * Procedural Web Audio API Sound Synthesizer
 * Zero external audio dependencies - 100% generated in real-time.
 * Features:
 * - Soothing Studio Ghibli inspired acoustic ambiance (piano/harp arpeggio synth)
 * - Dynamic Quadcopter 4-propeller motor audio (pitch & filter tracked with throttle)
 * - Mission chimes, ring-pass bell, camera shutter, and warning beeps
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private motorGain: GainNode | null = null;
  
  // Drone motor nodes
  private motorOsc1: OscillatorNode | null = null;
  private motorOsc2: OscillatorNode | null = null;
  private motorNoise: AudioBufferSourceNode | null = null;
  private motorFilter: BiquadFilterNode | null = null;
  private isMotorRunning = false;

  // Music loop state
  private isMusicPlaying = false;
  private musicIntervalId: number | null = null;
  private soundVolume = 0.7;
  private musicVolume = 0.5;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.soundVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.motorGain = this.ctx.createGain();
      this.motorGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.motorGain.connect(this.sfxGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setVolumes(sound: number, music: number) {
    this.soundVolume = sound;
    this.musicVolume = music;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(music, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(sound, this.ctx.currentTime, 0.05);
    }
  }

  /**
   * Start procedural drone motor sound
   */
  public startMotor() {
    this.initContext();
    if (!this.ctx || !this.motorGain || this.isMotorRunning) return;

    try {
      const t = this.ctx.currentTime;
      // Dual oscillator for quadcopter multi-blade rotor whine
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(110, t); // Base idle RPM

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(220, t); // 2nd harmonic

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, t);
      filter.Q.setValueAtTime(2.5, t);

      // Pinkish noise for wind / propeller air rush
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        output[i] = (b0 + b1 + b2) * 0.12;
      }
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.08, t);
      noiseSource.connect(noiseGain);
      noiseGain.connect(filter);

      const oscGain = this.ctx.createGain();
      oscGain.gain.setValueAtTime(0.06, t);

      osc1.connect(oscGain);
      osc2.connect(oscGain);
      oscGain.connect(filter);

      filter.connect(this.motorGain);

      osc1.start();
      osc2.start();
      noiseSource.start();

      this.motorOsc1 = osc1;
      this.motorOsc2 = osc2;
      this.motorNoise = noiseSource;
      this.motorFilter = filter;
      this.isMotorRunning = true;

      // Fade in smoothly
      this.motorGain.gain.cancelScheduledValues(t);
      this.motorGain.gain.setTargetAtTime(0.4, t, 0.3);
    } catch {
      // Audio context might be restricted before interaction
    }
  }

  /**
   * Update motor pitch & intensity based on throttle & speed
   */
  public updateMotor(throttle: number, speed: number, isFlying: boolean) {
    if (!this.ctx || !this.isMotorRunning || !this.motorOsc1 || !this.motorOsc2 || !this.motorFilter || !this.motorGain) return;

    const t = this.ctx.currentTime;
    if (!isFlying) {
      this.motorGain.gain.setTargetAtTime(0, t, 0.2);
      return;
    }

    // Base RPM + throttle boost + velocity rush
    const normThrottle = Math.max(0, Math.min(1, throttle));
    const targetFreq = 110 + normThrottle * 160 + Math.min(speed * 3, 80);
    this.motorOsc1.frequency.setTargetAtTime(targetFreq, t, 0.08);
    this.motorOsc2.frequency.setTargetAtTime(targetFreq * 2.02, t, 0.08);

    const filterFreq = 400 + normThrottle * 700 + Math.min(speed * 15, 600);
    this.motorFilter.frequency.setTargetAtTime(filterFreq, t, 0.08);

    const targetGain = 0.25 + normThrottle * 0.25;
    this.motorGain.gain.setTargetAtTime(targetGain, t, 0.08);
  }

  public stopMotor() {
    if (!this.ctx || !this.motorGain) return;
    const t = this.ctx.currentTime;
    this.motorGain.gain.setTargetAtTime(0, t, 0.15);
    setTimeout(() => {
      try {
        this.motorOsc1?.stop();
        this.motorOsc2?.stop();
        this.motorNoise?.stop();
        this.motorOsc1?.disconnect();
        this.motorOsc2?.disconnect();
        this.motorNoise?.disconnect();
      } catch {
        // Ignored
      }
      this.isMotorRunning = false;
    }, 200);
  }

  /**
   * Play Ghibli-inspired warm peaceful ambient background music
   * Pentatonic arpeggios simulating a gentle music box / harp / piano in a blooming meadow
   */
  public startPeacefulMusic() {
    this.initContext();
    if (!this.ctx || !this.musicGain || this.isMusicPlaying) return;

    this.isMusicPlaying = true;
    // Ghibli style warm pentatonic scale (C major / A minor / Fmaj7 warmth)
    // Notes: C4, D4, E4, G4, A4, B4, C5, D5, E5, G5
    const notes = [
      261.63, 293.66, 329.63, 392.00, 440.00, 493.88,
      523.25, 587.33, 659.25, 783.99, 880.00
    ];

    // Gentle progressive arpeggiation chords
    const chordProgressions = [
      [0, 2, 4, 6], // Cmaj (C, E, G, C)
      [1, 3, 5, 7], // Dm7 (D, G, B, D)
      [3, 5, 7, 9], // G7 warmth (G, B, D, G)
      [5, 7, 8, 10],// Am9 (A, C, E, A)
      [3, 2, 4, 6], // Em / C inversion
      [0, 4, 6, 8]  // Fmaj7 soaring
    ];

    let chordIdx = 0;
    let step = 0;

    const playNote = (freq: number, duration: number, vel: number) => {
      if (!this.ctx || !this.musicGain || !this.isMusicPlaying) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      // Warm acoustic tone with gentle resonance
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t);
      filter.Q.setValueAtTime(1.0, t);

      // Soft envelope (music box / acoustic harp bell)
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(vel * 0.12, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(t);
      osc.stop(t + duration);
    };

    const tickMusic = () => {
      if (!this.isMusicPlaying) return;
      const currentChord = chordProgressions[chordIdx];
      const noteIdx = currentChord[step % currentChord.length];
      const freq = notes[noteIdx % notes.length];

      // Occasional gentle high sparkle note
      playNote(freq, 1.8, step === 0 ? 0.9 : 0.6);
      if (step === 2 && Math.random() > 0.4) {
        const harmonyFreq = notes[(noteIdx + 2) % notes.length];
        playNote(harmonyFreq * 1.5, 1.2, 0.35);
      }

      step++;
      if (step >= 4) {
        step = 0;
        chordIdx = (chordIdx + 1) % chordProgressions.length;
      }
    };

    // 480ms per tick = gentle 62 BPM tranquil waltz pacing
    this.musicIntervalId = window.setInterval(tickMusic, 480);
  }

  public stopPeacefulMusic() {
    this.isMusicPlaying = false;
    if (this.musicIntervalId) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
  }

  /**
   * Sound effect: Ring passed chime (bright magical crystalline bell)
   */
  public playRingPass() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 arpeggio
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.08);

      gain.gain.setValueAtTime(0, t + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.18, t + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.08 + 1.2);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 1.2);
    });
  }

  /**
   * Sound effect: Mission success fanfare
   */
  public playMissionComplete() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    // Cheerful Ghibli celebratory chords (F -> G -> C)
    const melody = [
      { f: 523.25, time: 0.0, dur: 0.18 }, // C5
      { f: 659.25, time: 0.16, dur: 0.18 }, // E5
      { f: 783.99, time: 0.32, dur: 0.22 }, // G5
      { f: 1046.50, time: 0.50, dur: 0.60 }, // C6
      { f: 1318.51, time: 0.70, dur: 0.90 }  // E6
    ];

    melody.forEach(item => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(item.f, t + item.time);

      gain.gain.setValueAtTime(0, t + item.time);
      gain.gain.linearRampToValueAtTime(0.22, t + item.time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + item.time + item.dur);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t + item.time);
      osc.stop(t + item.time + item.dur);
    });
  }

  /**
   * Sound effect: Camera shutter click
   */
  public playCameraShutter() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    // Mechanical click 1
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(1400, t);
    g1.gain.setValueAtTime(0.25, t);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc1.connect(g1);
    g1.connect(this.sfxGain);
    osc1.start(t);
    osc1.stop(t + 0.05);

    // Mechanical click 2
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(800, t + 0.09);
    g2.gain.setValueAtTime(0.2, t + 0.09);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc2.connect(g2);
    g2.connect(this.sfxGain);
    osc2.start(t + 0.09);
    osc2.stop(t + 0.15);
  }

  /**
   * Sound effect: Button tap / UI feedback
   */
  public playClick() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(650, t);
    osc.frequency.exponentialRampToValueAtTime(350, t + 0.05);

    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  /**
   * Sound effect: Soft landing thud
   */
  public playLanding() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.2);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  /**
   * Sound effect: Return to home / RTH activated chime
   */
  public playRTH() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    [440, 659.25, 880].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.1);
      gain.gain.setValueAtTime(0, t + i * 0.1);
      gain.gain.linearRampToValueAtTime(0.2, t + i * 0.1 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t + i * 0.1);
      osc.stop(t + i * 0.1 + 0.4);
    });
  }

  /**
   * Sound effect: Warning beep for low battery / 5-min flight time limit
   */
  public playWarning() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, t);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  /**
   * Sound effect: Arcade star blaster / drone shoot sound
   */
  public playShoot() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.13);

    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  /**
   * Sound effect: Fun juicy pop & sparkle when hitting a food target
   */
  public playTargetHit() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    // Pop thump
    const popOsc = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(280, t);
    popOsc.frequency.exponentialRampToValueAtTime(680, t + 0.09);
    popGain.gain.setValueAtTime(0.28, t);
    popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    popOsc.connect(popGain);
    popGain.connect(this.sfxGain);
    popOsc.start(t);
    popOsc.stop(t + 0.12);

    // Sparkle chime
    [659.25, 880, 1174.66].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + 0.04 + idx * 0.05);
      gain.gain.setValueAtTime(0, t + 0.04 + idx * 0.05);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.04 + idx * 0.05 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04 + idx * 0.05 + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t + 0.04 + idx * 0.05);
      osc.stop(t + 0.04 + idx * 0.05 + 0.32);
    });
  }

  /**
   * Sound effect: Grand celebratory fireworks bursts & sparkle pops for Boss Gift Box finale
   */
  public playFireworks() {
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const burstOffsets = [0, 0.25, 0.55, 0.9];

    burstOffsets.forEach((offset, bIdx) => {
      const t = now + offset;
      // Deep firework boom
      const boomOsc = this.ctx!.createOscillator();
      const boomGain = this.ctx!.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(160 - bIdx * 12, t);
      boomOsc.frequency.exponentialRampToValueAtTime(38, t + 0.35);
      boomGain.gain.setValueAtTime(0.32, t);
      boomGain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      boomOsc.connect(boomGain);
      boomGain.connect(this.sfxGain!);
      boomOsc.start(t);
      boomOsc.stop(t + 0.4);

      // Crackle sparkle chimes
      const sparkles = [783.99, 987.77, 1174.66, 1567.98];
      sparkles.forEach((f, sIdx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'triangle';
        const st = t + 0.06 + sIdx * 0.045;
        osc.frequency.setValueAtTime(f + Math.random() * 60, st);
        g.gain.setValueAtTime(0, st);
        g.gain.linearRampToValueAtTime(0.14, st + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0005, st + 0.28);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(st);
        osc.stop(st + 0.3);
      });
    });
  }
}

export const soundEngine = new SoundEngine();
