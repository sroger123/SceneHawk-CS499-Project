import Link from "next/link";
import {
  Arrow,
  Band,
  Card,
  Container,
  Em,
  Label,
  PageHeader,
  SectionTitle,
  buttonClass,
  cx,
} from "@/components/ui";

export const metadata = {
  title: "About",
  description:
    "What SceneHawk is, how it finds films by feeling, and how we measure it: our own feelings model, 2,871 film profiles and an honest comparison with a general LLM.",
};

// Every number on this page comes from the project's own records: the weekly
// progress slides and chatbot/scripts/README.md. When a number changes there,
// change it here too, and keep the qualifier next to any model score.

const NUMBERS = [
  { n: "2,871", t: "films profiled", b: "Every film with reviews has a 0–1 score for each feeling." },
  { n: "36,680", t: "reviews read", b: "Scored one by one by our own model, then averaged per film." },
  { n: "21", t: "feelings", b: "From tense and moved to amused and nostalgic, on one fixed list." },
  { n: "3,898", t: "reviews labelled", b: "By a language model following our written guide, for about $0.30." },
  { n: "1,000", t: "labels double-checked", b: "Checked against the guide; 123 were fixed before retraining." },
  { n: "111", t: "hand-labelled reviews", b: "Our answer key. The model never trains on them." },
];

const DIFFERENT = [
  {
    t: "It searches by feeling, not by genre",
    b: "Most film search works on genre, cast and ratings. SceneHawk takes a request like “something cozy for a rainy Sunday” or “a tense slow-burn that builds dread” and matches it against how films actually felt to the people who watched them.",
  },
  {
    t: "The feelings come from real viewers",
    b: "We don't guess a film's mood from its plot summary. Our model reads what audiences wrote after watching, review by review, and averages it into one emotional profile per film.",
  },
  {
    t: "Our own model, free to run",
    b: "We fine-tuned an open-source model (RoBERTa, up to 355 million parameters) for one job: reading a review and scoring the feelings in it. Labelling every review with a commercial LLM would cost about 1.6 cents each, roughly $577 for our corpus. Every one of our training runs used a free Colab GPU.",
  },
  {
    t: "The same film always scores the same",
    b: "A general chatbot answers from memory, so its picks change from one ask to the next. SceneHawk's feelings table is fixed: ask twice, get the same profile and the same evidence.",
  },
  {
    t: "Every pick comes with evidence",
    b: "Results show the matching feeling scores and a quote from a real review, starting at the sentence that shows the feeling. A recommendation can be checked, not just trusted.",
  },
  {
    t: "Measured honestly, including where we lose",
    b: "The answer key is hand-labelled and never used for training. Models are picked on a separate checking set. We report every run, and we report that GPT 5.5 still scores higher.",
  },
];

const BUILD = [
  { t: "Collect", b: "IMDb reviews from the Large Movie Review Dataset, plus title, genres and plot from TMDB." },
  { t: "Label", b: "The team writes a labelling guide and hand-labels 111 reviews. A language model labels 3,898 more with the same guide." },
  { t: "Train", b: "We fine-tune RoBERTa to output a 0–1 score for each of the 21 feelings, three runs per model, averaged." },
  { t: "Profile", b: "The model scores every review; scores are averaged into one row per film, with the review count kept." },
  { t: "Index the story", b: "Stand-out plot words (about 11 per film) and a full-text index cover the story side." },
];

const QUERY = [
  { t: "Read the request", b: "Split it into genre, feeling words and story words." },
  { t: "Map the feelings", b: "Words outside our list land on the closest feeling, so “gloomy” finds the right column." },
  { t: "Filter by genre", b: "Only when asked. “Not horror” is respected, and the filter loosens if too few films are left." },
  { t: "Match and combine", b: "Feeling match from the feelings table, story match from the description table, blended by what the request is mostly about." },
  { t: "Explain", b: "Each result shows its scores and a review quote as evidence." },
];

