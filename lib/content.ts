import actionsJson from "@/data/actions.json";
import coachJson from "@/data/coach.json";
import eventJson from "@/data/event.json";
import homeJson from "@/data/home.json";
import libraryJson from "@/data/library.json";
import linksJson from "@/data/links.json";
import giftsJson from "@/data/gifts.json";
import nimaliJson from "@/data/nimali.json";
import nimaliCoachJson from "@/data/nimali-coach.json";
import practicesJson from "@/data/practices.json";
import profileJson from "@/data/profile.json";
import shortsJson from "@/data/shorts.json";
import talkJson from "@/data/talk.json";
import cuesJson from "@/data/cues.json";
import uiJson from "@/data/ui.json";

export type Clock = "evening" | "morning";

export type Chip = {
  label: string;
  goto: string | null;
  setAction?: string;
  set?: {
    burningMatter?: string;
    standard?: string;
    belief?: string;
  };
};

export type CoachNode = {
  text: string;
  short?: string;
  chips?: Chip[];
};

export type CueField = "feeling" | "state" | "tolerance" | "pattern" | "drive" | "band";

export type PersonCue = {
  id: string;
  framework: string;
  show: string;
  field: CueField;
  reads: string[];
};

export type PersonRead = Partial<Record<CueField, string>>;

export type Action = {
  title: string;
  detail: string;
  measure: string;
};

export const profile = profileJson;
export const home = homeJson;
export const ui = uiJson;
export const links = linksJson;
export const practices = practicesJson;
export const gifts = giftsJson;
export const shorts = shortsJson;
export type EventItem = (typeof eventJson.items)[number];
export const events = eventJson.items as EventItem[];
export const event = events[0];
export function eventById(id: string) {
  return events.find((item) => item.id === id);
}
export const library = libraryJson;
export const actions = actionsJson as Record<string, Action>;

export const coach = coachJson as {
  start: string;
  morningStart: string;
  nodes: Record<string, CoachNode>;
};

const nimaliCoach = nimaliCoachJson as typeof coach;

const nimaliBigger = nimaliJson.practices.bigger;

const nimaliPractices = {
  ...practicesJson,
  cards: practicesJson.cards.map((card) =>
    card.id === "bigger" ? { ...card, summary: nimaliBigger.summary } : card,
  ),
  bigger: {
    ...practicesJson.bigger,
    lesson: nimaliBigger.lesson,
    prompt: nimaliBigger.prompt,
    sample: nimaliBigger.sample,
    sampleChip: nimaliBigger.sampleChip,
  },
  barrier: nimaliJson.practices.barrier,
  standard: {
    ...practicesJson.standard,
    sample: nimaliJson.practices.standard.sample,
    sampleChip: nimaliJson.practices.standard.sampleChip,
  },
  breaths: {
    ...practicesJson.breaths,
    close: nimaliJson.practices.breaths.close,
  },
};

export type Script = {
  profile: typeof profileJson;
  home: typeof homeJson;
  coach: typeof coach;
  actions: Record<string, Action>;
  practices: typeof practicesJson;
};

const kasunScript: Script = {
  profile: profileJson,
  home: homeJson,
  coach,
  actions,
  practices: practicesJson,
};

const nimaliScript: Script = {
  profile: nimaliJson.profile,
  home: nimaliJson.home,
  coach: nimaliCoach,
  actions: nimaliJson.actions,
  practices: nimaliPractices,
};

export function scriptForEmail(email: string | null | undefined): Script {
  return email?.trim().toLowerCase() === "nimali@example.com" ? nimaliScript : kasunScript;
}

export function phaseOf(nodeId: string): Clock {
  return nodeId.startsWith("m") ? "morning" : "evening";
}

const talkGraph = talkJson as typeof coach;

const cueBook = cuesJson as {
  goal: Record<string, Record<string, PersonCue>>;
  talk: Record<string, Record<string, PersonCue>>;
};

export function personKey(email: string | null | undefined) {
  return email?.trim().toLowerCase() === "nimali@example.com" ? "nimali" : "kasun";
}

export function cueFor(
  mode: "goal" | "talk",
  email: string | null | undefined,
  nodeId: string | null,
): PersonCue | null {
  if (!nodeId) return null;
  const book = cueBook[mode][personKey(email)];
  return book?.[nodeId] ?? null;
}

export function cueRead(cue: PersonCue, index: number) {
  return cue.reads[index] ?? cue.reads[0] ?? "";
}

export function talkCoach(name: string): typeof coach {
  const graph = structuredClone(talkGraph);
  for (const node of Object.values(graph.nodes)) {
    node.text = node.text.replaceAll("{name}", name);
  }
  return graph;
}

export function practiceOpen(
  id: string,
  session: {
    messages: { nodeId?: string }[];
    standard: string | null;
    actionId: string | null;
    pendingId: string | null;
  },
) {
  const said = (nodeId: string) => session.messages.some((message) => message.nodeId === nodeId);
  if (id === "standard") return Boolean(session.standard);
  if (id === "barrier") return said("e5");
  if (id === "bigger") return said("e6");
  if (id === "breaths") return Boolean(session.actionId);
  if (id === "forces") {
    return session.pendingId === null && (said("m2a") || said("m3b"));
  }
  return false;
}
