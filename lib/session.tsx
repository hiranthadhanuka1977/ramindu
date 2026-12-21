"use client";

import {
  phaseOf,
  practiceOpen,
  practices,
  scriptForEmail,
  talkCoach,
  cueFor,
  cueRead,
  type Action,
  type Clock,
  type CoachNode,
  type CueField,
  type PersonRead,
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

export type SessionMode = "goal" | "talk";

export type ShortVote = "up" | "down";

export type Session = {
  committed: boolean;
  mode: SessionMode;
  modeChosen: boolean;
  clock: Clock;
  messages: Message[];
  pendingId: string | null;
  awaiting: Awaiting | null;
  talkMessages: Message[];
  talkPendingId: string | null;
  talkAwaiting: Awaiting | null;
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
  shortVotes: Record<string, ShortVote>;
  bookmarks: string[];
  cueAnswers: Record<string, string | string[]>;
  person: PersonRead;
};

const emptyPractice: PracticeFlags = {
  bigger: false,
  barrier: false,
  standard: false,
  breaths: false,
};

export const initialSession: Session = {
  committed: false,
  mode: "goal",
  modeChosen: false,
  clock: "evening",
  messages: [],
  pendingId: null,
  awaiting: null,
  talkMessages: [],
  talkPendingId: null,
  talkAwaiting: null,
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
  shortVotes: {},
  bookmarks: [],
  cueAnswers: {},
  person: {},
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
  enterMode: (mode: SessionMode) => void;
  setClock: (clock: Clock) => void;
  setFirstLine: (line: string) => void;
  setStandard: (text: string) => void;
  setBelief: (text: string) => void;
  completePractice: (key: PracticeKey) => void;
  giftNotice: PracticeKey | null;
  dismissGift: () => void;
  markNoticesRead: () => void;
  markActionDone: () => void;
  voteShort: (id: string, vote: ShortVote) => void;
  toggleBookmark: (id: string) => void;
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

const cueFields: CueField[] = ["feeling", "state", "tolerance", "pattern", "drive", "band"];

function readCueAnswers(value: unknown): Record<string, string | string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const answers: Record<string, string | string[]> = {};
  for (const [id, answer] of Object.entries(value as Record<string, unknown>)) {
    if (typeof answer === "string") answers[id] = answer;
    else if (Array.isArray(answer) && answer.every((item) => typeof item === "string")) answers[id] = answer;
  }
  return answers;
}

function readPerson(value: unknown): PersonRead {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const person: PersonRead = {};
  for (const field of cueFields) {
    const read = (value as Record<string, unknown>)[field];
    if (typeof read === "string" && read) person[field] = read;
  }
  return person;
}

function readVotes(value: unknown): Record<string, ShortVote> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const votes: Record<string, ShortVote> = {};
  for (const [id, vote] of Object.entries(value as Record<string, unknown>)) {
    if (vote === "up" || vote === "down") votes[id] = vote;
  }
  return votes;
}

