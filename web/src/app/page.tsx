import Image from "next/image";
import Link from "next/link";
import Faq, { type FaqItem } from "@/components/Faq";
import {
  Arrow,
  Band,
  Card,
  Container,
  Em,
  Eyebrow,
  Label,
  SectionTitle,
  buttonClass,
} from "@/components/ui";
import { PIPELINE_LABELS, PIPELINE_MODES, type PipelineMode } from "@/lib/types";

// Every number here matches the About page and the README. Sources: the weekly
// progress slides and chatbot/scripts/README.md. Change all three together.
const STATS = [
  { n: "2,871", t: "films with a feelings profile" },
  { n: "36,680", t: "reviews read by our model" },
  { n: "21", t: "feelings on one fixed list" },
];

const HOME_PROMPTS = [
  "a nostalgic summer camp movie",
  "a thought-provoking sci-fi",
  "a tense psychological thriller",
  "a funny road trip movie",
];

// The main search, as it works today (/search).
const STEPS = [
  {
    title: "You say how you want to feel",
    body: "In your own words, with a story or genre if you like: “a touching war drama”, “something funny, not horror”.",
  },
  {
    title: "We read the request",
    body: "It is split into feelings, story words and genres. Words outside our list land on the closest feeling.",
  },
  {
    title: "Films are ranked, with evidence",
    body: "Each film's feeling scores and plot are matched to your request, and every pick quotes the review that shows the feeling.",
  },
];

// What makes SceneHawk new. Kept to three so it reads at a glance; the About
// page has the full list.
const DIFFS = [
  {
    t: "Feelings from real viewers",
    b: "Other services sort by genre, ratings or what you watched. SceneHawk reads what thousands of viewers wrote after watching, and scores how each film made them feel.",
  },
  {
    t: "Our own model, free to run",
    b: "A RoBERTa model we fine-tuned scores 21 feelings in every review. Every film gets one fixed profile, so the same film always scores the same, and it costs nothing per review.",
  },
  {
    t: "Evidence with every pick",
    b: "Each match shows the feeling scores behind it and a quote from a real review, so a recommendation can be checked instead of trusted.",
  },
];

const PIPELINE = [
  {
    t: "Reviews in, feelings out",
    b: "The model reads each review and scores what the viewer felt: tense, moved, amused and 18 more.",
  },
  {
    t: "One profile per film",
    b: "Review scores are averaged per film. Films with only a few reviews are marked low confidence.",
  },
  {
    t: "Matched with the story",
    b: "Your feeling words are matched against the profiles, your story words against each plot summary.",
  },
];

const SYSTEM_BLURBS: Record<PipelineMode, string> = {
  content: "Genre, director and keyword overlap. The conventional baseline.",
  llm: "The query goes straight to a language model, with no retrieval at all.",
  rag: "One retrieval pass over the whole analytical corpus, then rank and explain.",
  multi: "Specialized agents retrieve per dimension; a ranker fuses their evidence.",
};

const FAQS: FaqItem[] = [
  {
    q: "What is SceneHawk?",
    a: [
      "A film search that works on feeling. You describe the experience you want, and SceneHawk ranks 2,871 films by how their viewers said they felt, read from 36,680 reviews by a model we trained.",
      "It is a capstone research project at Hunter College (CUNY), not a commercial service.",
    ],
  },
  {
    q: "How is this different from IMDb, Netflix or a chatbot?",
    a: [
      "IMDb indexes facts and ratings; Netflix ranks by genre and watch history. A general chatbot answers from memory, so its picks change from one ask to the next and can't be checked.",
      "SceneHawk has a fixed feelings profile for every film, built from real reviews, and shows the evidence behind every pick.",
    ],
  },
  {
    q: "How accurate is the feelings model?",
    a: [
      "We test it on 111 reviews our team labelled by hand, which it never sees in training. Our best model (RoBERTa-large, averaged over three training runs) scores 0.637 macro-F1 over the 11 feelings with at least 3 team-labelled examples, up from 0.279 for a word-counting baseline and 0.489 for our previous version.",
      "The site's feelings scores come from all three RoBERTa-large runs averaged together, which scores 0.670 on the same test. The About page has the full results and how we measured them.",
    ],
  },
  {
    q: "What does a match score mean?",
    a: [
      "It is a retrieval score: how well a film's feeling scores and plot fit your request. It is not a quality rating. Feeling scores are the average our model gave the film's reviews, from 0 to 1.",
    ],
  },
  {
    q: "What are the Analysis and Collections pages?",
    a: [
      "Our first research prototype: 29 films we analysed by hand for themes, atmosphere, narrative and visual style, used to compare four search systems side by side. The main search and chat cover the full 2,871 films.",
    ],
  },
  {
    q: "Do I need an account?",
    a: [
      "No. SceneHawk only searches a public film database, so there is nothing personal to store and no sign-in.",
    ],
  },
];

