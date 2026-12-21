"use client";

import { IconBookmark } from "@/components/Icons";
import { ShortsPlayer, type Short } from "@/components/ShortsPlayer";
import { gifts, library, shorts, ui } from "@/lib/content";
import { useSession } from "@/lib/session";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

type Gift = (typeof gifts.items)[number];
type Shelf = "free" | "included";
type Video = (typeof library.videosItems)[number];
type Pdf = (typeof library.pdfItems)[number];
type Sheet = (typeof library.sheetItems)[number];
type MaterialKind = "short" | "video" | "pdf" | "sheet" | "gift";

function bookmarkId(kind: MaterialKind, id: string) {
  return `${kind}:${id}`;
}

export function LibraryScreen() {
  const { session, toggleBookmark } = useSession();
  const params = useSearchParams();
  const [shelf, setShelf] = useState<Shelf>(params.get("shelf") === "included" ? "included" : "free");
  const [savedOnly, setSavedOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [openShort, setOpenShort] = useState<string | null>(null);
  const [openVideo, setOpenVideo] = useState<string | null>(null);
  const [openPdf, setOpenPdf] = useState<string | null>(null);
  const [openSheet, setOpenSheet] = useState<string | null>(null);
  const owned = session.library
    .map((id) => gifts.items.find((item) => item.id === id))
    .filter((item): item is Gift => Boolean(item));
  const saved = new Set(session.bookmarks);
  const keep = (kind: MaterialKind, id: string) => !savedOnly || saved.has(bookmarkId(kind, id));
  const freeShorts = shorts.items.filter((item) => keep("short", item.id));
  const freeVideos = library.videosItems.filter((item) => keep("video", item.id));
  const freePdfs = library.pdfItems.filter((item) => keep("pdf", item.id));
  const freeSheets = library.sheetItems.filter((item) => keep("sheet", item.id));
  const visibleGifts = owned.filter((item) => keep("gift", item.id));
  const freeEmpty = savedOnly && freeShorts.length + freeVideos.length + freePdfs.length + freeSheets.length === 0;
  const open = owned.find((item) => item.id === openId) ?? null;
  const video = library.videosItems.find((item) => item.id === openVideo) ?? null;
  const pdf = library.pdfItems.find((item) => item.id === openPdf) ?? null;
  const sheet = library.sheetItems.find((item) => item.id === openSheet) ?? null;

  return (
    <section className="view library">
      <header className="topbar">
        <p className="kicker">{gifts.kicker}</p>
        <h1 className="screen-title">{ui.libraryTitle}</h1>
        <div className="library-bar">
          <div className="when library-tabs" role="tablist" aria-label={ui.libraryTitle}>
            <button
              type="button"
              role="tab"
              aria-selected={shelf === "free"}
              className={shelf === "free" ? "on" : ""}
              onClick={() => setShelf("free")}
            >
              {ui.libraryFree}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={shelf === "included"}
              className={shelf === "included" ? "on" : ""}
              onClick={() => setShelf("included")}
            >
              {ui.libraryIncluded}
            </button>
          </div>
          <button
            type="button"
            className={savedOnly ? "library-filter on" : "library-filter"}
            aria-pressed={savedOnly}
            aria-label={ui.libraryBookmarks}
            onClick={() => setSavedOnly((current) => !current)}
          >
            <IconBookmark filled={savedOnly} />
          </button>
        </div>
      </header>
      <div className="scroll pad">
        {shelf === "free" ? (
          freeEmpty ? (
            <p className="library-empty">{ui.libraryBookmarksEmpty}</p>
          ) : (
            <div className="library-free">
              {freeShorts.length > 0 ? (
                <FreeGroup title={library.shorts}>
                  {freeShorts.map((short) => (
                    <ShortClip
                      key={short.id}
                      short={short}
                      saved={saved.has(bookmarkId("short", short.id))}
                      onBookmark={() => toggleBookmark(bookmarkId("short", short.id))}
                      onOpen={() => setOpenShort(short.id)}
                    />
                  ))}
                </FreeGroup>
              ) : null}
              {freeVideos.length > 0 ? (
                <FreeGroup title={library.videos}>
                  {freeVideos.map((item) => (
                    <MediaCard
                      key={item.id}
                      poster={item.poster}
                      kind={library.videos}
                      title={item.title}
                      meta={item.duration}
                      play
                      saved={saved.has(bookmarkId("video", item.id))}
                      onBookmark={() => toggleBookmark(bookmarkId("video", item.id))}
                      onOpen={() => setOpenVideo(item.id)}
                    />
                  ))}
                </FreeGroup>
              ) : null}
              {freePdfs.length > 0 ? (
                <FreeGroup title={library.pdfs}>
                  {freePdfs.map((item) => (
                    <MediaCard
                      key={item.id}
                      poster={item.poster}
                      kind={item.meta}
                      title={item.title}
                      meta={item.meta}
                      saved={saved.has(bookmarkId("pdf", item.id))}
                      onBookmark={() => toggleBookmark(bookmarkId("pdf", item.id))}
                      onOpen={() => setOpenPdf(item.id)}
                    />
                  ))}
                </FreeGroup>
              ) : null}
              {freeSheets.length > 0 ? (
                <FreeGroup title={library.sheets}>
                  {freeSheets.map((item) => (
                    <MediaCard
                      key={item.id}
                      poster={item.poster}
                      kind={item.meta}
                      title={item.title}
                      meta={item.meta}
                      saved={saved.has(bookmarkId("sheet", item.id))}
                      onBookmark={() => toggleBookmark(bookmarkId("sheet", item.id))}
                      onOpen={() => setOpenSheet(item.id)}
                    />
                  ))}
                </FreeGroup>
              ) : null}
            </div>
          )
        ) : owned.length === 0 ? (
          <p className="lede">{gifts.empty}</p>
        ) : visibleGifts.length === 0 ? (
          <p className="library-empty">{ui.libraryBookmarksEmpty}</p>
        ) : (
          <div className="stack">
            {visibleGifts.map((gift) => (
              <ClipCard
                key={gift.id}
                gift={gift}
                saved={saved.has(bookmarkId("gift", gift.id))}
                onBookmark={() => toggleBookmark(bookmarkId("gift", gift.id))}
                onOpen={() => setOpenId(gift.id)}
              />
            ))}
          </div>
        )}
      </div>
      {open ? <ClipPlayer gift={open} onClose={() => setOpenId(null)} /> : null}
      {openShort ? (
        <ShortsPlayer reel={shorts.items as Short[]} startId={openShort} onClose={() => setOpenShort(null)} />
      ) : null}
      {video ? <VideoPlayer video={video} onClose={() => setOpenVideo(null)} /> : null}
      {pdf ? <PdfViewer pdf={pdf} onClose={() => setOpenPdf(null)} /> : null}
      {sheet ? <SheetReader sheet={sheet} onClose={() => setOpenSheet(null)} /> : null}
    </section>
  );
}

function FreeGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="library-group">
      <h2 className="subhead">{title}</h2>
      <div className="stack">{children}</div>
    </section>
  );
}

