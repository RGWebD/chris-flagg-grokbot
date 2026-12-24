import type {
  ArchiveSettings,
  Artwork,
  BlobRecord,
  Category,
  InterviewAnswer,
  JournalEntry,
  Letter,
  Trip,
} from "../types";
import { DEFAULT_CATEGORIES } from "../data/categories";
import { SEED_ARTWORKS } from "../data/seedArtworks";
import { SEED_TRIPS } from "../data/seedTrips";

const DB_NAME = "flagg-studio-archive";
const DB_VERSION = 1;

type StoreName =
  | "artworks"
  | "categories"
  | "journals"
  | "trips"
  | "answers"
  | "letters"
  | "blobs"
  | "settings"
  | "meta";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const stores: StoreName[] = [
        "artworks",
        "categories",
        "journals",
        "trips",
        "answers",
        "letters",
        "blobs",
        "settings",
        "meta",
      ];
      for (const name of stores) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: name === "answers" ? "questionId" : name === "settings" || name === "meta" ? "id" : "id" });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, "readonly").objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function put<T>(store: StoreName, value: T): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).put(value);
  await txDone(tx);
}

async function putMany<T>(store: StoreName, values: T[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  const os = tx.objectStore(store);
  for (const value of values) os.put(value);
  await txDone(tx);
}

async function remove(store: StoreName, id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).delete(id);
  await txDone(tx);
}

async function clearStore(store: StoreName): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).clear();
  await txDone(tx);
}

export type StudioSnapshot = {
  artworks: Artwork[];
  categories: Category[];
  journals: JournalEntry[];
  trips: Trip[];
  answers: InterviewAnswer[];
  letters: Letter[];
  settings: ArchiveSettings;
};

const DEFAULT_SETTINGS: ArchiveSettings = {
  passcodeHash: null,
  studioLocked: false,
  lastMode: null,
};

export async function ensureSeeded(): Promise<StudioSnapshot> {
  const db = await openDb();
  const seeded = await new Promise<boolean>((resolve, reject) => {
    const req = db.transaction("meta", "readonly").objectStore("meta").get("seed");
    req.onsuccess = () => resolve(Boolean(req.result));
    req.onerror = () => reject(req.error);
  });

  if (!seeded) {
    await putMany("artworks", SEED_ARTWORKS);
    await putMany(
      "categories",
      DEFAULT_CATEGORIES.filter((c) => c.id !== "all"),
    );
    await putMany("trips", SEED_TRIPS);
    await put("settings", { id: "studio", ...DEFAULT_SETTINGS });
    await put("meta", { id: "seed", version: 1, at: new Date().toISOString() });
  }

  return loadSnapshot();
}

export async function loadSnapshot(): Promise<StudioSnapshot> {
  const [artworks, categories, journals, trips, answers, letters, settingsRows] =
    await Promise.all([
      getAll<Artwork>("artworks"),
      getAll<Category>("categories"),
      getAll<JournalEntry>("journals"),
      getAll<Trip>("trips"),
      getAll<InterviewAnswer>("answers"),
      getAll<Letter>("letters"),
      getAll<ArchiveSettings & { id: string }>("settings"),
    ]);

  const settings = settingsRows[0]
    ? {
        passcodeHash: settingsRows[0].passcodeHash ?? null,
        studioLocked: Boolean(settingsRows[0].studioLocked),
        lastMode: settingsRows[0].lastMode ?? null,
      }
    : DEFAULT_SETTINGS;

  return {
    artworks: artworks.sort((a, b) => (b.date || "").localeCompare(a.date || "")),
    categories: categories.length
      ? categories
      : DEFAULT_CATEGORIES.filter((c) => c.id !== "all"),
    journals: journals.sort((a, b) => b.date.localeCompare(a.date)),
    trips,
    answers,
    letters: letters.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    settings,
  };
}

export async function saveArtwork(artwork: Artwork): Promise<void> {
  await put("artworks", artwork);
}

export async function deleteArtwork(id: string): Promise<void> {
  await remove("artworks", id);
}

export async function saveCategory(category: Category): Promise<void> {
  await put("categories", category);
}

export async function deleteCategory(id: string): Promise<void> {
  await remove("categories", id);
}

export async function saveJournal(entry: JournalEntry): Promise<void> {
  await put("journals", entry);
}

export async function deleteJournal(id: string): Promise<void> {
  await remove("journals", id);
}

export async function saveTrip(trip: Trip): Promise<void> {
  await put("trips", trip);
}

export async function deleteTrip(id: string): Promise<void> {
  await remove("trips", id);
}

export async function saveAnswer(answer: InterviewAnswer): Promise<void> {
  await put("answers", answer);
}

export async function saveLetter(letter: Letter): Promise<void> {
  await put("letters", letter);
}

export async function deleteLetter(id: string): Promise<void> {
  await remove("letters", id);
}

export async function saveSettings(settings: ArchiveSettings): Promise<void> {
  await put("settings", { id: "studio", ...settings });
}

export async function putBlob(record: BlobRecord): Promise<void> {
  await put("blobs", record);
}

export async function getBlob(id: string): Promise<BlobRecord | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction("blobs", "readonly").objectStore("blobs").get(id);
    req.onsuccess = () => resolve(req.result as BlobRecord | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllBlobs(): Promise<BlobRecord[]> {
  return getAll<BlobRecord>("blobs");
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      resolve(result.split(",")[1] || "");
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function exportArchive(): Promise<Blob> {
  const snapshot = await loadSnapshot();
  const blobs = await getAllBlobs();
  const packed = [];
  for (const record of blobs) {
    packed.push({
      id: record.id,
      mime: record.mime,
      name: record.name,
      base64: await blobToBase64(record.blob),
    });
  }
  const payload = {
    app: "chris-flagg-grokbot",
    version: 1,
    exportedAt: new Date().toISOString(),
    snapshot,
    blobs: packed,
  };
  return new Blob([JSON.stringify(payload)], { type: "application/json" });
}

export async function importArchive(file: File): Promise<StudioSnapshot> {
  const text = await file.text();
  const payload = JSON.parse(text) as {
    snapshot: StudioSnapshot;
    blobs?: { id: string; mime: string; name: string; base64: string }[];
  };
  if (!payload?.snapshot?.artworks) {
    throw new Error("This file is not a Flagg Studio archive.");
  }

  const stores: StoreName[] = [
    "artworks",
    "categories",
    "journals",
    "trips",
    "answers",
    "letters",
    "blobs",
    "settings",
  ];
  for (const store of stores) await clearStore(store);

  await putMany("artworks", payload.snapshot.artworks);
  await putMany("categories", payload.snapshot.categories);
  await putMany("journals", payload.snapshot.journals);
  await putMany("trips", payload.snapshot.trips);
  await putMany("answers", payload.snapshot.answers);
  await putMany("letters", payload.snapshot.letters);
  await put("settings", { id: "studio", ...payload.snapshot.settings });
  for (const blob of payload.blobs || []) {
    await putBlob({
      id: blob.id,
      mime: blob.mime,
      name: blob.name,
      blob: base64ToBlob(blob.base64, blob.mime),
    });
  }
  await put("meta", { id: "seed", version: 1, imported: true });
  return loadSnapshot();
}
