export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-4 px-6 py-16">
      <h1 className="font-display text-4xl font-semibold text-red">Álbum não encontrado</h1>
      <p className="text-lg">
        Esse link não existe ou ainda não foi gerado. Peça para o dono do álbum usar <strong>/compartilhar</strong> no Discord.
      </p>
    </main>
  );
}
