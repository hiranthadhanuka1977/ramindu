"use client";

import { shorts } from "@/lib/content";
import { useSession, type ShortVote } from "@/lib/session";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type Short = (typeof shorts.items)[number];

type Prompt = NonNullable<Short["prompt"]>;
type Crossword = (typeof shorts.crosswords)[number];
type CrosswordWord = Crossword["words"][number];

type Slide =
  | { kind: "short"; key: string; short: Short }
  | { kind: "ask"; key: string; prompt: Prompt }
  | { kind: "crossword"; key: string; puzzle: Crossword };

const GAPS = [1, 3, 3, 4, 5, 7, 10];

function nextGap() {
  return GAPS[Math.floor(Math.random() * GAPS.length)];
}

function shuffle<T>(items: T[]) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function mixCrosswords(slides: Slide[]): Slide[] {
  const puzzles = shorts.crosswords;
  if (!puzzles.length || slides.length === 0) return slides;
  const shortCount = slides.filter((slide) => slide.kind === "short").length;
  const want = shortCount >= 8 && Math.random() < 0.5 ? 2 : 1;
  const chosen = shuffle(puzzles).slice(0, Math.min(want, puzzles.length));
  if (shortCount <= 1) {
    return [
      ...slides,
      ...chosen.map((puzzle) => ({ kind: "crossword" as const, key: `cross-${puzzle.id}`, puzzle })),
    ];
  }

  const openGaps: number[] = [];
  const otherGaps: number[] = [];
  slides.forEach((slide, index) => {
    if (slide.kind !== "short" || index === slides.length - 1) return;
    if (slides[index + 1].kind === "short") openGaps.push(index);
    else otherGaps.push(index);
  });
  const slots = shuffle(openGaps.length >= chosen.length ? openGaps : [...openGaps, ...otherGaps]).slice(
    0,
    chosen.length,
  );
  const next = [...slides];
  slots
    .map((slot, order) => ({ slot, puzzle: chosen[order] }))
    .sort((a, b) => b.slot - a.slot)
    .forEach(({ slot, puzzle }) => {
      next.splice(slot + 1, 0, { kind: "crossword", key: `cross-${puzzle.id}`, puzzle });
    });
  return next;
}

function buildSlides(reel: Short[]): Slide[] {
  const slides: Slide[] = [];
  let sinceAsk = 0;
  let gap = nextGap();
  reel.forEach((short, index) => {
    slides.push({ kind: "short", key: short.id, short });
    sinceAsk += 1;
    const last = index === reel.length - 1;
    if (!last && short.prompt && sinceAsk >= gap) {
      slides.push({ kind: "ask", key: `ask-${short.id}`, prompt: short.prompt });
      sinceAsk = 0;
      gap = nextGap();
    }
  });
  return mixCrosswords(slides);
}

function cellKey(row: number, col: number) {
  return `${row},${col}`;
}

function crosswordLayout(puzzle: Crossword) {
  const answers = Array.from({ length: puzzle.rows }, () => Array<string | null>(puzzle.cols).fill(null));
  const numbers = Array.from({ length: puzzle.rows }, () => Array<number | null>(puzzle.cols).fill(null));
  puzzle.words.forEach((word) => {
    numbers[word.row][word.col] = word.num;
    for (let i = 0; i < word.answer.length; i += 1) {
      const row = word.dir === "down" ? word.row + i : word.row;
      const col = word.dir === "across" ? word.col + i : word.col;
      answers[row][col] = word.answer[i];
    }
  });
  return { answers, numbers };
}

function wordCells(word: CrosswordWord) {
  return Array.from({ length: word.answer.length }, (_, i) => ({
    row: word.dir === "down" ? word.row + i : word.row,
    col: word.dir === "across" ? word.col + i : word.col,
  }));
}

function wordsAt(puzzle: Crossword, row: number, col: number) {
  return puzzle.words.filter((word) =>
    wordCells(word).some((cell) => cell.row === row && cell.col === col),
  );
}

function givenKeys(puzzle: Crossword) {
  return new Set((puzzle.given ?? []).map((cell) => cellKey(cell.row, cell.col)));
}

function cellLetter(
  filled: Record<string, string>,
  given: Set<string>,
  answers: (string | null)[][],
  row: number,
  col: number,
) {
  const key = cellKey(row, col);
  if (given.has(key)) return answers[row][col] ?? "";
  return filled[key] ?? "";
}

