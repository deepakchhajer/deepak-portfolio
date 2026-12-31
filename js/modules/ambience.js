// Rain, wind and a crackling fire, made in the browser from noise: nothing to download, and it never repeats.
const LEVELS = { rain: 0.02, wind: 0.05, fire: 0.05 };

/** Returns { set([names]), pause(), resume() }, or null where the browser cannot make sound this way. */
export function createAmbience() {
  if (!window.AudioContext) return null;
  const audio = new AudioContext(), rate = audio.sampleRate, parts = {};

  const buffer = (seconds, fill) => {
    const sound = audio.createBuffer(1, Math.round(seconds * rate), rate);
    fill(sound.getChannelData(0));
    return sound;
  };
  const noise = buffer(5, data => { for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1; });
  const crackle = buffer(9, data => { // Short clicks of every strength, a few of them close together.
    for (let click = 0; click < 95; click++) {
      const start = Math.floor(Math.random() * (data.length - 2000)), loud = Math.random() ** 3, long = 60 + Math.random() * 500;
      for (let i = 0; i < long * 4; i++) data[start + i] += (Math.random() * 2 - 1) * loud * Math.exp(-i / long);
    }
  });
  const play = (sound, filters, level, into) => {
    const source = Object.assign(audio.createBufferSource(), { buffer: sound, loop: true }), gain = audio.createGain();
    gain.gain.value = level;
    const last = filters.reduce((from, [type, frequency, Q = 0.5]) => {
      const filter = Object.assign(audio.createBiquadFilter(), { type });
      filter.frequency.value = frequency;
      filter.Q.value = Q;
      from.connect(filter);
      return filter;
    }, source);
    last.connect(gain).connect(into);
    source.start(0, Math.random() * 4);
    return gain;
  };
  const make = {
    rain(out) {
      play(noise, [['highpass', 900], ['lowpass', 6500]], 0.7, out);
      play(noise, [['lowpass', 420]], 0.6, out);
    },
    wind(out) {
      const gust = play(noise, [['bandpass', 330, 0.8], ['lowpass', 900]], 0.7, out);
      for (const [speed, depth] of [[0.07, 0.35], [0.19, 0.2]]) { // It swells and dies down.
        const swell = audio.createOscillator(), amount = audio.createGain();
        swell.frequency.value = speed;
        amount.gain.value = depth;
        swell.connect(amount).connect(gust.gain);
        swell.start();
      }
    },
    fire(out) {
      play(crackle, [['highpass', 700], ['lowpass', 5200]], 0.8, out);
      play(noise, [['lowpass', 170]], 0.5, out);
    },
  };

  return {
    /** Fades in the named sounds and fades out the others. */
    set(names) {
      for (const name of names) {
        if (parts[name]) continue;
        parts[name] = audio.createGain();
        parts[name].gain.value = 0;
        parts[name].connect(audio.destination);
        make[name](parts[name]);
      }
      for (const [name, part] of Object.entries(parts)) part.gain.setTargetAtTime(names.includes(name) ? LEVELS[name] : 0, audio.currentTime, 0.7);
    },
    pause: () => audio.suspend(),
    resume: () => audio.resume(),
  };
}
