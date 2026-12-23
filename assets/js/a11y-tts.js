const FONT_SCALES = ["sm", "md", "lg", "xl"];
const SKINS = ["editorial", "universitario", "acervo"];
const VOICE_STYLES = ["robusta", "equilibrada", "pausada"];

const THEME_COLORS = {
  editorial: { light: "#DCE9F0", dark: "#0A141D" },
  universitario: { light: "#F0E2E7", dark: "#180C11" },
  acervo: { light: "#DCECE5", dark: "#091712" }
};

function isNaturalVoice(v) {
  const s = `${v?.name || ""} ${v?.voiceURI || ""}`.toLowerCase();
  return /natural|neural|online|wavenet|enhanced|premium|google|studio|cloud/.test(s);
}

function rankPtVoice(v) {
  if (!v) return -999;
  const lang = String(v.lang || "").toLowerCase();
  const name = String(v.name || "").toLowerCase();
  const uri = String(v.voiceURI || "").toLowerCase();
  const all = `${name} ${uri}`;
  let score = 0;

  if (lang === "pt-br" || lang === "pt_br") score += 70;
  else if (lang.startsWith("pt")) score += 18;
  else return -500;

  if (/natural|neural|wavenet|studio/.test(all)) score += 95;
  else if (/online|enhanced|premium/.test(all)) score += 75;
  else if (/google/.test(all)) score += 58;

  if (
    /\b(antonio|antônio|thiago|fabio|fábio|humberto|donato|julio|júlio|nicolau|valerio|valério|daniel|felipe|rafael|ricardo)\b/.test(all) ||
    /pt-br-x-ptd|pt-br-x-pte|male|masculin/.test(all)
  ) {
    score += 40;
  }
  if (/microsoft\s+antonio/.test(all)) score += 45;
  if (/felipe.*(enhanced|premium|natural)/.test(all)) score += 35;
  if (/microsoft\s+daniel/.test(all)) score += 22;
  if (/\b(maria|heloisa|heloísa)\b/.test(all) && !/natural|neural/.test(all)) score -= 22;
  if (/espeak|compact|eloquence|novelty|albert|whisper|wobble|zarvox/.test(all)) score -= 80;

  return score;
}

function splitSpeechChunks(text) {
  const raw = String(text || "").replace(/\r\n/g, "\n").trim();
  if (!raw) return [];
  const paragraphs = raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  for (let pi = 0; pi < paragraphs.length; pi += 1) {
    const p = paragraphs[pi];
    const parts = p.match(/[^.!?;:]+[.!?;:]*\s*/g) || [p];
    for (let si = 0; si < parts.length; si += 1) {
      const seg = parts[si].trim();
      if (!seg) continue;
      let pause = 190;
      if (/[.!?]$/.test(seg)) pause = 300;
      else if (/[:;]$/.test(seg)) pause = 230;
      chunks.push({ text: seg, pause });
    }
    if (pi < paragraphs.length - 1 && chunks.length > 0) {
      chunks[chunks.length - 1].pause = 420;
    }
  }
  return chunks;
}

function getVoiceParams(voice, style) {
  const nat = isNaturalVoice(voice);
  if (style === "pausada") {
    return { rate: nat ? 0.84 : 0.82, pitch: nat ? 0.95 : 0.86, pauseMult: 1.35 };
  }
  if (style === "robusta") {
    return { rate: nat ? 0.91 : 0.89, pitch: nat ? 0.95 : 0.84, pauseMult: 1.05 };
  }
  return { rate: nat ? 0.96 : 0.94, pitch: nat ? 0.98 : 0.92, pauseMult: 0.85 };
}

export class A11yAudioManager {
  constructor(initialPrefs) {
    this._prefs = { ...initialPrefs };
    this._audioCtx = null;
    this._voicePool = [];
    this._ttsGen = 0;
    this._ttsTimer = null;
    this._initVoices();
    this.aplicarPreferencias();
  }

