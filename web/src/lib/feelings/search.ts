import { checkRequest, type RequestCheck } from "./guard";
import { readPrompt, type ReadPrompt } from "./promptReader";
import type { Feeling } from "./lexicon";

// The query half of the pipeline: read the prompt, then ask Supabase's
// match_films() to filter by genre, match the feelings table and the
// description table, and combine the scores. The trained model is not called
// here: it already ran offline and its output is the feelings table.

export interface FeelingMatch {
  tmdbId: number;
  title: string;
  year: number | null;
  genres: string[];
  overview: string | null;
  rating: number | null;
  reviewCount: number;
  feelingScore: number;
  storyScore: number;
  score: number;
  feelings: Record<string, number>;
  evidence: string | null;
  evidenceFeeling: string | null;
  lowConfidence: boolean;
  genreRelaxed: boolean;
  modelVersion: string | null;
  /** "Why this movie": up to 2 review quotes, one per top feeling. */
  quotes: { feeling: string; score: number; text: string }[];
}

/** How the refine buttons change a search. See applyRefine(). */
export type Refine = "lighter" | "intense";

export interface SearchOptions {
  refine?: Refine;
  /** "More like this": search for films that feel like this TMDB id. */
  like?: number;
}

export interface FeelingSearch {
  read: ReadPrompt;
  /** Whether the request was searched at all; see guard.ts. */
  check: RequestCheck;
  films: FeelingMatch[];
  /** Story words were asked for, but no returned film's description has them. */
  storyUnmatched: boolean;
  /** Set when a refine button changed the search, for the "Refined" notice. */
  refined?: { refine?: Refine; likeTitle?: string };
}

interface Row {
  tmdb_id: number;
  title: string;
  year: number | null;
  genres: string[] | null;
  overview: string | null;
  vote_average: number | null;
  review_count: number;
  feeling_score: number;
  story_score: number;
  score: number;
  feelings: Record<string, number> | null;
  evidence: string | null;
  evidence_feeling: string | null;
  low_confidence: boolean;
  genre_relaxed: boolean;
  model_version: string | null;
}

export function supabaseConfig() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url: url.replace(/\/$/, ""), key } : null;
}