function BookmarkButton({ saved, onBookmark }: { saved: boolean; onBookmark: () => void }) {
  return (
    <button
      type="button"
      className={saved ? "clip-save on" : "clip-save"}
      aria-pressed={saved}
      aria-label={saved ? ui.libraryBookmarked : ui.libraryBookmark}
      onClick={onBookmark}
    >
      <IconBookmark filled={saved} />
    </button>
  );
}

function ShortClip({
  short,
  saved,
  onBookmark,
  onOpen,
}: {
  short: Short;
  saved: boolean;
  onBookmark: () => void;
  onOpen: () => void;
}) {
  return (
    <div className="clip-wrap">
      <button className="clip" type="button" onClick={onOpen}>
        <video src={short.src} muted playsInline preload="metadata" />
        <span className="clip-veil" />
        <span className="clip-play" aria-hidden="true" />
        <span className="clip-time">{short.duration}</span>
        <span className="clip-copy">
          <span className="kicker accent">{library.shorts}</span>
          <strong>{short.title}</strong>
        </span>
      </button>
      <BookmarkButton saved={saved} onBookmark={onBookmark} />
    </div>
  );
}

function MediaCard({
  poster,
  kind,
  title,
  meta,
  play,
  saved,
  onBookmark,
  onOpen,
}: {
  poster: string;
  kind: string;
  title: string;
  meta: string;
  play?: boolean;
  saved: boolean;
  onBookmark: () => void;
  onOpen: () => void;
}) {
  return (
    <div className="clip-wrap">
      <button className="clip" type="button" onClick={onOpen}>
        <img src={poster} alt="" />
        <span className="clip-veil" />
        {play ? <span className="clip-play" aria-hidden="true" /> : null}
        <span className="clip-time">{meta}</span>
        <span className="clip-copy">
          <span className="kicker accent">{kind}</span>
          <strong>{title}</strong>
        </span>
      </button>
      <BookmarkButton saved={saved} onBookmark={onBookmark} />
    </div>
  );
}