// Macro-F1 over the 11 feelings with at least 3 team-labelled examples, on the
// team's 111 reviews, every system on the same 21 merged feelings. Source: the
// "Bigger Models" progress report. `spread` is the ± over three runs.
const SCORES: { label: string; v: number; spread?: number; ours?: boolean; ref?: boolean }[] = [
  { label: "Word counting (TF-IDF baseline)", v: 0.279 },
  { label: "Last version: DistilRoBERTa, 82M parameters", v: 0.489 },
  { label: "RoBERTa-base, 125M, average of 3 runs", v: 0.557, spread: 0.027 },
  { label: "RoBERTa-large, 355M, average of 3 runs", v: 0.637, spread: 0.027, ours: true },
  { label: "GPT 5.5 (general LLM, for comparison), average of 3 runs", v: 0.723, spread: 0.018, ref: true },
];

// Practice-set score (mean average precision on 454 checking reviews), one run
// each with the same seed: the experiment that picked the bigger model.
const GRID = {
  models: ["DistilRoBERTa · 82M", "RoBERTa-base · 125M", "RoBERTa-large · 355M"],
  rows: [
    { label: "Old labels · 2,643 reviews", v: [0.484, 0.522, null] },
    { label: "+ 150 new labels · 2,793 reviews", v: [0.516, 0.565, 0.598] },
  ],
};

const GRID_BEST = Math.max(
  ...GRID.rows.flatMap((r) => r.v.filter((x): x is number => x !== null)),
);

const LESSONS = [
  {
    t: "Bigger helps",
    b: "Each step up in size helped on the same examples: 82M to 125M to 355M parameters.",
  },
  {
    t: "Aimed labels help",
    b: "150 reviews picked for five weak feelings raised the score for both models we tested.",
  },
  {
    t: "One run isn't enough",
    b: "The random seed alone moves the test score by up to 0.05, so we report the average of three runs.",
  },
];

const QUESTIONS = [
  {
    t: "Find feelings in text",
    b: "Can we reliably find the emotions in the way people write about films?",
  },
  {
    t: "Build a film's profile",
    b: "Can we combine many different opinions into one emotional profile of a film?",
  },
  {
    t: "Match it to a person",
    b: "Can we use that profile to recommend films that fit what someone wants to feel?",
  },
];

const RESEARCH = [
  {
    t: "Focal Loss",
    who: "Lin et al., 2017",
    b: "A training method that pays more attention to hard, rare examples. Relevant because a few feelings, like amused, dominate our data.",
  },
  {
    t: "GoEmotions",
    who: "Demszky et al., 2020",
    b: "Reddit comments labelled with 27 emotions by several people each. We borrow the method: shared reviews and an agreement check show which labels to trust.",
  },
  {
    t: "Hierarchical Attention Networks",
    who: "Yang et al., 2016",
    b: "Reads a document sentence by sentence. A route to reading long reviews in sections instead of cutting the middle out.",
  },
  {
    t: "Mining Affective Context in Short Films",
    who: "Orellana-Rodriguez et al., 2015",
    b: "Turns what viewers write into a film's emotional profile for recommendation: the closest prior work to what SceneHawk does.",
  },
];

const TIMELINE = [
  { w: "Weeks 1–3", t: "Data and labels", b: "Feelings list agreed, reviews collected, labelling guide v2, training labels and the answer key.", done: true },
  { w: "Weeks 4–5", t: "Train the model", b: "Fine-tuned model, first comparison with a general LLM, feelings table filled.", done: true },
  { w: "Weeks 6–8", t: "Build the pipeline", b: "Prompt reader, genre filter, matching, combined scoring and the results screen. Bigger models: 0.489 to 0.637.", done: true },
  { w: "Weeks 9–10", t: "Test and present", b: "Blind test with people outside the team, report and final demo.", done: false },
];

const TEAM = ["Mate Novak", "Roger Su", "Apurba Acharya"];

