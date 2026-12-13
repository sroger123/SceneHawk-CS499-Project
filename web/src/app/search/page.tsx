import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import TableMatchCard from "@/components/TableMatchCard";
import { Card, Container, Em, Label, Notice, PageHeader, Tag, pillClass } from "@/components/ui";
import {
  NO_MATCH_REPLY,
  OFF_TOPIC_REPLY,
  searchByFeeling,
  searchStatus,
  storyUnmatchedNote,
  supabaseConfig,
  type FeelingSearch,
  type Refine,
} from "@/lib/feelings/search";

export const dynamic = "force-dynamic";
export const metadata = { title: "Search" };

// The request is read into
// feelings, story words and genres, then Supabase's match_films() ranks films
// by the feelings table (filled offline by our model) and the description
// table. The four-system research prototype lives at /search/prototype.

const RESULTS = 10;

// Each of these reads cleanly into feelings, story words and genres, and asks
// for a feeling with plenty of training examples (amused 544, moved 176,
// thoughtful 109, nostalgic 85, thrilled 76 of 2,793 training reviews). Rare
// feelings such as cozy or hopeful were folded into neighbours and score
// weakly, so they don't make good examples.
const STARTERS = [
  "a funny road trip movie",
  "a touching war drama",
  "a thought-provoking sci-fi",
  "a nostalgic summer camp movie",
  "a thrilling space adventure",
];

function Chip({ label, values }: { label: string; values: string[] }) {
  if (!values.length) return null;
  return (
    <Tag>
      <span className="mr-1 text-fg-faint">{label}</span> {values.join(", ")}
    </Tag>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; refine?: string; like?: string }>;
}) {
  const { q: rawQ = "", refine: rawRefine, like: rawLike } = await searchParams;
  const q = rawQ.trim().slice(0, 500);
  const refine: Refine | undefined =
    rawRefine === "lighter" || rawRefine === "intense" ? rawRefine : undefined;
  const likeId = Number(rawLike);
  const like = Number.isInteger(likeId) && likeId > 0 ? likeId : undefined;
  const base = `/search?q=${encodeURIComponent(q)}`;
  const withRefine = (r: Refine) =>
    `${base}${like ? `&like=${like}` : ""}${refine === r ? "" : `&refine=${r}`}`;
  const configured = supabaseConfig() !== null;

  let result: FeelingSearch | null = null;
  let filmCount: number | null = null;
  let failed = false;
  if (configured) {
    try {
      if (q) {
        result = await searchByFeeling(q, RESULTS, { refine, like });
      } else {
        filmCount = (await searchStatus())?.films_with_feelings ?? null;
      }
    } catch (err) {
      console.error("table search failed", err);
      failed = true;
    }
  }

  const read = result?.read;
  const offTopic = result?.check === "off_topic";
  // searchByFeeling already drops films that matched nothing in the request.
  const films = result?.films ?? [];

  return (
    <Container className="pb-24">
      {!q ? (
        <PageHeader
          center
          title={
            <>
              Search films by <Em>feeling</Em>
            </>
          }
          lead={
            filmCount
              ? `Describe how you want to feel, or the story you want. Results come from ${filmCount.toLocaleString("en-US")} films, scored by our feelings model from their reviews.`
              : "Describe how you want to feel, or the story you want. Films are scored by our feelings model from what their viewers wrote."
          }
        />
      ) : (
        <div className="pt-10" />
      )}

      <div className="mx-auto max-w-3xl">
        <SearchBox initial={q} autoFocus={!q} />
      </div>

      {!configured && (
        <div className="mx-auto mt-6 max-w-3xl">
          <Notice>
            The film database isn&apos;t connected. Set SUPABASE_URL and SUPABASE_ANON_KEY (see
            DEPLOY.md), then reload.
          </Notice>
        </div>
      )}

      {failed && (
        <div className="mx-auto mt-6 max-w-3xl">
          <Notice>
            The film database didn&apos;t answer. Try again in a moment.
          </Notice>
        </div>
      )}

      {!q && (
        <div className="mx-auto mt-10 max-w-3xl">
          <Label className="mb-3 text-center">Example searches</Label>
          <div className="flex flex-wrap justify-center gap-2">
            {STARTERS.map((s) => (
              <Link
                key={s}
                href={`/search?q=${encodeURIComponent(s)}`}
                className={pillClass()}
              >
                {s}
              </Link>
            ))}
          </div>
          <p className="mt-8 text-center text-xs text-fg-faint">
            Looking for the four-system research comparison?{" "}
            <Link href="/search/prototype" className="underline hover:text-fg">
              Open the prototype
            </Link>
            .
          </p>
        </div>
      )}

      {read && (
        <div className="mx-auto mt-8 max-w-3xl">
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <Label className="mb-3">Read as</Label>
            {result?.check === "ok" ? (
              <div className="flex flex-wrap gap-1.5">
                <Chip label="feelings" values={read.feelings} />
                <Chip label="avoid" values={[...read.avoid, ...read.notGenres]} />
                <Chip label="genres" values={read.genres} />
                <Chip label="story" values={read.storyTerms} />
              </div>
            ) : (
              <p className="text-sm text-fg-subtle">
                {offTopic ? "Not a film request." : "Nothing we could match."}
              </p>
            )}
          </div>

          {result?.refined && (
            <div className="mt-6">
              <Notice>
                {result.refined.likeTitle
                  ? `Showing films that feel like ${result.refined.likeTitle}`
                  : "Showing your search"}
                {result.refined.refine === "lighter" && ", made lighter (heavy feelings avoided)"}
                {result.refined.refine === "intense" && ", made more intense (tense and thrilled added)"}
                .{" "}
                <Link href={base} className="underline hover:text-fg">
                  Back to the original results
                </Link>
              </Notice>
            </div>
          )}

          {films[0]?.genreRelaxed && (
            <div className="mt-6">
              <Notice>Too few films had every genre you asked for, so the genre filter was loosened.</Notice>
            </div>
          )}

          {result?.storyUnmatched && (
            <div className="mt-6">
              <Notice>{storyUnmatchedNote(read)}</Notice>
            </div>
          )}

          <div className="mt-10 space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl">Matching films</h2>
              <span className="shrink-0 text-xs text-fg-faint">
                {films.length} result{films.length === 1 ? "" : "s"}
              </span>
            </div>
            {result?.check === "ok" && (
              <div className="flex flex-wrap items-center gap-2 pb-2">
                <span className="text-xs text-fg-faint">Refine:</span>
                <Link
                  href={withRefine("lighter")}
                  className={pillClass(refine === "lighter")}
                >
                  Lighter
                </Link>
                <Link
                  href={withRefine("intense")}
                  className={pillClass(refine === "intense")}
                >
                  More intense
                </Link>
              </div>
            )}
            {films.length === 0 && (
              <Card className="p-6 text-sm text-fg-subtle">
                {offTopic ? OFF_TOPIC_REPLY : NO_MATCH_REPLY}
              </Card>
            )}
            {films.map((f, idx) => (
              <TableMatchCard key={f.tmdbId} film={f} rank={idx + 1} query={q} />
            ))}
          </div>

          {films.length > 0 && (
            <p className="mt-6 text-xs leading-relaxed text-fg-faint">
              Match is a retrieval score: how well a film&apos;s feeling scores and description
              fit your request. It isn&apos;t a quality rating. Feeling scores are the average our
              model gave the film&apos;s reviews, from 0 to 1. Titles open on TMDB.
            </p>
          )}
        </div>
      )}
    </Container>
  );
}
