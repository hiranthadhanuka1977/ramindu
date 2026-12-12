import actionsJson from "@/data/actions.json";
import coachJson from "@/data/coach.json";
import homeJson from "@/data/home.json";
import linksJson from "@/data/links.json";
import giftsJson from "@/data/gifts.json";
import practicesJson from "@/data/practices.json";
import profileJson from "@/data/profile.json";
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
  chips?: Chip[];
};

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
export const actions = actionsJson as Record<string, Action>;

export const coach = coachJson as {
  start: string;
  morningStart: string;
  nodes: Record<string, CoachNode>;
};

export function phaseOf(nodeId: string): Clock {
  return nodeId.startsWith("m") ? "morning" : "evening";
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