function ClipCard({
  gift,
  saved,
  onBookmark,
  onOpen,
}: {
  gift: Gift;
  saved: boolean;
  onBookmark: () => void;
  onOpen: () => void;
}) {
  return (
    <div className="clip-wrap">
      <button className="clip" type="button" onClick={onOpen}>
        <img src={gift.poster} alt="" />
        <span className="clip-veil" />
        <span className="clip-play" aria-hidden="true" />
        <span className="clip-time">{gift.duration}</span>
        <span className="clip-copy">
          <span className="kicker accent">{gifts.shelf}</span>
          <strong>{gift.title}</strong>
        </span>
      </button>
      <BookmarkButton saved={saved} onBookmark={onBookmark} />
    </div>
  );
}

function ClipPlayer({ gift, onClose }: { gift: Gift; onClose: () => void }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="player">
      <button className="back" type="button" onClick={onClose}>
        {ui.back}
      </button>
      <div className={playing ? "player-stage is-playing" : "player-stage"}>
        <img src={gift.poster} alt="" />
        <span className="clip-veil" />
        {playing ? null : (
          <button className="clip-play player-play" type="button" onClick={() => setPlaying(true)}>
            <span className="sr">{gifts.play}</span>
          </button>
        )}
        <span className="player-bar" aria-hidden="true">
          <span />
        </span>
      </div>
      <p className="kicker accent">{gifts.shelf}</p>
      <h2 className="sheet-title">{gift.title}</h2>
      <p className="gift-source">
        {gift.source} · {gift.duration}
      </p>
      {playing ? <p className="lede">{gift.body}</p> : null}
    </div>
  );
}

function VideoPlayer({ video, onClose }: { video: Video; onClose: () => void }) {
  return (
    <div className="player">
      <button className="back" type="button" onClick={onClose}>
        {ui.back}
      </button>
      <div className="library-video">
        <iframe
          src={video.embed}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
      <p className="kicker accent">{library.videos}</p>
      <h2 className="sheet-title">{video.title}</h2>
      <p className="gift-source">{video.source}</p>
    </div>
  );
}

function PdfViewer({ pdf, onClose }: { pdf: Pdf; onClose: () => void }) {
  return (
    <div className="player library-doc">
      <button className="back" type="button" onClick={onClose}>
        {ui.back}
      </button>
      <p className="kicker accent">{library.pdfs}</p>
      <h2 className="sheet-title">{pdf.title}</h2>
      <iframe className="library-pdf" src={pdf.src} title={pdf.title} />
      <a className="btn ghost" href={pdf.src} target="_blank" rel="noreferrer">
        {library.openPdf}
      </a>
    </div>
  );
}

function SheetReader({ sheet, onClose }: { sheet: Sheet; onClose: () => void }) {
  return (
    <div className="player library-doc">
      <button className="back" type="button" onClick={onClose}>
        {ui.back}
      </button>
      <img className="library-sheet-photo" src={sheet.poster} alt="" />
      <p className="kicker accent">{library.sheets}</p>
      <h2 className="sheet-title">{sheet.title}</h2>
      <p className="lede">{sheet.lead}</p>
      <ol className="library-prompts">
        {sheet.prompts.map((prompt) => (
          <li key={prompt}>{prompt}</li>
        ))}
      </ol>
    </div>
  );
}
