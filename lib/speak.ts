type VoiceLike = {
  name: string;
  lang: string;
  voiceURI?: string;
  localService?: boolean;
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

export function primeSpeech() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const synth = window.speechSynthesis;
  const primer = new SpeechSynthesisUtterance(" ");
  primer.volume = 0.01;
  if (isAndroid()) {
    primer.lang = "en-GB";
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
    const utterance = new SpeechSynthesisUtterance(text);
    const ios = isIos();
    const android = isAndroid();
    if (android) {
      utterance.lang = "en-GB";
    } else {
      const picked = choice();
      if (picked) {
        utterance.voice = picked.voice as SpeechSynthesisVoice;
        utterance.lang = picked.voice.lang;
      } else {
        utterance.lang = "en-GB";
      }
      if (!ios) utterance.rate = 0.95;
    }
    if (!android) synth.cancel();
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
