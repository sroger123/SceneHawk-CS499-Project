
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type Film = {
  id: string;
  metadata: {
    title: string;
    year: number | string;
    director: string;
    popularity?: string;
  };
  atmosphere: string[];
  narrative: {
    pacing: string;
  };
};

type FilmCatalogProps = {
  films: Film[];
};

export default function FilmCatalog({ films }: FilmCatalogProps) {
  const [search, setSearch] = useState("");
  const [selectedAtmosphere, setSelectedAtmosphere] = useState("all");
  const [sortBy, setSortBy] = useState("title");

  const atmospheres = useMemo(
    () =>
      Array.from(new Set(films.flatMap((film) => film.atmosphere)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [films]
  );

  const filteredFilms = useMemo(() => {
    const query = search.trim().toLowerCase();

    return films
      .filter((film) => {
        const matchesSearch =
          !query ||
          film.metadata.title.toLowerCase().includes(query) ||
          film.metadata.director.toLowerCase().includes(query) ||
          String(film.metadata.year).includes(query) ||
          film.atmosphere.some((tag) => tag.toLowerCase().includes(query));

        const matchesAtmosphere =
          selectedAtmosphere === "all" ||
          film.atmosphere.includes(selectedAtmosphere);

        return matchesSearch && matchesAtmosphere;
      })
      .sort((a, b) => {
        if (sortBy === "newest") {
          return Number(b.metadata.year) - Number(a.metadata.year);
        }

        if (sortBy === "oldest") {
          return Number(a.metadata.year) - Number(b.metadata.year);
        }

        return a.metadata.title.localeCompare(b.metadata.title);
      });
  }, [films, search, selectedAtmosphere, sortBy]);

  function resetFilters() {
    setSearch("");
    setSelectedAtmosphere("all");
    setSortBy("title");
  }

  const hasActiveFilters =
    search !== "" || selectedAtmosphere !== "all" || sortBy !== "title";

  return (
    <section className="space-y-6">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_190px]">
        <div className="relative">
          <label htmlFor="film-search" className="sr-only">
            Search films
          </label>
          <input
            id="film-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title, director, year, or atmosphere..."
            className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-fg outline-none transition placeholder:text-fg-faint focus:border-accent"
          />
        </div>

        <div>
          <label htmlFor="atmosphere-filter" className="sr-only">
            Filter by atmosphere
          </label>
          <select
            id="atmosphere-filter"
            value={selectedAtmosphere}
            onChange={(event) => setSelectedAtmosphere(event.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-fg outline-none focus:border-accent"
          >
            <option value="all">All atmospheres</option>
            {atmospheres.map((atmosphere) => (
              <option key={atmosphere} value={atmosphere}>
                {atmosphere}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="film-sort" className="sr-only">
            Sort films
          </label>
          <select
            id="film-sort"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-fg outline-none focus:border-accent"
          >
            <option value="title">Title: A–Z</option>
            <option value="newest">Year: newest first</option>
            <option value="oldest">Year: oldest first</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-subtle" aria-live="polite">
          Showing{" "}
          <span className="font-semibold text-fg">{filteredFilms.length}</span>{" "}
          of {films.length} films
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-medium text-accent transition hover:opacity-75"
          >
            Reset filters
          </button>
        )}
      </div>

      {filteredFilms.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredFilms.map((film) => (
            <Link
              key={film.id}
              href={`/film/${film.id}`}
              className="group flex min-h-52 flex-col rounded-2xl border border-border bg-surface p-5 transition duration-200 hover:-translate-y-1 hover:border-accent/50 hover:shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-lg font-semibold leading-snug transition-colors group-hover:text-accent">
                  {film.metadata.title}
                </h2>
                <span className="shrink-0 pt-1 text-xs tabular-nums text-fg-faint">
                  {film.metadata.year}
                </span>
              </div>

              <p className="mt-1 text-xs text-fg-subtle">
                {film.metadata.director}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {film.atmosphere.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-border px-2.5 py-1 text-xs text-fg-subtle"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between pt-5 text-xs text-fg-faint">
                <span className="capitalize">
                  {film.metadata.popularity ?? "Film analysis"}
                </span>
                <span className="capitalize">{film.narrative.pacing}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <h2 className="font-display text-lg font-semibold">
            No films found
          </h2>
          <p className="mt-2 text-sm text-fg-subtle">
            Try another search term or change your filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:opacity-85"
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}