export function ShortThumb({ short, onOpen }: { short: Short; onOpen: () => void }) {
  return (
    <button className="short-card" type="button" onClick={onOpen}>
      <video src={short.src} muted playsInline preload="metadata" />
      <span className="clip-veil" />
      <span className="clip-play" aria-hidden="true" />
      <span className="clip-time">{short.duration}</span>
      <span className="short-copy">
        <span className="kicker accent">{shorts.kicker}</span>
        <strong>{short.title}</strong>
      </span>
    </button>
  );
}

export function ShortsPlayer({
  reel,
  startId,
  onClose,
  dismissOnSwipeDown = false,
  onDismissStart,
}: {
  reel: Short[];
  startId: string;
  onClose: () => void;
  dismissOnSwipeDown?: boolean;
  onDismissStart?: () => void;
}) {
  const [slides] = useState(() => buildSlides(reel));
  const start = Math.max(
    0,
    slides.findIndex((slide) => slide.kind === "short" && slide.short.id === startId),
  );
  const [index, setIndex] = useState(start);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [instant, setInstant] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [fills, setFills] = useState<Record<string, Record<string, string>>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const stageRef = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const lastY = useRef<number | null>(null);
  const wheelLock = useRef(0);
  const indexRef = useRef(start);
  const settling = useRef<0 | 1 | -1>(0);
  const dismissing = useRef(false);
  const dismissTimer = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const slide = slides[index];
  const { session, voteShort } = useSession();

  const playIndex = (nextIndex: number, restart: boolean) => {
    const nodes = stageRef.current?.querySelectorAll(".shorts-slide") ?? [];
    nodes.forEach((node, slideIndex) => {
      const video = node.querySelector("video");
      if (!video) return;
      if (slideIndex === nextIndex) {
        if (restart) video.currentTime = 0;
        if (video.paused) void video.play().catch(() => undefined);
      } else {
        video.pause();
      }
    });
  };

  useEffect(() => {
    playIndex(index, false);
  }, [index]);

  useLayoutEffect(() => {
    if (!instant) return;
    const frame = requestAnimationFrame(() => setInstant(false));
    return () => cancelAnimationFrame(frame);
  }, [instant]);

  const slideHeight = () => stageRef.current?.clientHeight ?? window.innerHeight;

  const settle = (direction: 1 | -1) => {
    if (settling.current) return;
    const next = indexRef.current + direction;
    if (next < 0 || next >= slides.length) {
      setOffset(0);
      return;
    }
    settling.current = direction;
    setDragging(false);
    playIndex(next, true);
    setOffset(direction === 1 ? -slideHeight() : slideHeight());
  };

  const finishSettle = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (event.propertyName !== "transform") return;
    if (dismissing.current) {
      if (event.target !== stageRef.current) return;
      finishDismiss();
      return;
    }
    if (event.target !== event.currentTarget) return;
    const direction = settling.current;
    if (!direction) return;
    settling.current = 0;
    const next = indexRef.current + direction;
    indexRef.current = next;
    setInstant(true);
    setIndex(next);
    setOffset(0);
  };

  const finishDismiss = () => {
    if (!dismissing.current) return;
    dismissing.current = false;
    window.clearTimeout(dismissTimer.current);
    onCloseRef.current();
  };

  const dismissDown = () => {
    if (settling.current || dismissing.current) return;
    dismissing.current = true;
    setDragging(false);
    onDismissStart?.();
    setOffset(slideHeight());
    window.clearTimeout(dismissTimer.current);
    dismissTimer.current = window.setTimeout(finishDismiss, 380);
  };

  const endGesture = (clientY: number, allowTap: boolean) => {
    if (startY.current === null) return;
    const delta = clientY - startY.current;
    startY.current = null;
    lastY.current = null;
    setDragging(false);
    if (Math.abs(delta) < 12) {
      if (allowTap) {
        const video = stageRef.current?.querySelectorAll(".shorts-slide")[indexRef.current]?.querySelector("video");
        if (video) video.muted = !video.muted;
      }
      setOffset(0);
      return;
    }
    if (delta < -64) settle(1);
    else if (delta > 48 && dismissOnSwipeDown && indexRef.current === 0) dismissDown();
    else if (delta > 64) settle(-1);
    else setOffset(0);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      const typing = event.target instanceof HTMLElement && Boolean(event.target.closest("input"));
      if (typing && event.key !== "Escape") return;
      if (event.key === "ArrowUp") settle(1);
      if (event.key === "ArrowDown") {
        if (dismissOnSwipeDown && indexRef.current === 0) dismissDown();
        else settle(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    return () => window.clearTimeout(dismissTimer.current);
  }, []);

  if (!slide) return null;

  const stageShift = dismissOnSwipeDown && index === 0 ? Math.max(0, offset) : 0;
  const trackShift = stageShift ? 0 : offset;
  const label =
    slide.kind === "short" ? slide.short.title : slide.kind === "ask" ? slide.prompt.ask : slide.puzzle.ask;

  return (
    <div
      ref={stageRef}
      className={dismissOnSwipeDown && index === 0 ? "shorts-stage is-dismissable" : "shorts-stage"}
      style={stageShift ? { transform: `translate3d(0, ${stageShift}px, 0)` } : undefined}
      onTransitionEnd={finishSettle}
      role="dialog"
      aria-label={label}
      onScroll={(event) => {
        event.currentTarget.scrollTop = 0;
      }}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("button, input")) return;
        if (settling.current || dismissing.current) return;
        startY.current = event.clientY;
        lastY.current = event.clientY;
        setDragging(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* Synthetic pointer events have no active pointer to capture. */
        }
      }}
      onPointerMove={(event) => {
        if (startY.current === null) return;
        lastY.current = event.clientY;
        setOffset(event.clientY - startY.current);
      }}
      onPointerUp={(event) => {
        endGesture(event.clientY, true);
      }}
      onPointerCancel={() => {
        endGesture(lastY.current ?? startY.current ?? 0, false);
      }}
      onWheel={(event) => {
        const now = Date.now();
        if (now - wheelLock.current < 450) return;
        if (Math.abs(event.deltaY) < 24) return;
        if (dismissing.current || settling.current) return;
        wheelLock.current = now;
        if (event.deltaY < 0 && dismissOnSwipeDown && indexRef.current === 0) {
          dismissDown();
          return;
        }
        settle(event.deltaY > 0 ? 1 : -1);
      }}
    >
      <div
        className={dragging || instant ? "shorts-track is-dragging" : "shorts-track"}
        style={{ transform: `translate3d(0, ${trackShift}px, 0)` }}
        onTransitionEnd={stageShift ? undefined : finishSettle}
      >
        {slides.map((item, itemIndex) => (
          <div
            key={item.key}
            className="shorts-slide"
            style={{ transform: `translate3d(0, ${(itemIndex - index) * 100}%, 0)` }}
          >
            {item.kind === "short" ? (
              <>
                <video src={item.short.src} playsInline loop muted preload="auto" />
                <div className="shorts-votes">
                  <VoteButton
                    vote="up"
                    label={shorts.like}
                    active={session.shortVotes[item.short.id] === "up"}
                    onVote={() => voteShort(item.short.id, "up")}
                  />
                  <VoteButton
                    vote="down"
                    label={shorts.dislike}
                    active={session.shortVotes[item.short.id] === "down"}
                    onVote={() => voteShort(item.short.id, "down")}
                  />
                </div>
                <div className="shorts-copy">
                  <p className="kicker accent">{shorts.kicker}</p>
                  <strong>{item.short.title}</strong>
                  <p>{item.short.line}</p>
                  {itemIndex === 0 ? <p>{shorts.hint}</p> : null}
                </div>
              </>
            ) : item.kind === "ask" ? (
              <AskSlide
                prompt={item.prompt}
                picked={answers[item.key] ?? null}
                onPick={(optionIndex) => {
                  setAnswers((current) =>
                    current[item.key] === undefined ? { ...current, [item.key]: optionIndex } : current,
                  );
                }}
              />
            ) : (
              <CrosswordSlide
                puzzle={item.puzzle}
                active={itemIndex === index}
                filled={fills[item.key] ?? {}}
                checked={Boolean(checked[item.key])}
                onFill={(next) => {
                  setFills((current) => ({ ...current, [item.key]: next }));
                  setChecked((current) => ({ ...current, [item.key]: false }));
                }}
                onCheck={() => setChecked((current) => ({ ...current, [item.key]: true }))}
              />
            )}
          </div>
        ))}
      </div>
      <button className="shorts-close" type="button" onClick={onClose}>
        {shorts.close}
      </button>
    </div>
  );
}

