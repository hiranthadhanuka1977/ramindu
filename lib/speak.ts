const MALE_VOICE =
  /david|daniel|guy|mark|alex|aaron|fred|rishi|george|brian|christopher|eric|james|ryan|thomas|nathan|lee|wavenet-[bd]|guy neural/i;
const FEMALE_VOICE =
  /female|zira|samantha|susan|victoria|karen|moira|fiona|kate|hazel|aria|jenny|natasha|sonia|libby|sara|heera|eva|linda|catherine|allison|ava|serena|salli|ivy|kimberly|joanna|kendra|emma|amy|olivia|sophia|nicole/i;

function maleVoice() {
  const voices = window.speechSynthesis.getVoices();
  const english = voices.filter((voice) => /^en/i.test(voice.lang));
  return (
    english.find((voice) => MALE_VOICE.test(voice.name) && !FEMALE_VOICE.test(voice.name)) ??
    english.find((voice) => /male/i.test(voice.name) && !FEMALE_VOICE.test(voice.name)) ??
    english.find((voice) => !FEMALE_VOICE.test(voice.name)) ??
    null
  );
}

export function primeSpeech() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const primer = new SpeechSynthesisUtterance(" ");
  primer.volume = 0;
  window.speechSynthesis.resume();
  window.speechSynthesis.speak(primer);
}

let speechToken = 0;

export function speakRamindu(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const synth = window.speechSynthesis;
  const token = ++speechToken;
  let started = false;
  const say = () => {
    if (started || token !== speechToken) return;
    started = true;
    synth.removeEventListener("voiceschanged", say);
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = maleVoice();
    utterance.lang = voice?.lang ?? "en-US";
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    utterance.pitch = voice ? 1 : 0.85;
    synth.resume();
    synth.speak(utterance);
  };
  if (synth.getVoices().length > 0) {
    say();
    return;
  }
  synth.addEventListener("voiceschanged", say);
  window.setTimeout(say, 400);
}

export function stopSpeech() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  speechToken += 1;
  window.speechSynthesis.cancel();
}
