// 音效层。
//
// 用 Web Audio API 生成音效，不需要外部文件。
// 行军时有脚步声，渡河时有水声，结局时有配乐。
//
// 这让作品更有沉浸感：走完 99 天不只是看文字，还有声音反馈。

let audioContext = null;
let masterGain = null;

export function initAudio() {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.3;
  masterGain.connect(audioContext.destination);
}

// 行军脚步声：低频脉冲，模拟脚步。
export function playMarch() {
  if (!audioContext) return;

  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(80, now);
  osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);

  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 0.1);
}

// 渡河水声：白噪声，模拟水流。
export function playWater() {
  if (!audioContext) return;

  const now = audioContext.currentTime;
  const bufferSize = audioContext.sampleRate * 0.5;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = audioContext.createBufferSource();
  source.buffer = buffer;

  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 800;

  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  source.start(now);
}

// 结局配乐：简单的和弦，模拟胜利或悲壮。
export function playEnding(grade) {
  if (!audioContext) return;

  const now = audioContext.currentTime;

  // 根据结局给不同的和弦
  const chords = {
    triumph: [261.63, 329.63, 392.00],  // C 大调
    survival: [293.66, 349.23, 440.00],  // D 小调
    pyrrhic: [220.00, 261.63, 329.63],   // A 小调
    collapse: [196.00, 233.08, 293.66],  // G 小调
  };

  const frequencies = chords[grade] || chords.survival;

  frequencies.forEach((freq, i) => {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.1 + i * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 2.0);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + 2.0);
  });
}

// 行军脚步声变化：不同地形不同声音。
export function playMarchTerrain(terrain) {
  if (!audioContext) return;

  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  // 不同地形的频率
  const frequencies = {
    mountain: 60,   // 山地：低频
    valley: 80,     // 河谷：中频
    plain: 100,     // 平原：高频
  };

  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequencies[terrain] || 80, now);
  osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);

  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 0.1);
}

// 渡河水声变化：不同河流不同声音。
export function playWaterRiver(river) {
  if (!audioContext) return;

  const now = audioContext.currentTime;
  const bufferSize = audioContext.sampleRate * 0.5;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = audioContext.createBufferSource();
  source.buffer = buffer;

  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';

  // 不同河流的滤波频率
  const frequencies = {
    chishui: 800,   // 赤水：中频
    wujiang: 600,   // 乌江：低频
  };

  filter.frequency.value = frequencies[river] || 800;

  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  source.start(now);
}

// 战斗枪声：不同战斗不同声音。
export function playBattle(intensity) {
  if (!audioContext) return;

  const now = audioContext.currentTime;

  // 根据战斗强度给不同的音效
  const count = intensity === 'high' ? 5 : intensity === 'medium' ? 3 : 1;

  for (let i = 0; i < count; i++) {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200 + Math.random() * 100, now + i * 0.1);
    osc.frequency.exponentialRampToValueAtTime(50, now + i * 0.1 + 0.05);

    gain.gain.setValueAtTime(0.2, now + i * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.05);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now + i * 0.1);
    osc.stop(now + i * 0.1 + 0.05);
  }
}

// 选择音效：短促的确认音。
export function playChoice() {
  if (!audioContext) return;

  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);

  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

  osc.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  osc.stop(now + 0.1);
}
