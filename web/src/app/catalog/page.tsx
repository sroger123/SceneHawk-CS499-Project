
import { Container, Em, PageHeader } from "@/components/ui";
import { getFilmRepository } from "@/lib/data";
import FilmCatalog from "@/components/film-catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analysis Index" };

export default async function CatalogPage() {
  const films = await getFilmRepository().listFilms();

  return (
    <Container className="pb-24">
      <PageHeader
        title={<>Film analysis <Em>index</Em></>}
        lead={`Explore ${films.length} films through their themes, atmosphere, narrative, visual language and characters. Search, filter and compare the films in our research collection.`}
      />

      <FilmCatalog films={films} />
    </Container>
  );
}
