"use client";

import {
  actions,
  coach,
  phaseOf,
  type Clock,
  type CoachNode,
} from "@/lib/content";
import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Speaker = "ramindu" | "kasun";

export type Message = {
  id: string;
  kind: "say" | "action";
  phase: Clock;
  speaker?: Speaker;
  text: string;
  nodeId?: string;
  actionId?: string;
};

export type PracticeFlags = {
  bigger: boolean;
  barrier: boolean;
  standard: boolean;
  breaths: boolean;
};

export type Awaiting = {
  phase: Clock;
  nodeId: string | null;
  actionId: string | null;
  standard?: string | null;
};

export type Session = {
  committed: boolean;
  clock: Clock;
  messages: Message[];
  pendingId: string | null;
  awaiting: Awaiting | null;
  actionId: string | null;
  actionStatus: "open" | "done";
  burningMatter: string | null;
  standard: string | null;
  belief: string | null;
  firstLine: string | null;
  practice: PracticeFlags;
  library: string[];
};

const emptyPractice: PracticeFlags = {
  bigger: false,
  barrier: false,
  standard: false,
  breaths: false,
};

export const initialSession: Session = {
  committed: false,
  clock: "evening",
  messages: [],
  pendingId: null,
  awaiting: null,
  actionId: null,
  actionStatus: "open",
  burningMatter: null,
  standard: null,
  belief: null,
  firstLine: null,
  practice: emptyPractice,
  library: [],
};

const KEY = "ramindu-ai-v1";

type PracticeKey = keyof PracticeFlags;

type SessionApi = {
  ready: boolean;
  session: Session;
  openActionId: string | null;
  commit: () => void;
  reset: () => void;
  chooseChip: (nodeId: string, index: number) => void;
  setClock: (clock: Clock) => void;
  setFirstLine: (line: string) => void;
  setStandard: (text: string) => void;
  setBelief: (text: string) => void;
  completePractice: (key: PracticeKey) => void;
  giftNotice: PracticeKey | null;
  dismissGift: () => void;
  markActionDone: () => void;
  showAction: (actionId: string) => void;
  hideAction: () => void;
};

const SessionContext = createContext<SessionApi | null>(null);

function raminduMessage(nodeId: string): Message {
  const node: CoachNode = coach.nodes[nodeId];
  return {
    id: nodeId,
    kind: "say",
    phase: phaseOf(nodeId),
    speaker: "ramindu",
    text: node.text,
    nodeId,
  };
}

function hydrate(raw: string): Session {
  const parsed = JSON.parse(raw) as Partial<Session>;
  return {
    ...initialSession,
    ...parsed,
    practice: { ...emptyPractice, ...parsed.practice },
    library: mergeLibrary(parsed.library, { ...emptyPractice, ...parsed.practice }),
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    clock: parsed.clock === "morning" ? "morning" : "evening",
    actionStatus: parsed.actionStatus === "done" ? "done" : "open",
    awaiting: readAwaiting(parsed.awaiting),
  };
}

const giftOrder: PracticeKey[] = ["standard", "barrier", "bigger", "breaths"];

function mergeLibrary(saved: unknown, practice: PracticeFlags) {
  const known = new Set(giftOrder);
  const kept = Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string" && known.has(id as PracticeKey)) : [];
  const earned = giftOrder.filter((key) => practice[key] && !kept.includes(key));
  return [...kept, ...earned];
}

function readAwaiting(value: Awaiting | null | undefined): Awaiting | null {
  if (!value || (!value.nodeId && !value.actionId)) return null;
  return {
    phase: value.phase === "morning" ? "morning" : "evening",
    nodeId: value.nodeId ?? null,
    actionId: value.actionId ?? null,
    standard: value.standard ?? null,
  };
}

