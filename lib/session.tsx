"use client";

import {
  phaseOf,
  practiceOpen,
  practices,
  scriptForEmail,
  type Action,
  type Clock,
  type CoachNode,
  type Script,
} from "@/lib/content";
import { useAuth } from "@/lib/auth";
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

export type PracticeNotice = {
  id: string;
  practiceId: string;
  read: boolean;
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
  notices: PracticeNotice[];
  knownPractices: string[];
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
  notices: [],
  knownPractices: [],
};

const KEY = "ramindu-ai-v1";
const KASUN_EMAIL = "kasun@example.com";

function storageKey(email: string) {
  return `${KEY}:${email}`;
}

type PracticeKey = keyof PracticeFlags;

type SessionApi = {
  ready: boolean;
  sessionReady: boolean;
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
  markNoticesRead: () => void;
  markActionDone: () => void;
  showAction: (actionId: string) => void;
  hideAction: () => void;
};

const SessionContext = createContext<SessionApi | null>(null);

function raminduMessage(nodeId: string, script: Script): Message {
  const node: CoachNode = script.coach.nodes[nodeId];
  return {
    id: nodeId,
    kind: "say",
    phase: phaseOf(nodeId),
    speaker: "ramindu",
    text: node.text,
    nodeId,
  };
}

function actionableOpen(session: {
  messages: Message[];
  standard: string | null;
  actionId: string | null;
  pendingId: string | null;
}) {
  return practices.cards
    .filter((card) => !card.locked && practiceOpen(card.id, session))
    .map((card) => card.id);
}

function readNotices(value: unknown): PracticeNotice[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const notice = item as Partial<PracticeNotice>;
    if (typeof notice.id !== "string" || typeof notice.practiceId !== "string") return [];
    return [{ id: notice.id, practiceId: notice.practiceId, read: Boolean(notice.read) }];
  });
}

function hydrate(raw: string): Session {
  const parsed = JSON.parse(raw) as Partial<Session>;
  const session: Session = {
    ...initialSession,
    ...parsed,
    practice: { ...emptyPractice, ...parsed.practice },
    library: mergeLibrary(parsed.library, { ...emptyPractice, ...parsed.practice }),
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    clock: parsed.clock === "morning" ? "morning" : "evening",
    actionStatus: parsed.actionStatus === "done" ? "done" : "open",
    awaiting: readAwaiting(parsed.awaiting),
    notices: [],
    knownPractices: [],
  };
  const open = actionableOpen(session);
  const storedKnown = Array.isArray(parsed.knownPractices)
    ? parsed.knownPractices.filter((id): id is string => typeof id === "string")
    : null;
  return {
    ...session,
    notices: readNotices(parsed.notices),
    knownPractices: storedKnown ?? open,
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

function deliverAwaiting(current: Session, script: Script): Session {
  if (!current.awaiting) return current;
  const { phase, nodeId, actionId, standard } = current.awaiting;
  const actions: Record<string, Action> = script.actions;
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
  if (nodeId && script.coach.nodes[nodeId] && !messages.some((message) => message.nodeId === nodeId)) {
    pendingId = nodeId;
    messages.push(raminduMessage(nodeId, script));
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
  const { ready: authReady, user } = useAuth();
  const email = user?.email?.trim().toLowerCase() ?? null;
  const script = scriptForEmail(email);
  const [ready, setReady] = useState(false);
  const [boundEmail, setBoundEmail] = useState<string | null | undefined>(undefined);
  const [giftNotice, setGiftNotice] = useState<PracticeKey | null>(null);
  const [session, setSession] = useState<Session>(initialSession);
  const [openActionId, setOpenActionId] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;
    try {
      if (!email) {
        setSession(initialSession);
      } else {
        let raw = localStorage.getItem(storageKey(email));
        if (!raw && email === KASUN_EMAIL) raw = localStorage.getItem(KEY);
        setSession(raw ? hydrate(raw) : initialSession);
      }
    } catch {
      setSession(initialSession);
    }
    setBoundEmail(email);
    setReady(true);
  }, [authReady, email]);

  useEffect(() => {
    if (!ready || !email || boundEmail !== email) return;
    const key = storageKey(email);
    const existing = localStorage.getItem(key);
    if (existing && !session.committed) {
      try {
        const previous = JSON.parse(existing) as Partial<Session>;
        if (previous.committed && (previous.messages?.length ?? 0) > 0) return;
      } catch {
        // The stored value is unreadable, so the current session replaces it.
      }
    }
    localStorage.setItem(key, JSON.stringify(session));
  }, [ready, email, boundEmail, session]);

  useEffect(() => {
    if (!ready || boundEmail !== email) return;
    const fresh = actionableOpen(session).filter((id) => !session.knownPractices.includes(id));
    if (fresh.length === 0) return;
    setSession((current) => {
      const added = actionableOpen(current).filter((id) => !current.knownPractices.includes(id));
      if (added.length === 0) return current;
      return {
        ...current,
        knownPractices: [...current.knownPractices, ...added],
        notices: [
          ...current.notices,
          ...added.map((practiceId) => ({
            id: `practice-${practiceId}`,
            practiceId,
            read: false,
          })),
        ],
      };
    });
  }, [ready, email, boundEmail, session]);

  useEffect(() => {
    if (!ready || boundEmail !== email || !session.awaiting) return;
    const active = scriptForEmail(email);
    const timer = window.setTimeout(() => {
      setSession((current) => deliverAwaiting(current, active));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [ready, email, boundEmail, session.awaiting]);

  const commit = () => {
    setSession((current) => {
      if (current.committed && current.messages.length > 0) return current;
      const start = script.coach.start;
      return {
        ...current,
        committed: true,
        clock: "evening",
        messages: [raminduMessage(start, script)],
        pendingId: start,
      };
    });
  };

  const reset = () => {
    if (email) localStorage.removeItem(storageKey(email));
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
      const node = script.coach.nodes[nodeId];
      const chip = node?.chips?.[index];
      if (!chip) return current;

      const phase = phaseOf(nodeId);
      const nextNode = chip.goto && script.coach.nodes[chip.goto] ? chip.goto : null;
      const nextAction = chip.setAction && script.actions[chip.setAction] ? chip.setAction : null;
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
          text: script.actions[nextAction].title,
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
      const start = script.coach.morningStart;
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

  const markNoticesRead = () => {
    setSession((current) => {
      if (current.notices.every((notice) => notice.read)) return current;
      return {
        ...current,
        notices: current.notices.map((notice) => ({ ...notice, read: true })),
      };
    });
  };

  const markActionDone = () => {
    setSession((current) => ({ ...current, actionStatus: "done" }));
  };

  const value: SessionApi = {
    ready,
    sessionReady: boundEmail !== undefined && (email ?? null) === boundEmail,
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
    markNoticesRead,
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