  _initVoices() {
    if (!this.suportaTTS()) return;
    try {
      this._voicePool = window.speechSynthesis.getVoices() || [];
      if (typeof window.speechSynthesis.addEventListener === "function") {
        window.speechSynthesis.addEventListener("voiceschanged", () => {
          try {
            const raw = window.speechSynthesis.getVoices();
            if (raw && raw.length > 0) this._voicePool = raw;
          } catch {
            // Silencioso
          }
        });
      }
    } catch {
      this._voicePool = [];
    }
  }

  suportaTTS() {
    return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";
  }

  listarVozesPt() {
    if (!this.suportaTTS()) return [];
    try {
      const raw = window.speechSynthesis.getVoices();
      if (raw && raw.length > 0) this._voicePool = raw;
      return (this._voicePool || [])
        .filter((v) => String(v.lang || "").toLowerCase().startsWith("pt"))
        .sort((a, b) => rankPtVoice(b) - rankPtVoice(a));
    } catch {
      return [];
    }
  }

  obterVozAtiva() {
    const lista = this.listarVozesPt();
    if (lista.length === 0) return null;
    const saved = String(this._prefs.voiceURI || "").trim();
    if (saved) {
      const match = lista.find((v) => v.voiceURI === saved || v.name === saved);
      if (match) return match;
    }
    return lista[0];
  }

  isLowSensoryEfetivo() {
    if (typeof this._prefs.lowSensory === "boolean") {
      return this._prefs.lowSensory;
    }
    return Boolean(
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  temAcessibilidadeAtiva() {
    const scale = this._prefs.fontScale || "md";
    return Boolean(
      this._prefs.contrast === "high" ||
      this._prefs.easyRead === true ||
      this.isLowSensoryEfetivo() ||
      this._prefs.autoTts === true ||
      scale !== "md"
    );
  }

  aplicarPreferencias() {
    const root = document.documentElement;
    const skin = SKINS.includes(this._prefs.skin) ? this._prefs.skin : "editorial";
    root.setAttribute("data-skin", skin);

    if (this._prefs.theme === "light" || this._prefs.theme === "dark") {
      root.setAttribute("data-theme", this._prefs.theme);
    } else {
      root.removeAttribute("data-theme");
    }

    const scale = FONT_SCALES.includes(this._prefs.fontScale) ? this._prefs.fontScale : "md";
    root.setAttribute("data-font-scale", scale);

    const highContrast = this._prefs.contrast === "high";
    root.setAttribute("data-contrast", highContrast ? "high" : "normal");
    root.setAttribute("data-easy-read", this._prefs.easyRead ? "true" : "false");
    root.setAttribute("data-low-sensory", this.isLowSensoryEfetivo() ? "true" : "false");
    root.setAttribute("data-auto-tts", this._prefs.autoTts ? "true" : "false");

    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const efetivo = this._prefs.theme === "auto" ? (prefersDark ? "dark" : "light") : this._prefs.theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", highContrast ? "#000000" : THEME_COLORS[skin][efetivo === "dark" ? "dark" : "light"]);
    }
  }

  atualizarPrefs(nextPrefs) {
    this._prefs = { ...this._prefs, ...nextPrefs };
    this.aplicarPreferencias();
    if (this._prefs.ttsMuted) {
      this.pararLeitura();
    }
  }

  alterarFonte(delta) {
    const idx = FONT_SCALES.indexOf(this._prefs.fontScale || "md");
    const nextIdx = Math.max(0, Math.min(FONT_SCALES.length - 1, idx + delta));
    return FONT_SCALES[nextIdx];
  }

  alternarTema() {
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const atualEfetivo = this._prefs.theme === "auto" ? (prefersDark ? "dark" : "light") : this._prefs.theme;
    return atualEfetivo === "dark" ? "light" : "dark";
  }

  falar(texto, { ignorarMudo = false, onStart, onEnd, onError } = {}) {
    if ((!ignorarMudo && this._prefs.ttsMuted) || !this.suportaTTS() || !texto) {
      if (typeof onError === "function") onError();
      return false;
    }

    const chunks = splitSpeechChunks(texto);
    if (chunks.length === 0) return false;

    try {
      this.pararLeitura();
      const gen = this._ttsGen;
      const voice = this.obterVozAtiva();
      const style = VOICE_STYLES.includes(this._prefs.voiceStyle) ? this._prefs.voiceStyle : "equilibrada";
      const params = getVoiceParams(voice, style);

      let idx = 0;
      let started = false;

      const speakNext = () => {
        if (gen !== this._ttsGen) return;
        if (idx >= chunks.length) {
          if (typeof onEnd === "function") onEnd();
          return;
        }
        const item = chunks[idx];
        idx += 1;
        const utter = new window.SpeechSynthesisUtterance(item.text);
        utter.lang = voice?.lang || "pt-BR";
        utter.rate = params.rate;
        utter.pitch = params.pitch;
        utter.volume = 1;
        if (voice) utter.voice = voice;

        utter.onstart = () => {
          if (gen !== this._ttsGen) return;
          if (!started) {
            started = true;
            if (typeof onStart === "function") onStart();
          }
        };

        utter.onend = () => {
          if (gen !== this._ttsGen) return;
          if (idx >= chunks.length) {
            if (typeof onEnd === "function") onEnd();
            return;
          }
          const delay = Math.round(item.pause * params.pauseMult);
          this._ttsTimer = window.setTimeout(() => {
            this._ttsTimer = null;
            speakNext();
          }, delay);
        };

        utter.onerror = (ev) => {
          if (gen !== this._ttsGen) return;
          if (ev && ev.error === "interrupted") return;
          if (typeof onError === "function") onError();
        };

        window.speechSynthesis.speak(utter);
      };

      speakNext();
      return true;
    } catch {
      if (typeof onError === "function") onError();
      return false;
    }
  }

  pararLeitura() {
    this._ttsGen += 1;
    if (this._ttsTimer !== null) {
      window.clearTimeout(this._ttsTimer);
      this._ttsTimer = null;
    }
    if (this.suportaTTS()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignora erro de cancelamento em navegadores sem voz ativa
      }
    }
  }

