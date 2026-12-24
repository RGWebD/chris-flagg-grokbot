import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { FrameStudio } from "./components/FrameStudio";
import { HeroCanvas } from "./components/HeroCanvas";
import { IntroWash, shouldShowIntro } from "./components/IntroWash";
import { ScrollProgress } from "./components/ScrollProgress";
import { VoiceRecorder } from "./components/VoiceRecorder";
import { INTERVIEW_CHAPTERS, INTERVIEW_QUESTIONS } from "./data/interview";
import {
  deleteArtwork,
  deleteCategory,
  deleteJournal,
  deleteLetter,
  deleteTrip,
  ensureSeeded,
  exportArchive,
  importArchive,
  saveAnswer,
  saveArtwork,
  saveCategory,
  saveJournal,
  saveLetter,
  saveSettings,
  saveTrip,
  type StudioSnapshot,
} from "./lib/db";
import { sha256 } from "./lib/hash";
import { formatDate, todayISO, uid } from "./lib/ids";
import { assetUrl, downloadBlob, storeFile, urlForBlob } from "./lib/media";
import type {
  Artwork,
  Category,
  InterviewAnswer,
  JournalAttachment,
  JournalEntry,
  Letter,
  StudioMode,
  Trip,
} from "./types";

type View = "gallery" | "journals" | "trips" | "legacy" | "vault";
type AudienceTab = "all" | "rebecca" | "jeff" | "both" | "letters";

const BIO =
  "Christopher D. “Chris” Flagg, FASLA is a Jacksonville watercolor and pen-and-ink urban sketcher, a Fellow of the American Society of Landscape Architects (2013), and an LSU landscape architecture graduate. For more than forty years he has painted while serving as Design Principal at The Haskell Company, mentoring 60+ designers and leading the weekly Haskell Sketchers. He paints with the First Coast Plein Air Painters and Urban Sketchers Jacksonville, and teaches workshops for the Jacksonville Watercolor Society.";

const AWARDS = [
  "Gold Award, 1st Place, Jacksonville Watercolor Society Spring 2026 — Seen Better Days (also exhibited at Art Ascend NYC)",
  "Silver Award, 2nd Place, Jacksonville Watercolor Society Fall 2026 — Heckscher Shrimpers",
  "2nd Place & People’s Choice, First Coast Plein Air Painters, February 2026",
  "Honorable Mention, Lightner Museum, March 2026",
  "1st Place, Historic Mandarin plein air show, August 2025",
];

export default function App() {
  const [booting, setBooting] = useState(true);
  const [intro, setIntro] = useState(shouldShowIntro);
  const [snap, setSnap] = useState<StudioSnapshot | null>(null);
  const [mode, setMode] = useState<StudioMode | null>(null);
  const [view, setView] = useState<View>("gallery");
  const [unlock, setUnlock] = useState("");
  const [needUnlock, setNeedUnlock] = useState(false);

  const refresh = async () => setSnap(await ensureSeeded());

  useEffect(() => {
    refresh()
      .catch((err) => console.error(err))
      .finally(() => setBooting(false));
  }, []);

  const owner = mode === "studio";

  const enterStudio = async () => {
    if (!snap) return;
    if (snap.settings.studioLocked && snap.settings.passcodeHash) {
      setNeedUnlock(true);
      return;
    }
    setMode("studio");
    await saveSettings({ ...snap.settings, lastMode: "studio" });
    await refresh();
  };

  const tryUnlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!snap?.settings.passcodeHash) return;
    const hash = await sha256(unlock);
    if (hash === snap.settings.passcodeHash) {
      setNeedUnlock(false);
      setUnlock("");
      setMode("studio");
    } else {
      alert("That studio passcode does not match.");
    }
  };

  if (booting || !snap) {
    return <div className="welcome">Opening the studio…</div>;
  }

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      {intro && <IntroWash onDone={() => setIntro(false)} />}
      {!intro && !mode && !needUnlock && (
        <Welcome
          onStudio={enterStudio}
          onFamily={async () => {
            setMode("family");
            await saveSettings({ ...snap.settings, lastMode: "family" });
          }}
        />
      )}
      {needUnlock && (
        <div className="lock-screen">
          <form className="lock-card panel" style={{ padding: 28, width: "min(420px, 100%)" }} onSubmit={tryUnlock}>
            <p className="eyebrow">Studio locked</p>
            <h2>Welcome back, Chris</h2>
            <p>Enter your studio passcode to continue editing the archive.</p>
            <input
              type="password"
              value={unlock}
              onChange={(e) => setUnlock(e.target.value)}
              placeholder="Studio passcode"
              autoFocus
            />
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn" type="submit">
                Unlock studio
              </button>
              <button className="btn ghost" type="button" onClick={() => setNeedUnlock(false)}>
                Back
              </button>
            </div>
          </form>
        </div>
      )}
      {mode && (
        <StudioApp
          snap={snap}
          mode={mode}
          owner={owner}
          view={view}
          setView={setView}
          refresh={refresh}
          onLeave={() => setMode(null)}
        />
      )}
    </>
  );
}