export default function AboutPage() {
  return (
    <div>
      <Container>
        <PageHeader
          eyebrow="About the project"
          title={
            <>
              A search engine for how films <Em>feel</Em>
            </>
          }
          lead="SceneHawk finds films by the experience they give you: the dread, the warmth, the laughter. It reads thousands of real reviews with a model we trained ourselves, builds an emotional profile for every film, and shows the evidence behind every pick."
          actions={
            <div className="flex flex-wrap gap-3">
              <Link href="/search" className={buttonClass("secondary")}>
                Start a search
              </Link>
            </div>
          }
        />
      </Container>

      {/* ─── What makes it different ──────────────────────── */}
      <Container>
        <section className="grid items-start gap-[clamp(28px,5vw,72px)] py-[clamp(56px,9vh,110px)] min-[720px]:grid-cols-[minmax(220px,0.8fr)_1.6fr]">
          <div>
            <h2 className="font-display text-[clamp(28px,4vw,44px)] leading-[1.05] tracking-[-0.02em]">
              What makes it <span className="text-accent">different</span>
            </h2>
            <p className="mt-4 max-w-[34ch] text-[15px] leading-relaxed text-fg-muted">
              Why not just ask a chatbot? Because a chatbot knows a little about
              every film and answers from memory. SceneHawk is narrow on purpose.
            </p>
          </div>
          <div>
            {DIFFERENT.map((d, i) => (
              <div
                key={d.t}
                className={i === 0 ? "pb-[22px]" : "border-t border-line py-[22px]"}
              >
                <h3 className="mb-2 font-display text-[22px]">{d.t}</h3>
                <p className="max-w-[60ch] text-[15px] leading-relaxed text-fg-muted">{d.b}</p>
              </div>
            ))}
          </div>
        </section>
      </Container>

      {/* ─── By the numbers ───────────────────────────────── */}
      <Band innerClassName="!py-[clamp(44px,7vh,80px)]">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-2">
          <SectionTitle>By the numbers</SectionTitle>
          <Label>As of November 2026</Label>
        </div>
        <div className="grid gap-px overflow-hidden rounded-[14px] bg-line sm:grid-cols-2 lg:grid-cols-3">
          {NUMBERS.map((x) => (
            <div key={x.t} className="bg-canvas px-6 py-7">
              <p className="font-display text-[clamp(34px,4.5vw,48px)] leading-none tracking-[-0.02em] text-accent tabular-nums">
                {x.n}
              </p>
              <p className="mt-3 text-[15px] font-medium text-fg">{x.t}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{x.b}</p>
            </div>
          ))}
        </div>
      </Band>

      {/* ─── How it works ─────────────────────────────────── */}
      <Band soft>
        <SectionTitle className="max-w-[24ch]">How it works, in two halves</SectionTitle>
        <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-fg-muted">
          The build half runs once, ahead of time, and fills the database. The
          query half runs every time someone asks for a film.
        </p>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <StepList title="Build: filling the database" note="Offline, in Colab" steps={BUILD} />
          <StepList title="Query: answering a request" note="Live, on every search" steps={QUERY} />
        </div>
      </Band>

      {/* ─── The model ────────────────────────────────────── */}
      <Container>
        <section className="py-[clamp(56px,9vh,110px)]">
          <SectionTitle className="max-w-[26ch]">
            Our model, from 0.489 to <Em>0.637</Em>
          </SectionTitle>
          <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-fg-muted">
            How often each system gets the feelings right on the reviews our
            team labelled by hand, from 0 to 1, higher is better. Each version
            was chosen on a separate checking set, never on this test.
          </p>

          <ul className="mt-9 space-y-5" aria-label="Model scores">
            {SCORES.map((s) => (
              <li key={s.label}>
                <div className="mb-1.5 flex items-baseline justify-between gap-4">
                  <span className={cx("text-sm", s.ours ? "font-medium text-fg" : "text-fg-muted")}>
                    {s.label}
                  </span>
                  <span
                    className={cx(
                      "font-mono text-sm tabular-nums",
                      s.ours ? "text-accent" : "text-fg-muted",
                    )}
                  >
                    {s.v.toFixed(3)}
                    {s.spread !== undefined && (
                      <span className="text-fg-faint"> ± {s.spread.toFixed(3)}</span>
                    )}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={cx(
                      "h-full rounded-full",
                      s.ours ? "bg-accent" : s.ref ? "bg-fg-faint" : "bg-fg-subtle/60",
                    )}
                    style={{ width: `${s.v * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-6 max-w-[80ch] font-mono text-xs leading-relaxed text-fg-faint">
            Macro-F1 over the 11 feelings with at least 3 team-labelled examples,
            111 reviews, every system scored the same way on the same 21 feelings.
            The RoBERTa and GPT 5.5 rows are the mean of three runs. The website
            averages the three RoBERTa-large runs together; that combination
            scores 0.670 on the same test.
          </p>

          <div className="mt-12">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-2xl">Bigger models, and the new labels</h3>
              <Label>Practice set · 454 reviews · one run each</Label>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-separate border-spacing-1 text-left">
                <thead>
                  <tr>
                    <th className="w-[28%]" />
                    {GRID.models.map((m) => (
                      <th key={m} scope="col" className="px-3 pb-2 text-sm font-medium text-fg-muted">
                        {m}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {GRID.rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="pr-3 text-sm font-normal text-fg-muted">
                        {row.label}
                      </th>
                      {row.v.map((v, i) => {
                        const best = v === GRID_BEST;
                        return (
                          <td
                            key={GRID.models[i]}
                            className={cx(
                              "rounded-xl border px-4 py-4 font-display text-2xl tabular-nums",
                              v === null
                                ? "border-dashed border-line-strong font-sans text-sm text-fg-faint"
                                : best
                                  ? "border-accent bg-accent-soft text-accent"
                                  : "border-line bg-surface text-fg",
                            )}
                          >
                            {v === null ? "not run" : v.toFixed(3)}
                            {best && <span className="ml-2 font-sans text-xs">best</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-fg-muted">
              Size and labels both helped: 0.484 → 0.565 with RoBERTa-base, and
              0.598 with RoBERTa-large.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <Card className="p-6">
              <Label className="mb-3">What changed</Label>
              <p className="text-sm leading-relaxed text-fg-muted">
                Twice the training, reading the start and end of long reviews,
                1,000 hand-checked labels, 150 extra hand labels for weak
                feelings, the 7 rarest feelings folded into neighbours (28 down
                to 21), and a model four times the size: RoBERTa-large.
              </p>
            </Card>
            <Card className="p-6">
              <Label className="mb-3">Fewer wrong guesses</Label>
              <p className="text-sm leading-relaxed text-fg-muted">
                From the first model to the retrained one, wrong guesses on our
                test reviews fell from 59 to 33. When it names a feeling, it is
                right 55% of the time, up from 42%.
              </p>
            </Card>
            <Card className="p-6">
              <Label className="mb-3">Where we stand</Label>
              <p className="text-sm leading-relaxed text-fg-muted">
                GPT 5.5 still scores higher, but its lead fell from 0.23 to 0.09.
                Its instructions were refined on these same reviews, so even that
                may be inflated, and it costs money for every review. Ours is
                free to run on all of them.
              </p>
            </Card>
          </div>

          <div className="mt-12">
            <h3 className="font-display text-2xl">What we learned</h3>
            <div className="mt-5 grid gap-px overflow-hidden rounded-[14px] bg-line md:grid-cols-3">
              {LESSONS.map((l, i) => (
                <div key={l.t} className="bg-canvas p-6">
                  <p className="font-mono text-xs text-accent">0{i + 1}</p>
                  <p className="mt-2 font-display text-lg">{l.t}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{l.b}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 max-w-[80ch] text-sm leading-relaxed text-fg-muted">
              Biggest gains from RoBERTa-base to RoBERTa-large: <span className="text-fg">moved</span>{" "}
              0.35 → 0.56 and <span className="text-fg">joyful</span> 0.43 → 0.64. Strongest
              feeling: <span className="text-fg">amused</span> (0.83). Weakest:{" "}
              <span className="text-fg">heartwarming</span> (0.54).
            </p>
          </div>
        </section>
      </Container>

      {/* ─── Research questions ───────────────────────────── */}
      <Band soft>
        <SectionTitle className="max-w-[26ch]">
          More than a text classifier
        </SectionTitle>
        <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-fg-muted">
          SceneHawk doesn't only classify text. It infers a film's emotional
          experience from what audiences say, then turns that into
          recommendations. Questions 2 and 3 are what set it apart.
        </p>
        <ol className="mt-9 grid gap-5 md:grid-cols-3">
          {QUESTIONS.map((q, i) => (
            <li key={q.t}>
              <Card tone="canvas" className={cx("h-full p-6", i > 0 && "ring-1 ring-accent/40")}>
                <p className="font-mono text-xs text-accent">0{i + 1}</p>
                <h3 className="mt-2 font-display text-xl">{q.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-muted">{q.b}</p>
              </Card>
            </li>
          ))}
        </ol>
      </Band>

      {/* ─── Research we build on ─────────────────────────── */}
      <Container>
        <section className="py-[clamp(56px,9vh,110px)]">
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-2">
            <SectionTitle>Research we build on</SectionTitle>
            <Label>One paper per person, every week</Label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {RESEARCH.map((r) => (
              <Card key={r.t} className="p-6">
                <h3 className="font-display text-xl">{r.t}</h3>
                <p className="mt-1 font-mono text-xs text-fg-faint">{r.who}</p>
                <p className="mt-3 text-sm leading-relaxed text-fg-muted">{r.b}</p>
              </Card>
            ))}
          </div>
        </section>
      </Container>

      {/* ─── Timeline and team ────────────────────────────── */}
      <Band soft>
        <div className="grid gap-[clamp(32px,5vw,72px)] lg:grid-cols-[1.6fr_1fr]">
          <div>
            <SectionTitle>Ten weeks, four phases</SectionTitle>
            <ol className="mt-8 border-l border-line-strong">
              {TIMELINE.map((p) => (
                <li key={p.w} className="relative pb-7 pl-6 last:pb-0">
                  <span
                    aria-hidden
                    className={cx(
                      "absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full",
                      p.done ? "bg-accent" : "border border-accent bg-canvas",
                    )}
                  />
                  <p className="font-mono text-xs uppercase tracking-[0.08em] text-fg-faint">
                    {p.w} · <span className={p.done ? "text-fg-muted" : "text-accent"}>{p.done ? "Done" : "In progress"}</span>
                  </p>
                  <h3 className="mt-1 font-display text-lg">{p.t}</h3>
                  <p className="mt-1 max-w-[56ch] text-sm leading-relaxed text-fg-muted">{p.b}</p>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <SectionTitle>The team</SectionTitle>
            <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">
              Group 3, CSCI 49900 Capstone, Hunter College (CUNY), fall 2026.
            </p>
            <ul className="mt-6 space-y-3">
              {TEAM.map((name) => (
                <li
                  key={name}
                  className="rounded-xl border border-line bg-canvas px-5 py-4 font-display text-lg"
                >
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Band>

      {/* ─── Closing ──────────────────────────────────────── */}
      <section className="border-t border-line px-5 py-[clamp(56px,9vh,110px)] text-center">
        <h2 className="font-display text-[clamp(28px,4vw,48px)] tracking-[-0.02em]">
          Tell it how you want to <Em>feel.</Em>
        </h2>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/catalog" className={buttonClass("secondary", "lg")}>
            Browse the analysis
          </Link>
        </div>
      </section>
    </div>
  );
}

function StepList({
  title,
  note,
  steps,
}: {
  title: string;
  note: string;
  steps: { t: string; b: string }[];
}) {
  return (
    <Card tone="canvas" className="p-[clamp(20px,3vw,28px)]">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-xl">{title}</h3>
        <Label>{note}</Label>
      </div>
      <ol className="space-y-4">
        {steps.map((s, i) => (
          <li key={s.t} className="grid grid-cols-[28px_1fr] gap-3">
            <span className="pt-0.5 font-mono text-xs tabular-nums text-accent">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <p className="text-[15px] font-medium text-fg">{s.t}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-fg-muted">{s.b}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
