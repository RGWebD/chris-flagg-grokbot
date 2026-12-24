import type { InterviewChapter, InterviewQuestion } from "../types";

export const INTERVIEW_CHAPTERS: InterviewChapter[] = [
  {
    id: "childhood",
    title: "Childhood & Growing Up",
    subtitle: "The rooms, rivers, and first marks that made you who you are.",
  },
  {
    id: "artist",
    title: "Becoming an Artist & Landscape Architect",
    subtitle: "LSU, Haskell, forty years of watercolor, and learning to see.",
  },
  {
    id: "family",
    title: "Love, Family & Home",
    subtitle: "The people who made a life around the drawing table.",
  },
  {
    id: "raising",
    title: "Raising Rebecca & Jeff",
    subtitle: "Stories meant for your daughter, your son, and the two of them together.",
  },
  {
    id: "wisdom",
    title: "Wisdom, Creativity & Life Lessons",
    subtitle: "What the brush, the studio, and the years have taught you.",
  },
  {
    id: "future",
    title: "Notes & Wishes for the Future",
    subtitle: "What you hope they carry forward.",
  },
];

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  { id: "c1-1", chapterId: "childhood", audience: "all", prompt: "Where did you grow up, and what did a typical Saturday look like when you were a boy?" },
  { id: "c1-2", chapterId: "childhood", audience: "all", prompt: "What is the first drawing or painting you remember making, and who noticed it?" },
  { id: "c1-3", chapterId: "childhood", audience: "all", prompt: "Your father was principal violist of the New Orleans Symphony. How did music live in the house, and how did it shape the way you listen to a place?" },
  { id: "c1-4", chapterId: "childhood", audience: "all", prompt: "Which teacher, relative, or neighbor first treated you as someone who could make things?" },
  { id: "c1-5", chapterId: "childhood", audience: "all", prompt: "What landscape from childhood still appears, uninvited, in your watercolors?" },
  { id: "c1-6", chapterId: "childhood", audience: "all", prompt: "What were you afraid of as a child, and what helped you through it?" },
  { id: "c1-7", chapterId: "childhood", audience: "all", prompt: "If you could sit on the porch with your younger self for an hour, what would you tell him about becoming an artist?" },

  { id: "c2-1", chapterId: "artist", audience: "all", prompt: "Why landscape architecture, and what did LSU give you that a painting studio alone could not?" },
  { id: "c2-2", chapterId: "artist", audience: "all", prompt: "Who was James Turner to you, and what did he teach you about drawing as a way of thinking?" },
  { id: "c2-3", chapterId: "artist", audience: "all", prompt: "What does it mean to you to be a Fellow of the American Society of Landscape Architects?" },
  { id: "c2-4", chapterId: "artist", audience: "all", prompt: "You have mentored more than sixty designers at Haskell and led the weekly Haskell Sketchers. What do you hope those lunch-hour sketches leave behind?" },
  { id: "c2-5", chapterId: "artist", audience: "all", prompt: "When did watercolor stop being a study tool and become a language of its own?" },
  { id: "c2-6", chapterId: "artist", audience: "all", prompt: "You often say we should express rather than render. When did you learn to stay loose?" },
  { id: "c2-7", chapterId: "artist", audience: "all", prompt: "What does a 300-pound cold-press sheet feel like under your hand at the start of a painting?" },
  { id: "c2-8", chapterId: "artist", audience: "all", prompt: "Tell the story of Seen Better Days — the Gold Award, Art Ascend in New York, and why that weathered ship stayed with you." },
  { id: "c2-9", chapterId: "artist", audience: "all", prompt: "Mayport’s shrimp boats keep calling you back. What do you see in that working waterfront that others might miss?" },

  { id: "c3-1", chapterId: "family", audience: "all", prompt: "How did you meet the person who became home for you, and what did you notice first?" },
  { id: "c3-2", chapterId: "family", audience: "all", prompt: "What does a good ordinary evening at home look like in the Flagg house?" },
  { id: "c3-3", chapterId: "family", audience: "all", prompt: "Which family trip changed the way you see a place — Venice, Mystic, Louisiana, or somewhere quieter?" },
  { id: "c3-4", chapterId: "family", audience: "all", prompt: "You painted St. Patrick’s in Oneida, the old family church of your in-laws. What did that stone church hold for you?" },
  { id: "c3-5", chapterId: "family", audience: "all", prompt: "What traditions — meals, holidays, Sunday habits — do you hope stay in the family?" },
  { id: "c3-6", chapterId: "family", audience: "all", prompt: "When work and painting both asked for everything, how did you protect time for the people you love?" },
  { id: "c3-7", chapterId: "family", audience: "all", prompt: "What is a story about our family that almost no one outside the house knows?" },

  { id: "c4-1", chapterId: "raising", audience: "both", prompt: "What do you remember about the day Rebecca was born, and the day Jeff was born?" },
  { id: "c4-2", chapterId: "raising", audience: "rebecca", prompt: "Rebecca, what was it like watching you become a lover of Native American history, and why did a Sitting Bull portrait feel like the right gift?" },
  { id: "c4-3", chapterId: "raising", audience: "jeff", prompt: "Jeff, what is a moment with you that still makes me laugh, or go quiet, when I think of it?" },
  { id: "c4-4", chapterId: "raising", audience: "rebecca", prompt: "Rebecca, what do I hope you remember about how I saw you when you were small?" },
  { id: "c4-5", chapterId: "raising", audience: "jeff", prompt: "Jeff, what do I hope you remember about how I saw you when you were small?" },
  { id: "c4-6", chapterId: "raising", audience: "both", prompt: "What did the two of you teach me about being a father that no book or studio could?" },
  { id: "c4-7", chapterId: "raising", audience: "both", prompt: "Was there a hard season in our family, and how did we find our way through it together?" },
  { id: "c4-8", chapterId: "raising", audience: "rebecca", prompt: "Rebecca, if I could leave you one painting and one sentence, what would they be?" },
  { id: "c4-9", chapterId: "raising", audience: "jeff", prompt: "Jeff, if I could leave you one painting and one sentence, what would they be?" },
  { id: "c4-10", chapterId: "raising", audience: "both", prompt: "What do I hope Rebecca and Jeff will always do for each other?" },

  { id: "c5-1", chapterId: "wisdom", audience: "all", prompt: "What does “learning to see” actually mean, after forty years of looking?" },
  { id: "c5-2", chapterId: "wisdom", audience: "all", prompt: "Joseph Zbukvic told a room of painters to “just paint.” What is your version of that advice?" },
  { id: "c5-3", chapterId: "wisdom", audience: "all", prompt: "How do you keep going when a wash fails, a client is difficult, or a day feels wasted?" },
  { id: "c5-4", chapterId: "wisdom", audience: "all", prompt: "What is the difference between talent and attention?" },
  { id: "c5-5", chapterId: "wisdom", audience: "all", prompt: "You have served as a MOCA Jacksonville trustee and chaired the city’s Tree Commission. Why do public beauty and shade matter?" },
  { id: "c5-6", chapterId: "wisdom", audience: "all", prompt: "What mistake taught you more than any prize?" },
  { id: "c5-7", chapterId: "wisdom", audience: "all", prompt: "What do you still not know how to paint, and why do you keep trying?" },

  { id: "c6-1", chapterId: "future", audience: "all", prompt: "What do you hope this archive feels like when Rebecca and Jeff open it years from now?" },
  { id: "c6-2", chapterId: "future", audience: "rebecca", prompt: "Rebecca, what wish do I want to speak over your life, in my own words?" },
  { id: "c6-3", chapterId: "future", audience: "jeff", prompt: "Jeff, what wish do I want to speak over your life, in my own words?" },
  { id: "c6-4", chapterId: "future", audience: "both", prompt: "What should the two of you do with the paintings, sketchbooks, and stories if I am no longer here to explain them?" },
  { id: "c6-5", chapterId: "future", audience: "all", prompt: "If someone finds a Flagg watercolor a hundred years from now, what do you hope they feel?" },
  { id: "c6-6", chapterId: "future", audience: "all", prompt: "What unfinished work — a place, a portrait, a conversation — do you still hope to complete?" },
  { id: "c6-7", chapterId: "future", audience: "all", prompt: "Is there anything you have never said out loud that you want recorded here, in ink or in your own voice?" },
];