function Welcome({ onStudio, onFamily }: { onStudio: () => void; onFamily: () => void }) {
  return (
    <div className="welcome">
      <div className="welcome-card">
        <img className="portrait" src={assetUrl("assets/art/00-profile-picture-flagggallery.webp")} alt="Christopher D. Flagg" />
        <div>
          <p className="eyebrow">A gift from Reese</p>
          <h1>Welcome, Chris Flagg</h1>
          <p>
            This is your living studio archive — watercolors, sketchbooks, journals, trips, and letters for Rebecca and Jeff.
            Step in as the artist, or open the quieter family keepsake rooms.
          </p>
          <div className="mode-grid">
            <button type="button" className="mode-card" onClick={onStudio}>
              <p className="eyebrow">Owner</p>
              <h3>Chris’s Studio Mode</h3>
              <p>Edit, upload, record, journal, and write the legacy book. One-click entry on this first visit.</p>
            </button>
            <button type="button" className="mode-card" onClick={onFamily}>
              <p className="eyebrow">For Rebecca & Jeff</p>
              <h3>Family Keepsake Mode</h3>
              <p>A serene gallery for reading, listening, and walking through the paintings together.</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StudioApp({
  snap,
  mode,
  owner,
  view,
  setView,
  refresh,
  onLeave,
}: {
  snap: StudioSnapshot;
  mode: StudioMode;
  owner: boolean;
  view: View;
  setView: (v: View) => void;
  refresh: () => Promise<void>;
  onLeave: () => void;
}) {
  const featured = snap.artworks.find((a) => a.id === "29-seen-better-days-tall-ship") || snap.artworks[0];

  return (
    <div className="app-shell">
      <ScrollProgress />
      <header className="topbar">
        <div className="brand">
          <strong>Flagg Studio</strong>
          <span>{mode === "studio" ? "Chris’s Studio Mode" : "Family Keepsake Mode"}</span>
        </div>
        <nav className="nav" aria-label="Studio sections">
          {(
            [
              ["gallery", "Living Gallery"],
              ["journals", "Sketchbook & Journals"],
              ["trips", "Travel Sketchbooks"],
              ["legacy", "For Rebecca & Jeff"],
              ["vault", "Archive Vault"],
            ] as [View, string][]
          ).map(([id, label]) => (
            <button key={id} type="button" className={view === id ? "on" : ""} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
          <button type="button" onClick={onLeave}>
            Switch mode
          </button>
        </nav>
      </header>
      {mode === "family" && (
        <div className="family-banner">Rebecca and Jeff — these rooms are for looking, reading, and hearing your father’s voice.</div>
      )}
      <main id="main">
        {view === "gallery" && (
          <>
            <section className="hero">
              <HeroCanvas />
              <div className="hero-inner">
                <div>
                  <p className="eyebrow">Jacksonville · First Coast · FASLA</p>
                  <h1>The living archive of Christopher D. Flagg</h1>
                  <p>{BIO}</p>
                  <ul className="award-list">
                    {AWARDS.map((award) => (
                      <li key={award}>{award}</li>
                    ))}
                  </ul>
                  <p className="link-row">
                    <a href="https://www.instagram.com/flagggallery/" target="_blank" rel="noreferrer">
                      Instagram @flagggallery
                    </a>
                    <a href="https://www.youtube.com/@flaggstudio" target="_blank" rel="noreferrer">
                      YouTube @flaggstudio
                    </a>
                    <a href="https://www.blurb.com/b/12787473-flagg-watercolors-and-sketches" target="_blank" rel="noreferrer">
                      FLAGG Watercolors and Sketches
                    </a>
                  </p>
                </div>
                <figure className="hero-art">
                  <ResolvedImage artwork={featured} full />
                  <figcaption className="muted">{featured.title}</figcaption>
                </figure>
              </div>
            </section>
            <GalleryView snap={snap} owner={owner} refresh={refresh} />
          </>
        )}
        {view === "journals" && <JournalsView snap={snap} owner={owner} refresh={refresh} />}
        {view === "trips" && <TripsView snap={snap} owner={owner} refresh={refresh} />}
        {view === "legacy" && <LegacyView snap={snap} owner={owner} refresh={refresh} />}
        {view === "vault" && <VaultView snap={snap} owner={owner} refresh={refresh} />}
      </main>
      <footer className="footer">
        Flagg Studio · Christopher D. Flagg, FASLA · A timeless family archive
      </footer>
    </div>
  );
}

function ResolvedImage({ artwork, full = false }: { artwork: Artwork; full?: boolean }) {
  const [src, setSrc] = useState(assetUrl(full ? artwork.src : artwork.thumb || artwork.src));
  useEffect(() => {
    let alive = true;
    if (artwork.blobId) {
      urlForBlob(artwork.blobId).then((url) => {
        if (alive && url) setSrc(url);
      });
    } else {
      setSrc(assetUrl(full ? artwork.src : artwork.thumb || artwork.src));
    }
    return () => {
      alive = false;
    };
  }, [artwork, full]);
  return <img src={src} alt={artwork.title} width={artwork.width} height={artwork.height} />;
}

function useArtworkSrc(artwork: Artwork | null, full = true) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!artwork) return;
    if (artwork.blobId) urlForBlob(artwork.blobId).then(setSrc);
    else setSrc(assetUrl(full ? artwork.src : artwork.thumb));
  }, [artwork, full]);
  return src;
}

function GalleryView({
  snap,
  owner,
  refresh,
}: {
  snap: StudioSnapshot;
  owner: boolean;
  refresh: () => Promise<void>;
}) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [medium, setMedium] = useState("all");
  const [active, setActive] = useState<Artwork | null>(null);
  const [framing, setFraming] = useState<Artwork | null>(null);
  const [editing, setEditing] = useState<Artwork | "new" | null>(null);
  const [newCat, setNewCat] = useState("");

  const preferred = ["artwork", "photos", "studio", "family", "awards"];
  const categories: Category[] = [
    { id: "all", label: "All Pieces", builtIn: true },
    ...[...snap.categories].sort((a, b) => {
      const ai = preferred.indexOf(a.id);
      const bi = preferred.indexOf(b.id);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    }),
  ];
  const media = ["all", ...Array.from(new Set(snap.artworks.map((a) => a.medium).filter(Boolean)))];

  const items = [...snap.artworks]
    .sort((a, b) => Number(b.featured) - Number(a.featured) || (b.date || "").localeCompare(a.date || ""))
    .filter((art) => {
    const inCat =
      category === "all" ||
      art.category === category ||
      (category === "awards" && (Boolean(art.award) || art.tags?.includes("awards"))) ||
      (category === "family" && (art.category === "family" || art.category === "trips"));
    const inMedium = medium === "all" || art.medium === medium;
    const hay = `${art.title} ${art.story} ${art.location} ${art.medium} ${art.year}`.toLowerCase();
    return inCat && inMedium && hay.includes(query.toLowerCase());
  });

  const frameSrc = useArtworkSrc(framing, true);

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <p className="eyebrow">Artwork & Photos</p>
          <h2>Living Gallery</h2>
        </div>
        {owner && (
          <button type="button" className="btn" onClick={() => setEditing("new")}>
            Upload / add piece
          </button>
        )}
      </div>
      <div className="toolbar">
        {categories.map((c) => (
          <button key={c.id} type="button" className={`pill ${category === c.id ? "on" : ""}`} onClick={() => setCategory(c.id)}>
            {c.label}
          </button>
        ))}
        {owner && (
          <form
            className="row"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newCat.trim()) return;
              await saveCategory({ id: uid("cat"), label: newCat.trim() });
              setNewCat("");
              await refresh();
            }}
          >
            <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="+ New Category" />
            <button className="btn ghost" type="submit">
              Add
            </button>
          </form>
        )}
      </div>
      {owner && (
        <div className="toolbar">
          {snap.categories
            .filter((c) => !c.builtIn)
            .map((c) => (
              <span key={c.id} className="row">
                <button
                  type="button"
                  className="text-btn"
                  onClick={async () => {
                    const label = prompt("Rename category", c.label);
                    if (label) {
                      await saveCategory({ ...c, label });
                      await refresh();
                    }
                  }}
                >
                  Rename {c.label}
                </button>
                <button
                  type="button"
                  className="text-btn"
                  onClick={async () => {
                    await deleteCategory(c.id);
                    await refresh();
                  }}
                >
                  Remove
                </button>
              </span>
            ))}
        </div>
      )}
      <div className="toolbar">
        <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, place, story…" />
        <select value={medium} onChange={(e) => setMedium(e.target.value)}>
          {media.map((m) => (
            <option key={m} value={m}>
              {m === "all" ? "All media" : m}
            </option>
          ))}
        </select>
      </div>
      <div className="gallery">
        {items.map((art) => (
          <button key={art.id} type="button" className="tile" onClick={() => setActive(art)} aria-label={art.title}>
            <div className="tile-frame">
              <ResolvedImage artwork={art} />
            </div>
          </button>
        ))}
      </div>
      {active && (
        <div className="lightbox" onClick={() => setActive(null)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-grid">
              <ResolvedImage artwork={active} full />
              <div>
                <p className="eyebrow">{active.medium}</p>
                <h2>{active.title}</h2>
                <div className="meta-list muted">
                  {active.year && <div>Year: {active.year}</div>}
                  {active.location && <div>Place: {active.location}</div>}
                  {active.dimensions && <div>Size: {active.dimensions}</div>}
                  {active.award && <div>Honor: {active.award}</div>}
                </div>
                <p>{active.story}</p>
                <div className="row wrap">
                  <button type="button" className="btn" onClick={() => setFraming(active)}>
                    Frame in Studio
                  </button>
                  {owner && (
                    <>
                      <button type="button" className="btn ghost" onClick={() => setEditing(active)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn danger"
                        onClick={async () => {
                          if (confirm("Remove this piece from the archive?")) {
                            await deleteArtwork(active.id);
                            setActive(null);
                            await refresh();
                          }
                        }}
                      >
                        Delete
                      </button>
                    </>
                  )}
                  <button type="button" className="text-btn" onClick={() => setActive(null)}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {framing && frameSrc && <FrameStudio src={frameSrc} title={framing.title} onClose={() => setFraming(null)} />}
      {editing && (
        <ArtworkEditor
          artwork={editing === "new" ? null : editing}
          categories={snap.categories}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            setActive(null);
            await refresh();
          }}
        />
      )}
    </section>
  );
}

