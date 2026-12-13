type VoiceLike = {
  name: string;
  lang: string;
  voiceURI?: string;
  localService?: boolean;
  default?: boolean;
};

const FEMALE =
  /female|samantha|zira|hazel|susan|victoria|karen|moira|fiona|\bkate\b|aria|jenny|natasha|sonia|libby|heera|salli|joanna|kendra|olivia|allison|serena|\bava\b|nicky|tessa|veena|google us english|sfg|fis(?:-local|-network)?/;
const MALE =
  /\b(male|david|daniel|alex|aaron|george|fred|rishi|ryan|guy|mark|nathan|arthur|gordon|reed|evan|ralph|albert|brian|christopher|eric|james|thomas)\b|(?:^|[^a-z])(rjs|iom)(?:[^a-z]|$)/;

export function pickCoachVoice<T extends VoiceLike>(voices: T[]): { voice: T; male: boolean } | null {
  const english = voices.filter((voice) => /^en/i.test(voice.lang));
  if (english.length === 0) return null;
  const ranked = english
    .map((voice) => {
      const blob = `${voice.name} ${voice.voiceURI ?? ""}`.toLowerCase();
      const female = FEMALE.test(blob);
      const male = !female && MALE.test(blob);
      return { voice, male, score: (male ? 100 : 0) - (female ? 100 : 0) + (voice.localService ? 2 : 0) };
    })
    .sort((a, b) => b.score - a.score);
  return { voice: ranked[0].voice, male: ranked[0].male };
}

function isIos() {
  const agent = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isAndroid() {
  return /Android/i.test(navigator.userAgent);
}

let speechToken = 0;

function choice() {
  return pickCoachVoice(window.speechSynthesis.getVoices());
}

function describe(voice: VoiceLike) {
  return `${voice.name} ${voice.voiceURI ?? ""}`.toLowerCase();
}

function isMaleVoice(voice: VoiceLike) {
  const blob = describe(voice);
  return !FEMALE.test(blob) && MALE.test(blob);
}

function androidVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const english = voices.filter((voice) => /^en/i.test(voice.lang));
  const british = english.filter((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith("en-gb"));
  return (
    english.find((voice) => voice.default && isMaleVoice(voice)) ??
    british.find(isMaleVoice) ??
    english.find(isMaleVoice) ??
    british.find((voice) => voice.default) ??
    british[0] ??
    english.find((voice) => voice.default) ??
    null
  );
}

function spokenPieces(text: string) {
  const parts = text.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) ?? [text];
  const pieces: string[] = [];
  let current = "";
  for (const part of parts) {
    if (current && current.length + part.length > 160) {
      pieces.push(current.trim());
      current = part;
    } else {
      current += part;
    }
  }
  if (current.trim()) pieces.push(current.trim());
  return pieces;
}

function speakAndroid(text: string, token: number) {
  const synth = window.speechSynthesis;
  const queue = spokenPieces(text);
  const next = () => {
    if (token !== speechToken) return;
    const line = queue.shift();
    if (!line) return;
    const utterance = new SpeechSynthesisUtterance(line);
    const voice = androidVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = "en-GB";
    }
    utterance.onend = next;
    utterance.onerror = next;
    synth.speak(utterance);
  };
  next();
}

export function primeSpeech() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const synth = window.speechSynthesis;
  const primer = new SpeechSynthesisUtterance(" ");
  primer.volume = 0.01;
  if (isAndroid()) {
    synth.getVoices();
    return;
  } else {
    const picked = choice();
    if (picked) {
      primer.voice = picked.voice as SpeechSynthesisVoice;
      primer.lang = picked.voice.lang;
    }
  }
  synth.resume();
  synth.speak(primer);
}

export function speakRamindu(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const synth = window.speechSynthesis;
  const token = ++speechToken;
  let started = false;

  const say = () => {
    if (started || token !== speechToken) return;
    if (synth.getVoices().length === 0) return;
    started = true;
    synth.removeEventListener("voiceschanged", say);
    if (isAndroid()) {
      speakAndroid(text, token);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const ios = isIos();
    const picked = choice();
    if (picked) {
      utterance.voice = picked.voice as SpeechSynthesisVoice;
      utterance.lang = picked.voice.lang;
    } else {
      utterance.lang = "en-GB";
    }
    if (!ios) utterance.rate = 0.95;
    synth.cancel();
    window.setTimeout(() => {
      if (token !== speechToken) return;
      synth.resume();
      synth.speak(utterance);
    }, ios ? 120 : 40);
  };

  if (synth.getVoices().length > 0) {
    say();
    return;
  }
  synth.addEventListener("voiceschanged", say);
  window.setTimeout(say, 1200);
}

export function stopSpeech() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  speechToken += 1;
  window.speechSynthesis.cancel();
}