function deliverAwaiting(current: Session): Session {
  if (!current.awaiting) return current;
  const { phase, nodeId, actionId, standard } = current.awaiting;
  const messages = [...current.messages];
  let nextActionId = current.actionId;
  let actionStatus = current.actionStatus;
  if (actionId && actions[actionId] && !messages.some((message) => message.actionId === actionId)) {
    nextActionId = actionId;
    actionStatus = "open";
    messages.push({
      id: `a-${actionId}`,
      kind: "action",
      phase,
      text: actions[actionId].title,
      actionId,
    });
  }
  let pendingId = current.pendingId;
  if (nodeId && coach.nodes[nodeId] && !messages.some((message) => message.nodeId === nodeId)) {
    pendingId = nodeId;
    messages.push(raminduMessage(nodeId));
  }
  return {
    ...current,
    messages,
    pendingId,
    actionId: nextActionId,
    actionStatus,
    standard: standard ?? current.standard,
    awaiting: null,
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [giftNotice, setGiftNotice] = useState<PracticeKey | null>(null);
  const [session, setSession] = useState<Session>(initialSession);
  const [openActionId, setOpenActionId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setSession(hydrate(raw));
    } catch {
      setSession(initialSession);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const existing = localStorage.getItem(KEY);
    if (existing && !session.committed) {
      try {
        const previous = JSON.parse(existing) as Partial<Session>;
        if (previous.committed && (previous.messages?.length ?? 0) > 0) return;
      } catch {
        // The stored value is unreadable, so the current session replaces it.
      }
    }
    localStorage.setItem(KEY, JSON.stringify(session));
  }, [ready, session]);

  useEffect(() => {
    if (!ready || !session.awaiting) return;
    const timer = window.setTimeout(() => {
      setSession((current) => deliverAwaiting(current));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [ready, session.awaiting]);

  const commit = () => {
    setSession((current) => {
      if (current.committed && current.messages.length > 0) return current;
      const start = coach.start;
      return {
        ...current,
        committed: true,
        clock: "evening",
        messages: [raminduMessage(start)],
        pendingId: start,
      };
    });
  };

  const reset = () => {
    localStorage.removeItem(KEY);
    setSession(initialSession);
    setOpenActionId(null);
    setGiftNotice(null);
    router.push("/");
  };

  const chooseChip = (nodeId: string, index: number) => {
    setSession((current) => {
      if (current.awaiting) return current;
      if (current.pendingId !== nodeId) return current;
      if (phaseOf(nodeId) !== current.clock) return current;
      const node = coach.nodes[nodeId];
      const chip = node?.chips?.[index];
      if (!chip) return current;

      const phase = phaseOf(nodeId);
      const nextNode = chip.goto && coach.nodes[chip.goto] ? chip.goto : null;
      const nextAction = chip.setAction && actions[chip.setAction] ? chip.setAction : null;
      const messages: Message[] = [
        ...current.messages,
        {
          id: `u-${nodeId}`,
          kind: "say",
          phase,
          speaker: "kasun",
          text: chip.label,
        },
      ];
      let actionId = current.actionId;
      let actionStatus = current.actionStatus;
      if (!nextNode && nextAction) {
        actionId = nextAction;
        actionStatus = "open";
        messages.push({
          id: `a-${nextAction}`,
          kind: "action",
          phase,
          text: actions[nextAction].title,
          actionId: nextAction,
        });
      }

      return {
        ...current,
        messages,
        pendingId: null,
        awaiting: nextNode
          ? {
              phase,
              nodeId: nextNode,
              actionId: nextAction,
              standard: chip.set?.standard ?? null,
            }
          : null,
        actionId,
        actionStatus,
        burningMatter: chip.set?.burningMatter ?? current.burningMatter,
        standard:
          nextNode && chip.set?.standard ? current.standard : (chip.set?.standard ?? current.standard),
        belief: chip.set?.belief ?? current.belief,
      };
    });
  };

  const setClock = (clock: Clock) => {
    setSession((current) => {
      if (!current.actionId || current.awaiting) return current;
      if (clock === "evening") return { ...current, clock: "evening" };
      const start = coach.morningStart;
      if (current.messages.some((message) => message.nodeId === start)) {
        return { ...current, clock: "morning" };
      }
      return {
        ...current,
        clock: "morning",
        pendingId: null,
        awaiting: { phase: "morning", nodeId: start, actionId: null },
      };
    });
  };

  const setFirstLine = (line: string) => {
    setSession((current) => ({ ...current, firstLine: line }));
  };

  const setStandard = (text: string) => {
    setSession((current) => ({ ...current, standard: text }));
  };

  const setBelief = (text: string) => {
    setSession((current) => ({ ...current, belief: text }));
  };

  const completePractice = (key: PracticeKey) => {
    if (session.practice[key]) return;
    setGiftNotice(key);
    setSession((current) => {
      if (current.practice[key]) return current;
      return {
        ...current,
        practice: { ...current.practice, [key]: true },
        library: current.library.includes(key) ? current.library : [...current.library, key],
      };
    });
  };

  const dismissGift = () => setGiftNotice(null);

  const markActionDone = () => {
    setSession((current) => ({ ...current, actionStatus: "done" }));
  };

  const value: SessionApi = {
    ready,
    session,
    openActionId,
    commit,
    reset,
    chooseChip,
    setClock,
    setFirstLine,
    setStandard,
    setBelief,
    completePractice,
    giftNotice,
    dismissGift,
    markActionDone,
    showAction: setOpenActionId,
    hideAction: () => setOpenActionId(null),
  };

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}