async function rpc<T>(fn: string, body: object): Promise<T> {
  const cfg = supabaseConfig();
  if (!cfg) throw new Error("Supabase is not configured");
  const res = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Supabase ${fn} failed (${res.status}): ${detail.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

// Heavy feelings the "Lighter" button pushes away, and the ones it falls back
// to when nothing light is left in the request (the best-trained light ones).
const HEAVY: Feeling[] = [
  "tense", "scared", "unsettled", "disturbed", "sad",
  "uncomfortable", "angry", "disgusted",
];
const LIGHT_FALLBACK: Feeling[] = ["heartwarming", "amused"];
const INTENSE: Feeling[] = ["tense", "thrilled"];

const uniq = <T,>(xs: T[]) => [...new Set(xs)];

/**
 * The refine buttons don't change the search engine, only what we ask it for:
 *  - lighter: drop heavy feelings from the request and avoid them instead;
 *  - intense: ask for tense and thrilled too, and stop avoiding them.
 */
export function applyRefine(read: ReadPrompt, refine: Refine): ReadPrompt {
  const out = { ...read };
  if (refine === "lighter") {
    out.feelings = read.feelings.filter((f) => !HEAVY.includes(f));
    out.avoid = uniq([...read.avoid, ...HEAVY]);
    if (out.feelings.length === 0) out.feelings = [...LIGHT_FALLBACK];
  } else {
    out.feelings = uniq([...read.feelings, ...INTENSE]);
    out.avoid = read.avoid.filter((f) => !INTENSE.includes(f));
  }
  // Keep the request's balance of feelings vs story. A request that had no
  // feelings now has some, so give them a share.
  if (read.feelingWeight === 0) out.feelingWeight = read.storyTerms.length ? 0.5 : 1;
  return out;
}

/** "More like this": the film's top 3 feelings and first 2 genres. */
async function likeRead(read: ReadPrompt, tmdbId: number) {
  const rows = await rpc<{ title: string; genres: string[] | null; feelings: string[] | null }[]>(
    "film_profile",
    { p_tmdb_id: tmdbId },
  );
  const p = rows[0];
  if (!p) return null;
  const like: ReadPrompt = {
    feelings: (p.feelings ?? []) as Feeling[],
    avoid: read.avoid,
    genres: (p.genres ?? []).slice(0, 2),
    notGenres: read.notGenres,
    storyTerms: [],
    feelingWeight: 1,
  };
  return { read: like, title: p.title };
}

/** Up to 2 quotes per film. Empty if film_evidence() isn't installed yet. */
async function fetchQuotes(ids: number[], feelings: string[]) {
  const byFilm = new Map<number, FeelingMatch["quotes"]>();
  if (ids.length === 0) return byFilm;
  try {
    const rows = await rpc<{ tmdb_id: number; feeling: string; score: number; quote: string | null }[]>(
      "film_evidence",
      { p_tmdb_ids: ids, p_feelings: feelings, p_per_film: 2 },
    );
    for (const r of rows) {
      if (!r.quote?.trim()) continue;
      const list = byFilm.get(r.tmdb_id) ?? [];
      list.push({ feeling: r.feeling, score: r.score, text: r.quote.trim() });
      byFilm.set(r.tmdb_id, list);
    }
  } catch (err) {
    // Run chatbot/db/migrations/2026-12-13_why_and_refine.sql to enable.
    console.warn("film_evidence unavailable, showing one quote per film", err);
  }
  return byFilm;
}

export async function searchByFeeling(
  message: string,
  k = 6,
  opts: SearchOptions = {},
): Promise<FeelingSearch> {
  let read = readPrompt(message);
  const check = checkRequest(message, read);
  if (check !== "ok") {
    return { read, check, films: [], storyUnmatched: false };
  }
  let refined: FeelingSearch["refined"];
  if (opts.like) {
    const like = await likeRead(read, opts.like);
    if (like) {
      read = like.read;
      refined = { likeTitle: like.title };
    }
  }
  if (opts.refine) {
    read = applyRefine(read, opts.refine);
    refined = { ...refined, refine: opts.refine };
  }
  // "More like this" asks for one extra film so the film itself can be dropped.
  const rows = (await rpc<Row[]>("match_films", {
    p_feelings: read.feelings,
    p_avoid: read.avoid,
    p_story_terms: read.storyTerms,
    p_genres: read.genres,
    p_not_genres: read.notGenres,
    p_feeling_weight: read.feelingWeight,
    p_k: opts.like ? k + 1 : k,
  })).filter((r) => r.tmdb_id !== opts.like).slice(0, k);
  // A film that scores 0 matched no feeling or story word: its place in the
  // list comes only from popularity. It still counts when the request asked
  // for genres without a feeling ("a horror movie") and the film has them.
  // Otherwise it isn't returned as a match.
  const byGenre = read.feelings.length === 0 && read.genres.length > 0;
  const matched = rows.filter((r) => r.score > 0 || (byGenre && !r.genre_relaxed));
  const quotes = await fetchQuotes(
    matched.map((r) => r.tmdb_id),
    read.feelings,
  );
  return {
    read,
    check,
    refined,
    storyUnmatched:
      read.storyTerms.length > 0 && matched.length > 0 && matched.every((r) => r.story_score <= 0),
    films: matched.map((r) => ({
      tmdbId: r.tmdb_id,
      title: r.title,
      year: r.year,
      genres: r.genres ?? [],
      overview: r.overview,
      rating: r.vote_average,
      reviewCount: r.review_count,
      feelingScore: r.feeling_score,
      storyScore: r.story_score,
      score: r.score,
      feelings: r.feelings ?? {},
      evidence: r.evidence,
      evidenceFeeling: r.evidence_feeling,
      lowConfidence: r.low_confidence,
      genreRelaxed: r.genre_relaxed,
      modelVersion: r.model_version,
      quotes:
        quotes.get(r.tmdb_id) ??
        (r.evidence?.trim()
          ? [{ feeling: r.evidence_feeling ?? "", score: 0, text: r.evidence.trim() }]
          : []),
    })),
  };
}

export async function searchStatus() {
  const rows = await rpc<
    { films: number; films_with_feelings: number; model_version: string | null }[]
  >("search_status", {});
  return rows[0];
}

const list = (xs: string[]) =>
  xs.length <= 1
    ? xs.join("")
    : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

export const OFF_TOPIC_REPLY =
  "SceneHawk only finds films, so it can't answer that. Describe how you want to feel or the story you want, like “a tense heist movie” or “something funny about a road trip”.";
export const NO_MATCH_REPLY =
  "No films matched. Try describing the feeling (tense, cozy, sad, funny…) or the story (a heist, a road trip, first contact…) in other words.";

/** Says which story words no returned film's description contains. */
export const storyUnmatchedNote = (read: ReadPrompt) => {
  const rest = [read.feelings.length ? "feeling" : "", read.genres.length ? "genre" : ""]
    .filter(Boolean)
    .join(" and ");
  return `No film description mentions “${read.storyTerms.join(" ")}”, so these results match the ${rest || "rest of your request"} only.`;
};

/** A plain written answer built only from what the search returned. */
export function writeReply({ read, check, films, storyUnmatched }: FeelingSearch): string {
  if (check === "off_topic") return OFF_TOPIC_REPLY;
  if (films.length === 0) return NO_MATCH_REPLY;

  const asked: string[] = [];
  if (read.feelings.length) asked.push(`feel ${list(read.feelings)}`);
  if (read.storyTerms.length) asked.push(`have a story about “${read.storyTerms.join(" ")}”`);
  if (read.genres.length) asked.push(`are ${list(read.genres)}`);
  const avoid = [...read.avoid, ...read.notGenres];

  const lines: string[] = [];
  lines.push(
    asked.length
      ? `Films that ${list(asked)}${avoid.length ? `, avoiding ${list(avoid)}` : ""}:`
      : "Here are some films to start with:",
  );
  if (films[0]?.genreRelaxed) {
    lines.push("(Too few films had every genre you asked for, so the genre filter was loosened.)");
  }
  if (storyUnmatched) lines.push(`(${storyUnmatchedNote(read)})`);
  lines.push("");

  for (const f of films.slice(0, 3)) {
    const why: string[] = [];
    const top = Object.entries(f.feelings)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([name, s]) => `${name} ${s.toFixed(2)}`);
    if (read.feelings.length && top.length) why.push(`feeling scores: ${top.join(", ")}`);
    if (read.storyTerms.length && f.storyScore > 0) why.push("its description matches your story words");
    const conf = f.lowConfidence
      ? ` Based on only ${f.reviewCount} review${f.reviewCount === 1 ? "" : "s"}, so low confidence.`
      : "";
    lines.push(
      `• ${f.title}${f.year ? ` (${f.year})` : ""}${why.length ? `: ${why.join("; ")}.` : "."}${conf}`,
    );
  }

  lines.push("");
  lines.push(
    "Feeling scores are the average our feelings model gave the film's reviews (0 to 1). They are estimates, so treat small differences as rough.",
  );
  return lines.join("\n");
}
