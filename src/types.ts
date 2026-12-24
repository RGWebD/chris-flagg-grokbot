export type StudioMode = "studio" | "family";

export type Artwork = {
  id: string;
  title: string;
  category: string;
  medium: string;
  year: string;
  location: string;
  dimensions: string;
  story: string;
  caption: string;
  featured: boolean;
  award: string;
  src: string;
  thumb: string;
  width: number;
  height: number;
  date: string;
  source: "seed" | "user";
  instagram?: string;
  tags?: string[];
  blobId?: string;
};

export type Category = {
  id: string;
  label: string;
  builtIn?: boolean;
};

export type JournalAttachment = {
  id: string;
  name: string;
  mime: string;
  blobId: string;
  kind: "image" | "audio" | "file";
};

export type JournalEntry = {
  id: string;
  title: string;
  date: string;
  mood: string;
  location: string;
  body: string;
  attachments: JournalAttachment[];
  createdAt: string;
  updatedAt: string;
};

export type Trip = {
  id: string;
  title: string;
  destination: string;
  dates: string;
  companions: string;
  story: string;
  photoIds: string[];
  extraPhotos: JournalAttachment[];
  voiceNotes: JournalAttachment[];
  source: "seed" | "user";
};

export type InterviewAnswer = {
  questionId: string;
  text: string;
  audio?: JournalAttachment;
  photo?: JournalAttachment;
  artworkId?: string;
  updatedAt: string;
};

export type Letter = {
  id: string;
  to: "rebecca" | "jeff" | "both";
  title: string;
  body: string;
  audio?: JournalAttachment;
  photo?: JournalAttachment;
  createdAt: string;
};

export type ArchiveSettings = {
  passcodeHash: string | null;
  studioLocked: boolean;
  lastMode: StudioMode | null;
};

export type BlobRecord = {
  id: string;
  mime: string;
  name: string;
  blob: Blob;
};

export type InterviewQuestion = {
  id: string;
  chapterId: string;
  audience: "all" | "rebecca" | "jeff" | "both";
  prompt: string;
};

export type InterviewChapter = {
  id: string;
  title: string;
  subtitle: string;
};
