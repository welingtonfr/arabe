import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlbumSpread } from "@/components/album-spread";
import { CardCollection } from "@/components/card-collection";
import { loadMemberAlbum } from "@/lib/album-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/album/[memberId]">): Promise<Metadata> {
  const { memberId } = await params;
  const album = await loadMemberAlbum(memberId);
  if (!album) return { title: "Álbum não encontrado" };
  const title = `Álbum de ${album.profile.displayName} — ${album.albumName}`;
  const description = `${album.owned} de ${album.total} cartas coletadas (${album.percent}%).`;
  return { title, description, openGraph: { title, description } };
}

export default async function AlbumPage({ params, searchParams }: PageProps<"/album/[memberId]">) {
  const { memberId } = await params;
  const { pagina } = await searchParams;
  const album = await loadMemberAlbum(memberId);
  if (!album) notFound();

  const requested = Number(Array.isArray(pagina) ? pagina[0] : pagina ?? 1);
  const page = album.pages.find((p) => p.number === requested) ?? album.pages[0];
  if (!page) notFound();

  const { profile } = album;

  return (
    <>
      <header className="bg-red text-cream">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10 md:flex-row md:items-end md:justify-between md:py-14">
          <div className="flex items-center gap-5">
            {profile.avatarUrl ? (
              <Image
                src={profile.avatarUrl}
                alt={`Avatar de ${profile.displayName}`}
                width={96}
                height={96}
                unoptimized
                className="size-20 rounded-full bg-red-deep md:size-24"
              />
            ) : (
              <div aria-hidden className="size-20 rounded-full bg-red-deep md:size-24" />
            )}
            <div>
              <h1 className="font-display text-4xl leading-tight font-semibold md:text-6xl">{profile.displayName}</h1>
              <p className="text-lg md:text-xl">@{profile.username}</p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-3 md:max-w-sm">
            <p className="font-display text-3xl font-medium md:text-4xl">
              {album.owned} de {album.total} cartas
            </p>
            <div
              role="progressbar"
              aria-label="Progresso do álbum"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={album.percent}
              className="h-4 overflow-hidden rounded-full bg-red-deep"
            >
              <div className="progress-fill h-full rounded-full bg-cream" style={{ width: `${album.percent}%` }} />
            </div>
            <p>
              {album.percent}% completo · {album.duplicates} {album.duplicates === 1 ? "repetida" : "repetidas"}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-6 py-10 md:py-14">
        <section aria-label={album.albumName} className="flex flex-col gap-4">
          <AlbumSpread page={page} cards={album.cards} signatures={album.signatures} />
          {page.kind === "signatures" && album.percent < 100 && (
            <p className="text-ink/80">As assinaturas abrem quando o álbum estiver completo.</p>
          )}
          {album.pages.length > 1 && (
            <nav aria-label="Páginas do álbum" className="flex flex-wrap gap-2">
              {album.pages.map((p) => (
                <Link
                  key={p.number}
                  href={`?pagina=${p.number}`}
                  aria-current={p.number === page.number ? "page" : undefined}
                  className="min-h-11 min-w-11 rounded-full px-4 py-2 text-center font-semibold aria-[current=page]:bg-red aria-[current=page]:text-cream"
                >
                  {p.kind === "signatures" ? "Assinaturas" : `Página ${p.number}`}
                </Link>
              ))}
            </nav>
          )}
        </section>

        <section aria-labelledby="cartas" className="flex flex-col gap-6">
          <h2 id="cartas" className="font-display text-3xl font-semibold text-red">
            Cartas
          </h2>
          <CardCollection cards={album.cards} />
        </section>
      </main>

      <footer className="bg-pine text-cream">
        <p className="mx-auto max-w-6xl px-6 py-6">{album.albumName}, evento de Natal do Arabe.</p>
      </footer>
    </>
  );
}