  tocarFeedback(tipo) {
    if (!this._prefs.soundEnabled) return;

    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && !this.isLowSensoryEfetivo()) {
      if (tipo === "correct" || tipo === "wrong") {
        navigator.vibrate(25);
      }
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this._audioCtx) {
        this._audioCtx = new AudioCtx();
      }
      if (this._audioCtx.state === "suspended") {
        this._audioCtx.resume();
      }

      const now = this._audioCtx.currentTime;
      const osc = this._audioCtx.createOscillator();
      const gain = this._audioCtx.createGain();

      const presets = {
        correct: { freqStart: 523.25, freqEnd: 659.25, dur: 0.14, wave: "sine" },
        wrong: { freqStart: 260, freqEnd: 196, dur: 0.18, wave: "triangle" },
        hint: { freqStart: 440, freqEnd: 493.88, dur: 0.1, wave: "sine" },
        flip: { freqStart: 392, freqEnd: 440, dur: 0.08, wave: "sine" },
        bell: { freqStart: 659.25, freqEnd: 880, dur: 0.35, wave: "sine" }
      };

      const cfg = presets[tipo] || presets.hint;
      osc.type = cfg.wave;
      osc.frequency.setValueAtTime(cfg.freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(cfg.freqEnd, now + cfg.dur);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + cfg.dur);

      osc.connect(gain);
      gain.connect(this._audioCtx.destination);
      osc.start(now);
      osc.stop(now + cfg.dur);
    } catch {
      // Silencioso caso política de autoplay bloqueie o contexto
    }
  }
}