function ArtworkEditor({
  artwork,
  categories,
  onClose,
  onSaved,
}: {
  artwork: Artwork | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [title, setTitle] = useState(artwork?.title || "");
  const [category, setCategory] = useState(artwork?.category || "artwork");
  const [medium, setMedium] = useState(artwork?.medium || "Watercolor");
  const [year, setYear] = useState(artwork?.year || String(new Date().getFullYear()));
  const [location, setLocation] = useState(artwork?.location || "");
  const [dimensions, setDimensions] = useState(artwork?.dimensions || "");
  const [story, setStory] = useState(artwork?.story || "");
  const [featured, setFeatured] = useState(artwork?.featured || false);
  const [files, setFiles] = useState<File[]>([]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (artwork && !files.length) {
      await saveArtwork({ ...artwork, title, category, medium, year, location, dimensions, story, caption: story, featured });
    } else {
      const chosen = files.length ? files : [];
      if (!artwork && !chosen.length) {
        alert("Please choose at least one image.");
        return;
      }
      for (const file of chosen) {
        const stored = await storeFile(file, file.name, file.type);
        const url = await urlForBlob(stored.blobId);
        await saveArtwork({
          id: uid("art"),
          title: title || file.name.replace(/\.[^.]+$/, ""),
          category,
          medium,
          year,
          location,
          dimensions,
          story,
          caption: story,
          featured,
          award: "",
          src: url,
          thumb: url,
          width: 1200,
          height: 900,
          date: todayISO(),
          source: "user",
          blobId: stored.blobId,
        });
      }
      if (artwork && chosen.length) {
        await saveArtwork({ ...artwork, title, category, medium, year, location, dimensions, story, caption: story, featured });
      }
    }
    await onSaved();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal form" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <h2>{artwork ? "Edit piece" : "Add to the gallery"}</h2>
        {!artwork && (
          <label className="drop">
            Drop or choose images
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
            />
          </label>
        )}
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required={Boolean(artwork)} />
        </label>
        <label>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Medium
          <input value={medium} onChange={(e) => setMedium(e.target.value)} />
        </label>
        <label>
          Year
          <input value={year} onChange={(e) => setYear(e.target.value)} />
        </label>
        <label>
          Location
          <input value={location} onChange={(e) => setLocation(e.target.value)} />
        </label>
        <label>
          Dimensions
          <input value={dimensions} onChange={(e) => setDimensions(e.target.value)} />
        </label>
        <label>
          Story / notes
          <textarea value={story} onChange={(e) => setStory(e.target.value)} />
        </label>
        <label className="row">
          <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
          Featured
        </label>
        <div className="row">
          <button className="btn" type="submit">
            Save
          </button>
          <button className="btn ghost" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function JournalsView({ snap, owner, refresh }: { snap: StudioSnapshot; owner: boolean; refresh: () => Promise<void> }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<JournalEntry | "new" | null>(null);
  const items = snap.journals.filter((j) => `${j.title} ${j.body} ${j.location} ${j.mood}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <p className="eyebrow">Sketchbook & Journals</p>
          <h2>Personal journals</h2>
        </div>
        {owner && (
          <button type="button" className="btn" onClick={() => setEditing("new")}>
            New journal entry
          </button>
        )}
      </div>
      <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search journals…" />
      <div className="cards" style={{ marginTop: 16 }}>
        {items.map((entry) => (
          <article key={entry.id} className="card">
            <p className="eyebrow">
              {formatDate(entry.date)} {entry.location ? `· ${entry.location}` : ""} {entry.mood ? `· ${entry.mood}` : ""}
            </p>
            <h3>{entry.title}</h3>
            <p>{entry.body}</p>
            <AttachmentList attachments={entry.attachments} />
            {owner && (
              <div className="row">
                <button type="button" className="btn ghost" onClick={() => setEditing(entry)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn danger"
                  onClick={async () => {
                    await deleteJournal(entry.id);
                    await refresh();
                  }}
                >
                  Delete
                </button>
              </div>
            )}
          </article>
        ))}
        {!items.length && <p className="muted">No journal pages yet. The sketchbook is ready when you are.</p>}
      </div>
      {editing && (
        <JournalEditor
          entry={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await refresh();
          }}
        />
      )}
    </section>
  );
}

function JournalEditor({
  entry,
  onClose,
  onSaved,
}: {
  entry: JournalEntry | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [title, setTitle] = useState(entry?.title || "");
  const [date, setDate] = useState(entry?.date || todayISO());
  const [mood, setMood] = useState(entry?.mood || "");
  const [location, setLocation] = useState(entry?.location || "");
  const [body, setBody] = useState(entry?.body || "");
  const [attachments, setAttachments] = useState<JournalAttachment[]>(entry?.attachments || []);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const next = [...attachments];
    for (const file of Array.from(files)) next.push(await storeFile(file, file.name, file.type));
    setAttachments(next);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal form"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          const now = new Date().toISOString();
          await saveJournal({
            id: entry?.id || uid("journal"),
            title,
            date,
            mood,
            location,
            body,
            attachments,
            createdAt: entry?.createdAt || now,
            updatedAt: now,
          });
          await onSaved();
        }}
      >
        <h2>{entry ? "Edit journal" : "New journal page"}</h2>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Mood
          <input value={mood} onChange={(e) => setMood(e.target.value)} />
        </label>
        <label>
          Location
          <input value={location} onChange={(e) => setLocation(e.target.value)} />
        </label>
        <label>
          Journal
          <textarea value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <label className="drop">
          Drop images, scans, PDFs, or documents
          <input type="file" multiple onChange={(e) => addFiles(e.target.files)} />
        </label>
        <VoiceRecorder
          onRecorded={async (blob) => {
            const stored = await storeFile(blob, `voice-${Date.now()}.webm`, blob.type);
            setAttachments((prev) => [...prev, stored]);
          }}
        />
        <AttachmentList attachments={attachments} />
        <div className="row">
          <button className="btn" type="submit">
            Save page
          </button>
          <button className="btn ghost" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function AttachmentList({ attachments }: { attachments: JournalAttachment[] }) {
  return (
    <div className="cards">
      {attachments.map((att) => (
        <AttachmentItem key={att.id} attachment={att} />
      ))}
    </div>
  );
}

function AttachmentItem({ attachment }: { attachment: JournalAttachment }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    urlForBlob(attachment.blobId).then(setUrl);
  }, [attachment.blobId]);
  if (!url) return null;
  if (attachment.kind === "image") return <img src={url} alt={attachment.name} />;
  if (attachment.kind === "audio") return <audio controls src={url} />;
  return (
    <a href={url} download={attachment.name}>
      {attachment.name}
    </a>
  );
}

function TripsView({ snap, owner, refresh }: { snap: StudioSnapshot; owner: boolean; refresh: () => Promise<void> }) {
  const [editing, setEditing] = useState<Trip | "new" | null>(null);
  const artById = useMemo(() => Object.fromEntries(snap.artworks.map((a) => [a.id, a])), [snap.artworks]);

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <p className="eyebrow">Travel Sketchbooks & Trips</p>
          <h2>Family trips</h2>
        </div>
        {owner && (
          <button type="button" className="btn" onClick={() => setEditing("new")}>
            + New Family Trip
          </button>
        )}
      </div>
      <div className="cards">
        {snap.trips.map((trip) => (
          <article key={trip.id} className="card">
            <p className="eyebrow">
              {trip.destination} · {trip.dates}
            </p>
            <h3>{trip.title}</h3>
            <p className="muted">{trip.companions}</p>
            <p>{trip.story}</p>
            <div className="trip-photos">
              {trip.photoIds.map((id) => artById[id] && <ResolvedImage key={id} artwork={artById[id]} />)}
            </div>
            <AttachmentList attachments={[...trip.extraPhotos, ...trip.voiceNotes]} />
            {owner && (
              <div className="row">
                <button type="button" className="btn ghost" onClick={() => setEditing(trip)}>
                  Edit trip
                </button>
                {trip.source === "user" && (
                  <button
                    type="button"
                    className="btn danger"
                    onClick={async () => {
                      await deleteTrip(trip.id);
                      await refresh();
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
      {editing && (
        <TripEditor
          trip={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await refresh();
          }}
        />
      )}
    </section>
  );
}

function TripEditor({ trip, onClose, onSaved }: { trip: Trip | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [title, setTitle] = useState(trip?.title || "");
  const [destination, setDestination] = useState(trip?.destination || "");
  const [dates, setDates] = useState(trip?.dates || "");
  const [companions, setCompanions] = useState(trip?.companions || "");
  const [story, setStory] = useState(trip?.story || "");
  const [extraPhotos, setExtraPhotos] = useState<JournalAttachment[]>(trip?.extraPhotos || []);
  const [voiceNotes, setVoiceNotes] = useState<JournalAttachment[]>(trip?.voiceNotes || []);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal form"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          await saveTrip({
            id: trip?.id || uid("trip"),
            title,
            destination,
            dates,
            companions,
            story,
            photoIds: trip?.photoIds || [],
            extraPhotos,
            voiceNotes,
            source: trip?.source || "user",
          });
          await onSaved();
        }}
      >
        <h2>{trip ? "Edit trip" : "New family trip"}</h2>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Destination
          <input value={destination} onChange={(e) => setDestination(e.target.value)} />
        </label>
        <label>
          Dates
          <input value={dates} onChange={(e) => setDates(e.target.value)} />
        </label>
        <label>
          Companions
          <input value={companions} onChange={(e) => setCompanions(e.target.value)} />
        </label>
        <label>
          Trip story
          <textarea value={story} onChange={(e) => setStory(e.target.value)} />
        </label>
        <label className="drop">
          Upload trip photos
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={async (e) => {
              const next = [...extraPhotos];
              for (const file of Array.from(e.target.files || [])) next.push(await storeFile(file, file.name, file.type));
              setExtraPhotos(next);
            }}
          />
        </label>
        <VoiceRecorder
          label="Trip voice note"
          onRecorded={async (blob) => {
            const stored = await storeFile(blob, `trip-voice-${Date.now()}.webm`, blob.type);
            setVoiceNotes((prev) => [...prev, stored]);
          }}
        />
        <div className="row">
          <button className="btn" type="submit">
            Save trip
          </button>
          <button className="btn ghost" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function LegacyView({ snap, owner, refresh }: { snap: StudioSnapshot; owner: boolean; refresh: () => Promise<void> }) {
  const [tab, setTab] = useState<AudienceTab>("all");
  const answers = Object.fromEntries(snap.answers.map((a) => [a.questionId, a]));

  const visible = INTERVIEW_QUESTIONS.filter((q) => {
    if (tab === "all") return true;
    if (tab === "letters") return false;
    if (tab === "rebecca") return q.audience === "rebecca" || q.audience === "all" || q.audience === "both";
    if (tab === "jeff") return q.audience === "jeff" || q.audience === "all" || q.audience === "both";
    return q.audience === "both" || q.audience === "all";
  });

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <p className="eyebrow">Legacy Interview Book & Letters</p>
          <h2>For Rebecca & Jeff</h2>
        </div>
        <button type="button" className="btn no-print" onClick={() => window.print()}>
          Print Keepsake Book
        </button>
      </div>
      <p>
        A keepsake interview, written so Rebecca and Jeff can hear their father’s story in his own words — typed, spoken, or painted beside the answer.
      </p>
      <div className="tabs no-print">
        {(
          [
            ["all", "All Prompts"],
            ["rebecca", "For Rebecca"],
            ["jeff", "For Jeff"],
            ["both", "For Both of You"],
            ["letters", "Letters & Voice Capsules"],
          ] as [AudienceTab, string][]
        ).map(([id, label]) => (
          <button key={id} type="button" className={`pill ${tab === id ? "on" : ""}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab !== "letters" && (
        <>
          <div className="cards" style={{ marginBottom: 18 }}>
            {INTERVIEW_CHAPTERS.map((chapter) => {
              const qs = INTERVIEW_QUESTIONS.filter((q) => q.chapterId === chapter.id);
              const done = qs.filter((q) => answers[q.id]?.text || answers[q.id]?.audio).length;
              return (
                <div key={chapter.id} className="card">
                  <strong>{chapter.title}</strong>
                  <div className="progress-track">
                    <span style={{ width: `${(done / qs.length) * 100}%` }} />
                  </div>
                  <p className="muted">
                    {done} of {qs.length} answered
                  </p>
                </div>
              );
            })}
          </div>
          {INTERVIEW_CHAPTERS.map((chapter) => {
            const qs = visible.filter((q) => q.chapterId === chapter.id);
            if (!qs.length) return null;
            return (
              <div key={chapter.id} className="chapter">
                <h3>{chapter.title}</h3>
                <p className="muted">{chapter.subtitle}</p>
                {qs.map((q) => (
                  <QuestionCard
                    key={q.id}
                    questionId={q.id}
                    prompt={q.prompt}
                    audience={q.audience}
                    answer={answers[q.id]}
                    owner={owner}
                    artworks={snap.artworks}
                    onSave={async (answer) => {
                      await saveAnswer(answer);
                      await refresh();
                    }}
                  />
                ))}
              </div>
            );
          })}
        </>
      )}
      {tab === "letters" && <LettersPanel letters={snap.letters} owner={owner} refresh={refresh} />}
      <div className="print-book">
        <h1>For Rebecca & Jeff</h1>
        <p>The living interview book of Christopher D. Flagg</p>
      </div>
    </section>
  );
}

function QuestionCard({
  questionId,
  prompt,
  audience,
  answer,
  owner,
  artworks,
  onSave,
}: {
  questionId: string;
  prompt: string;
  audience: string;
  answer?: InterviewAnswer;
  owner: boolean;
  artworks: Artwork[];
  onSave: (answer: InterviewAnswer) => Promise<void>;
}) {
  const [text, setText] = useState(answer?.text || "");
  const [audio, setAudio] = useState(answer?.audio);
  const [photo, setPhoto] = useState(answer?.photo);
  const [artworkId, setArtworkId] = useState(answer?.artworkId || "");

  useEffect(() => {
    setText(answer?.text || "");
    setAudio(answer?.audio);
    setPhoto(answer?.photo);
    setArtworkId(answer?.artworkId || "");
  }, [answer]);

  return (
    <article className="question">
      <p className="eyebrow">{audience === "all" ? "For the family" : audience}</p>
      <h4>{prompt}</h4>
      {owner ? (
        <>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your answer…" />
          <VoiceRecorder
            label="Answer in your own voice"
            onRecorded={async (blob) => {
              setAudio(await storeFile(blob, `answer-${Date.now()}.webm`, blob.type));
            }}
          />
          <label className="drop">
            Attach a photo or painting
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) setPhoto(await storeFile(file, file.name, file.type));
              }}
            />
          </label>
          <label>
            Or choose from the gallery
            <select value={artworkId} onChange={(e) => setArtworkId(e.target.value)}>
              <option value="">None</option>
              {artworks.slice(0, 59).map((art) => (
                <option key={art.id} value={art.id}>
                  {art.title}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn"
            onClick={() =>
              onSave({
                questionId,
                text,
                audio,
                photo,
                artworkId,
                updatedAt: new Date().toISOString(),
              })
            }
          >
            Save answer
          </button>
        </>
      ) : (
        <>
          <p>{answer?.text || "This page is waiting for a story."}</p>
          {answer?.audio && <AttachmentItem attachment={answer.audio} />}
          {answer?.photo && <AttachmentItem attachment={answer.photo} />}
        </>
      )}
      {artworkId && artworks.find((a) => a.id === artworkId) && (
        <ResolvedImage artwork={artworks.find((a) => a.id === artworkId)!} />
      )}
    </article>
  );
}

function LettersPanel({ letters, owner, refresh }: { letters: Letter[]; owner: boolean; refresh: () => Promise<void> }) {
  const [to, setTo] = useState<Letter["to"]>("both");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audio, setAudio] = useState<JournalAttachment | undefined>();
  const [photo, setPhoto] = useState<JournalAttachment | undefined>();

  return (
    <div className="cards">
      {owner && (
        <form
          className="card form"
          onSubmit={async (e) => {
            e.preventDefault();
            await saveLetter({
              id: uid("letter"),
              to,
              title,
              body,
              audio,
              photo,
              createdAt: new Date().toISOString(),
            });
            setTitle("");
            setBody("");
            setAudio(undefined);
            setPhoto(undefined);
            await refresh();
          }}
        >
          <h3>Letters & Voice Capsules</h3>
          <label>
            Addressed to
            <select value={to} onChange={(e) => setTo(e.target.value as Letter["to"])}>
              <option value="rebecca">Rebecca</option>
              <option value="jeff">Jeff</option>
              <option value="both">Both of you</option>
            </select>
          </label>
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label>
            Letter
            <textarea value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <VoiceRecorder
            label="Voice capsule"
            onRecorded={async (blob) => setAudio(await storeFile(blob, `letter-${Date.now()}.webm`, blob.type))}
          />
          <label className="drop">
            Attach a photo
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) setPhoto(await storeFile(file, file.name, file.type));
              }}
            />
          </label>
          <button className="btn" type="submit">
            Seal this letter
          </button>
        </form>
      )}
      {letters.map((letter) => (
        <article key={letter.id} className="card">
          <p className="eyebrow">For {letter.to === "both" ? "Rebecca & Jeff" : letter.to}</p>
          <h3>{letter.title}</h3>
          <p>{letter.body}</p>
          {letter.audio && <AttachmentItem attachment={letter.audio} />}
          {letter.photo && <AttachmentItem attachment={letter.photo} />}
          {owner && (
            <button
              type="button"
              className="btn danger"
              onClick={async () => {
                await deleteLetter(letter.id);
                await refresh();
              }}
            >
              Delete letter
            </button>
          )}
        </article>
      ))}
    </div>
  );
}