function readBookmarks(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const bookmarks: string[] = [];
  for (const id of value) {
    if (typeof id !== "string" || !id || seen.has(id)) continue;
    seen.add(id);
    bookmarks.push(id);
  }
  return bookmarks;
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
    mode: parsed.mode === "talk" ? "talk" : "goal",
    modeChosen:
      typeof parsed.modeChosen === "boolean"
        ? parsed.modeChosen
        : Array.isArray(parsed.messages) && parsed.messages.length > 0,
    talkMessages: Array.isArray(parsed.talkMessages) ? parsed.talkMessages : [],
    talkPendingId: typeof parsed.talkPendingId === "string" ? parsed.talkPendingId : null,
    talkAwaiting: readAwaiting(parsed.talkAwaiting),
    clock: parsed.clock === "morning" ? "morning" : "evening",
    actionStatus: parsed.actionStatus === "done" ? "done" : "open",
    awaiting: readAwaiting(parsed.awaiting),
    notices: [],
    knownPractices: [],
    shortVotes: readVotes(parsed.shortVotes),
    bookmarks: readBookmarks(parsed.bookmarks),
    cueAnswers: readCueAnswers(parsed.cueAnswers),
    person: readPerson(parsed.person),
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

function deliverTalk(current: Session, graph: Script["coach"]): Session {
  if (!current.talkAwaiting?.nodeId) return { ...current, talkAwaiting: null };
  const nodeId = current.talkAwaiting.nodeId;
  const node = graph.nodes[nodeId];
  if (!node || current.talkMessages.some((message) => message.nodeId === nodeId)) {
    return { ...current, talkAwaiting: null };
  }
  return {
    ...current,
    talkMessages: [
      ...current.talkMessages,
      {
        id: nodeId,
        kind: "say",
        phase: "evening",
        speaker: "ramindu",
        text: node.text,
        nodeId,
      },
    ],
    talkPendingId: nodeId,
    talkAwaiting: null,
  };
}

function chooseTalk(current: Session, nodeId: string, index: number, name: string): Session {
  if (current.talkAwaiting || current.talkPendingId !== nodeId) return current;
  const graph = talkCoach(name);
  const chip = graph.nodes[nodeId]?.chips?.[index];
  if (!chip) return current;
  const next = chip.goto && graph.nodes[chip.goto] ? chip.goto : null;
  return {
    ...current,
    talkMessages: [
      ...current.talkMessages,
      {
        id: `u-${nodeId}`,
        kind: "say",
        phase: "evening",
        speaker: "kasun",
        text: chip.label,
      },
    ],
    talkPendingId: null,
    talkAwaiting: next ? { phase: "evening", nodeId: next, actionId: null } : null,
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
    if (!ready || boundEmail !== email) return;
    const talking = session.mode === "talk";
    if (talking ? !session.talkAwaiting : !session.awaiting) return;
    const name = script.profile.name;
    const active = scriptForEmail(email);
    const timer = window.setTimeout(() => {
      setSession((current) =>
        current.mode === "talk" ? deliverTalk(current, talkCoach(name)) : deliverAwaiting(current, active),
      );
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [ready, email, boundEmail, session.mode, session.awaiting, session.talkAwaiting, script.profile.name]);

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

  const enterMode = (mode: SessionMode) => {
    setSession((current) => {
      if (mode === "goal") return { ...current, mode: "goal", modeChosen: true };
      if (current.talkMessages.length > 0) return { ...current, mode: "talk", modeChosen: true };
      const graph = talkCoach(script.profile.name);
      const start = graph.start;
      const node = graph.nodes[start];
      return {
        ...current,
        mode: "talk",
        modeChosen: true,
        talkMessages: [
          {
            id: start,
            kind: "say",
            phase: "evening",
            speaker: "ramindu",
            text: node.text,
            nodeId: start,
          },
        ],
        talkPendingId: start,
        talkAwaiting: null,
      };
    });
  };

  const chooseChip = (nodeId: string, index: number) => {
    setSession((current) => {
      const cue = cueFor(current.mode, email, nodeId);
      const read = cue ? cueRead(cue, index) : "";
      const person = cue && read ? { ...current.person, [cue.field]: read } : current.person;
      const cueAnswers = cue ? { ...current.cueAnswers, [cue.id]: String(index) } : current.cueAnswers;
      if (current.mode === "talk") {
        const next = chooseTalk(current, nodeId, index, script.profile.name);
        return next === current ? current : { ...next, person, cueAnswers };
      }
      if (current.awaiting) return current;
      if (current.pendingId !== nodeId) return current;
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
        person,
        cueAnswers,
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

  const voteShort = (id: string, vote: ShortVote) => {
    setSession((current) => {
      const shortVotes = { ...current.shortVotes };
      if (shortVotes[id] === vote) delete shortVotes[id];
      else shortVotes[id] = vote;
      return { ...current, shortVotes };
    });
  };

  const toggleBookmark = (id: string) => {
    setSession((current) => {
      const bookmarks = current.bookmarks.includes(id)
        ? current.bookmarks.filter((item) => item !== id)
        : [...current.bookmarks, id];
      return { ...current, bookmarks };
    });
  };

  const value: SessionApi = {
    ready,
    sessionReady: boundEmail !== undefined && (email ?? null) === boundEmail,
    session,
    openActionId,
    commit,
    reset,
    chooseChip,
    enterMode,
    setClock,
    setFirstLine,
    setStandard,
    setBelief,
    completePractice,
    giftNotice,
    dismissGift,
    markNoticesRead,
    markActionDone,
    voteShort,
    toggleBookmark,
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