function CrosswordSlide({
  puzzle,
  active,
  filled,
  checked,
  onFill,
  onCheck,
}: {
  puzzle: Crossword;
  active: boolean;
  filled: Record<string, string>;
  checked: boolean;
  onFill: (next: Record<string, string>) => void;
  onCheck: () => void;
}) {
  const layout = crosswordLayout(puzzle);
  const given = givenKeys(puzzle);
  const inputRef = useRef<HTMLInputElement>(null);
  const [cursor, setCursor] = useState<{ row: number; col: number } | null>(null);
  const [dir, setDir] = useState<"across" | "down">("across");
  const playable = layout.answers.flatMap((row, rowIndex) =>
    row.flatMap((letter, colIndex) => (letter ? [{ row: rowIndex, col: colIndex, letter }] : [])),
  );
  const solved = playable.every(
    (cell) => cellLetter(filled, given, layout.answers, cell.row, cell.col) === cell.letter,
  );
  const showMarks = checked || solved;
  const isGiven = (row: number, col: number) => given.has(cellKey(row, col));

  const focusInput = () => {
    inputRef.current?.focus();
  };

  const selectCell = (row: number, col: number) => {
    const crossing = wordsAt(puzzle, row, col);
    if (cursor?.row === row && cursor.col === col && crossing.length > 1) {
      setDir((current) => (current === "across" ? "down" : "across"));
    } else if (!crossing.some((word) => word.dir === dir) && crossing[0]) {
      setDir(crossing[0].dir === "down" ? "down" : "across");
    }
    setCursor({ row, col });
    focusInput();
  };

  const moveAlong = (row: number, col: number, step: number) => {
    const word =
      wordsAt(puzzle, row, col).find((item) => item.dir === dir) ?? wordsAt(puzzle, row, col)[0];
    if (!word) return { row, col };
    const cells = wordCells(word);
    const index = cells.findIndex((cell) => cell.row === row && cell.col === col);
    return cells[Math.max(0, Math.min(cells.length - 1, index + step))] ?? { row, col };
  };

  const nextOpen = (row: number, col: number, step: number) => {
    let current = { row, col };
    for (let i = 0; i < playable.length; i += 1) {
      const next = moveAlong(current.row, current.col, step);
      if (next.row === current.row && next.col === current.col) return current;
      current = next;
      if (!isGiven(current.row, current.col)) return current;
    }
    return current;
  };

  const writeLetter = (letter: string) => {
    if (!cursor || solved) return;
    const target = isGiven(cursor.row, cursor.col) ? nextOpen(cursor.row, cursor.col, 1) : cursor;
    if (isGiven(target.row, target.col)) return;
    const next = { ...filled, [cellKey(target.row, target.col)]: letter };
    onFill(next);
    setCursor(nextOpen(target.row, target.col, 1));
  };

  const eraseLetter = () => {
    if (!cursor || solved) return;
    const key = cellKey(cursor.row, cursor.col);
    if (!isGiven(cursor.row, cursor.col) && filled[key]) {
      const next = { ...filled };
      delete next[key];
      onFill(next);
      return;
    }
    const previous = nextOpen(cursor.row, cursor.col, -1);
    if (isGiven(previous.row, previous.col)) return;
    const prevKey = cellKey(previous.row, previous.col);
    const next = { ...filled };
    delete next[prevKey];
    onFill(next);
    setCursor(previous);
  };

  useEffect(() => {
    if (!active) {
      inputRef.current?.blur();
      return;
    }
    const first = playable.find((cell) => !given.has(cellKey(cell.row, cell.col))) ?? playable[0];
    if (!first) return;
    setCursor((current) => current ?? { row: first.row, col: first.col });
  }, [active, puzzle.id]);

  return (
    <div className="shorts-crossword">
      <p className="kicker accent">{shorts.crossword}</p>
      <strong>{puzzle.ask}</strong>
      <div
        className="shorts-crossword-grid"
        style={{ gridTemplateColumns: `repeat(${puzzle.cols}, 36px)` }}
      >
        {layout.answers.map((row, rowIndex) =>
          row.map((letter, colIndex) => {
            if (!letter) {
              return <span key={cellKey(rowIndex, colIndex)} className="shorts-crossword-cell is-block" />;
            }
            const key = cellKey(rowIndex, colIndex);
            const givenCell = given.has(key);
            const value = cellLetter(filled, given, layout.answers, rowIndex, colIndex);
            const on = cursor?.row === rowIndex && cursor.col === colIndex;
            const mark = showMarks && value ? (value === letter ? " is-right" : " is-wrong") : "";
            return (
              <button
                key={key}
                className={`shorts-crossword-cell${on ? " is-on" : ""}${givenCell ? " is-given" : ""}${mark}`}
                type="button"
                aria-label={`Row ${rowIndex + 1}, column ${colIndex + 1}${givenCell ? `, given ${value}` : ""}`}
                aria-readonly={givenCell || undefined}
                onClick={() => selectCell(rowIndex, colIndex)}
              >
                {layout.numbers[rowIndex][colIndex] ? (
                  <span className="shorts-crossword-num">{layout.numbers[rowIndex][colIndex]}</span>
                ) : null}
                {value}
              </button>
            );
          }),
        )}
      </div>
      <ul className="shorts-crossword-clues">
        {puzzle.words.map((word) => (
          <li key={`${word.num}-${word.dir}`}>
            {word.num} {word.dir === "across" ? "Across" : "Down"}: {word.clue}
          </li>
        ))}
      </ul>
      <button className="shorts-crossword-check" type="button" onClick={onCheck} disabled={solved}>
        {shorts.check}
      </button>
      {solved ? <p className="shorts-prompt-reply">{puzzle.reply}</p> : null}
      <p className="shorts-prompt-skip">{shorts.skip}</p>
      <input
        ref={inputRef}
        className="shorts-crossword-input"
        value=""
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        inputMode="text"
        aria-label="Crossword letter"
        onChange={(event) => {
          const letter = event.target.value.replace(/[^a-zA-Z]/g, "").slice(-1).toUpperCase();
          if (letter) writeLetter(letter);
        }}
        onKeyDown={(event) => {
          if (event.key === "Backspace") {
            event.preventDefault();
            eraseLetter();
          }
        }}
      />
    </div>
  );
}