function VaultView({ snap, owner, refresh }: { snap: StudioSnapshot; owner: boolean; refresh: () => Promise<void> }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pass, setPass] = useState("");
  const [status, setStatus] = useState("");

  return (
    <section className="section">
      <p className="eyebrow">Export / Import / Studio Passcode</p>
      <h2>Archive vault</h2>
      <p>Everything you add lives in this browser’s IndexedDB. Export a full backup whenever you want a copy you can keep or carry to another computer.</p>
      <div className="row wrap">
        <button
          type="button"
          className="btn"
          onClick={async () => {
            const blob = await exportArchive();
            downloadBlob(blob, `flagg-studio-archive-${todayISO()}.json`);
            setStatus("Archive exported.");
          }}
        >
          Export Full Archive
        </button>
        {owner && (
          <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>
            Import Archive Backup
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            await importArchive(file);
            await refresh();
            setStatus("Archive imported.");
          }}
        />
      </div>
      {owner && (
        <form
          className="card form"
          style={{ marginTop: 18 }}
          onSubmit={async (e) => {
            e.preventDefault();
            const passcodeHash = pass ? await sha256(pass) : snap.settings.passcodeHash;
            await saveSettings({ ...snap.settings, passcodeHash, studioLocked: Boolean(passcodeHash) });
            localStorage.setItem("flagg-studio-passcode-hash", passcodeHash || "");
            setPass("");
            await refresh();
            setStatus(pass ? "Studio passcode saved and studio locked." : "Passcode unchanged.");
          }}
        >
          <h3>Studio passcode</h3>
          <p className="muted">Stored as a SHA-256 hash. Leave blank to keep the current passcode. You can still enter with one click until you lock the studio.</p>
          <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="New studio passcode" />
          <div className="row wrap">
            <button className="btn" type="submit">
              Save & lock studio
            </button>
            <button
              className="btn ghost"
              type="button"
              onClick={async () => {
                await saveSettings({ ...snap.settings, studioLocked: false });
                await refresh();
                setStatus("Studio unlocked for one-click entry.");
              }}
            >
              Unlock one-click entry
            </button>
            <button
              className="btn ghost"
              type="button"
              onClick={async () => {
                await saveSettings({ passcodeHash: null, studioLocked: false, lastMode: snap.settings.lastMode });
                localStorage.removeItem("flagg-studio-passcode-hash");
                await refresh();
                setStatus("Passcode cleared.");
              }}
            >
              Clear passcode
            </button>
          </div>
        </form>
      )}
      {status && <p>{status}</p>}
      <p className="muted">
        {snap.artworks.length} pieces · {snap.journals.length} journals · {snap.trips.length} trips · {snap.answers.length} interview answers · {snap.letters.length} letters
      </p>
    </section>
  );
}