export default function Home() {
  return (
    <div>
      {/* ─── Hero ─────────────────────────────────────────── */}
      
      {/* ─── Hero ─────────────────────────────────────────── */}
      <Container>
        <header className="py-[clamp(28px,5vh,56px)] text-center">
          <Image
            src="/scenehawk-logo.webp"
            alt="SceneHawk"
            width={1000}
            height={429}
            priority
            className="mx-auto mb-4 h-auto w-[min(560px,88vw)]"
          />

          <Eyebrow className="mb-4 uppercase tracking-[0.16em] text-white">
            Film discovery by feeling
          </Eyebrow>

          <h1 className="max-w-none whitespace-normal font-display text-[clamp(28px,4vw,58px)] leading-[1.08] tracking-[-0.03em] min-[640px]:whitespace-nowrap">
            Describe the film you want to <Em>feel.</Em>
          </h1>

          <p className="mx-auto mt-4 max-w-[54ch] text-[clamp(16px,2vw,20px)] leading-[1.5] text-fg-muted">
            SceneHawk recommends films by how they made real viewers feel. A
            model we trained reads their reviews, gives every film an emotional
            profile, and shows the evidence behind every pick.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3.5">
            <Link href="/search" className={`${buttonClass("primary", "lg")} group`}>
              Start a search <Arrow />
            </Link>
            <Link href="/about" className={buttonClass("secondary", "lg")}>
              How it works
            </Link>
          </div>
        </header>
      </Container>


            {/* ─── Quick search examples ───────────────────────── */}
      <section className="border-t border-line">
        <Container className="py-8">
          <p className="mb-4 text-center text-xs font-medium uppercase tracking-[0.12em] text-fg-faint">
            Not sure what to search? Try one of these
          </p>

          <div className="flex flex-wrap justify-center gap-2">
            {HOME_PROMPTS.map((prompt) => (
              <Link
                key={prompt}
                href={`/search?q=${encodeURIComponent(prompt)}`}
                className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-fg-muted transition-all hover:border-accent hover:bg-accent-soft hover:text-fg"
              >
                {prompt}
                <span className="ml-2 text-accent">↗</span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* ─── By the numbers ───────────────────────────────── */}
      <section className="border-t border-line" aria-label="SceneHawk by the numbers">
        <Container className="grid gap-6 py-8 sm:grid-cols-3">
          {STATS.map((x) => (
            <div key={x.t} className="flex items-baseline gap-3">
              <span className="font-display text-[clamp(28px,3.4vw,38px)] leading-none tracking-[-0.02em] text-accent tabular-nums">
                {x.n}
              </span>
              <span className="text-sm leading-snug text-fg-muted">{x.t}</span>
            </div>
          ))}
        </Container>
      </section>

      {/* ─── How a search works ───────────────────────────── */}
      <Band soft id="how-it-works" innerClassName="!py-[clamp(48px,8vh,96px)]">
        <SectionTitle className="max-w-[22ch]">How a search works</SectionTitle>
        <p className="mt-4 max-w-[58ch] text-[15px] leading-relaxed text-fg-muted">
          Three steps from a feeling to a film, with the evidence attached.
        </p>
        <ol className="mt-10 grid gap-7 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Card tone="canvas" className="h-full px-[22px] py-6">
                <p className="mb-3 font-mono text-xs text-accent">0{i + 1}</p>
                <h3 className="mb-2 font-display text-[19px]">{s.title}</h3>
                <p className="text-sm leading-relaxed text-fg-muted">{s.body}</p>
              </Card>
            </li>
          ))}
        </ol>
      </Band>

      {/* ─── What's new ───────────────────────────────────── */}
      <Container>
        <section className="grid items-start gap-[clamp(28px,5vw,72px)] py-[clamp(56px,9vh,110px)] min-[720px]:grid-cols-[minmax(220px,0.8fr)_1.6fr]">
          <h2 className="font-display text-[clamp(28px,4vw,44px)] leading-[1.05] tracking-[-0.02em]">
            What&apos;s new about <span className="text-accent">SceneHawk</span>
          </h2>
          <div>
            {DIFFS.map((d, i) => (
              <div
                key={d.t}
                className={i === 0 ? "pb-[22px]" : "border-t border-line py-[22px]"}
              >
                <h3 className="mb-2 font-display text-[22px]">{d.t}</h3>
                <p className="max-w-[58ch] text-[15px] leading-relaxed text-fg-muted">{d.b}</p>
              </div>
            ))}
            <Link
              href="/about"
              className="group mt-2 inline-flex items-center gap-2 text-sm text-accent transition-colors hover:text-accent-hi"
            >
              More on what makes SceneHawk different <Arrow />
            </Link>
          </div>
        </section>
      </Container>

      {/* ─── The feelings model ───────────────────────────── */}
      <Band soft>
        <SectionTitle className="max-w-[24ch]">
          A feelings model trained on what viewers felt
        </SectionTitle>
        <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-fg-muted">
          Ratings say whether people liked a film. Reviews say how it felt. We
          fine-tuned a model to read reviews for 21 feelings and built a profile
          for every film from them.
        </p>
        <div className="mt-9 grid gap-7 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          {PIPELINE.map((c) => (
            <div key={c.t}>
              <h3 className="mb-2 font-display text-lg">{c.t}</h3>
              <p className="text-sm leading-relaxed text-fg-muted">{c.b}</p>
            </div>
          ))}
        </div>
      </Band>

      {/* ─── The research prototype ───────────────────────── */}
      <Band innerClassName="!py-[clamp(40px,6vh,72px)]" className="border-b">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[clamp(22px,3vw,30px)]">
            Where it started: four search systems, compared
          </h2>
          <Label>Research prototype · 29 films</Label>
        </div>
        <p className="mb-8 max-w-[64ch] text-sm leading-relaxed text-fg-muted">
          Before the feelings model, we analysed 29 films by hand and compared
          four ways of searching them. You can still run all four side by side.
        </p>
        <ul className="grid gap-px overflow-hidden rounded-[14px] bg-line">
          {PIPELINE_MODES.map((m) => (
            <li key={m}>
              <Link
                href={`/search/prototype?mode=${m}`}
                className="grid items-center gap-x-[clamp(16px,3vw,40px)] gap-y-2 bg-canvas px-[clamp(18px,3vw,28px)] py-[22px] transition-colors hover:bg-surface-2 sm:grid-cols-[1.1fr_1.6fr_auto]"
              >
                <span className="text-base font-medium text-fg">{PIPELINE_LABELS[m]}</span>
                <span className="text-sm leading-relaxed text-fg-muted">{SYSTEM_BLURBS[m]}</span>
                <span className="font-mono text-xs uppercase tracking-[0.08em] text-fg-faint sm:text-right">
                  Compare
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Band>

      {/* ─── Closing ──────────────────────────────────────── */}
      <section className="px-5 py-[clamp(56px,9vh,110px)] text-center">
        <h2 className="font-display text-[clamp(28px,4vw,48px)] tracking-[-0.02em]">
          Films, found by <Em>feeling.</Em>
        </h2>
        <div className="mt-7">
          <Link href="/search" className={`${buttonClass("primary", "lg")} group`}>
            Start a search <Arrow />
          </Link>
        </div>
      </section>

      {/* ─── FAQ ──────────────────────────────────────────── */}
      <Faq id="faq" items={FAQS} />
    </div>
  );
}