function AskSlide({
  prompt,
  picked,
  onPick,
}: {
  prompt: Prompt;
  picked: number | null;
  onPick: (optionIndex: number) => void;
}) {
  return (
    <div className="shorts-ask">
      <p className="kicker accent">{prompt.kind === "puzzle" ? shorts.puzzle : shorts.question}</p>
      <strong>{prompt.ask}</strong>
      <div className="shorts-prompt-options">
        {prompt.options.map((option, optionIndex) => (
          <button
            key={option}
            className={
              picked === null
                ? "chip"
                : optionIndex === prompt.answer
                  ? "chip is-right"
                  : picked === optionIndex
                    ? "chip is-wrong"
                    : "chip"
            }
            type="button"
            disabled={picked !== null}
            onClick={() => onPick(optionIndex)}
          >
            {option}
          </button>
        ))}
      </div>
      {picked !== null ? <p className="shorts-prompt-reply">{prompt.reply}</p> : null}
      <p className="shorts-prompt-skip">{shorts.skip}</p>
    </div>
  );
}

function VoteButton({
  vote,
  label,
  active,
  onVote,
}: {
  vote: ShortVote;
  label: string;
  active: boolean;
  onVote: () => void;
}) {
  return (
    <button
      className={active ? "shorts-vote is-on" : "shorts-vote"}
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onVote}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {vote === "up" ? (
          <path d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.3l.9-4.6.1-.5c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6C6.2 8 6 8.5 6 9v10c0 1.1.9 2 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7c.1-.2.2-.5.2-.8v-2z" />
        ) : (
          <path d="M22 3h-4v12h4V3zM2 14c0 1.1.9 2 2 2h6.3l-.9 4.6-.1.5c0 .4.2.8.4 1.1L10.8 23l6.6-6.6c.4-.4.6-.9.6-1.4V5c0-1.1-.9-2-2-2H7c-.8 0-1.5.5-1.8 1.2l-3 7c-.1.2-.2.5-.2.8v2z" />
        )}
      </svg>
    </button>
  );
}
