import { redirect } from "next/navigation";
import { GitHubLogin } from "@devquest/github-client";

async function lookup(formData: FormData) {
  "use server";
  const parsed = GitHubLogin.safeParse(String(formData.get("login") ?? "").trim().replace(/^@/, ""));
  redirect(parsed.success ? `/u/${parsed.data}` : "/?erro=login");
}

export default async function Home({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <section className="mx-auto max-w-xl py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Achievement Tracker</h1>
      <p className="mt-3 text-muted">
        Veja as conquistas de qualquer perfil do GitHub, o nível de cada uma e quanto falta para o próximo, com dados
        lidos do próprio GitHub e critérios separados entre oficiais e observados pela comunidade.
      </p>
      <form action={lookup} className="mt-8 flex gap-2">
        <label htmlFor="login" className="sr-only">
          Usuário do GitHub
        </label>
        <input
          id="login"
          name="login"
          required
          autoComplete="off"
          placeholder="usuário do GitHub"
          className="min-w-0 flex-1 rounded-md border border-line bg-surface-2 px-3 py-2 outline-none focus:border-accent"
        />
        <button type="submit" className="rounded-md bg-accent px-4 py-2 font-medium text-white">
          Ver conquistas
        </button>
      </form>
      {erro === "login" && (
        <p role="alert" className="mt-3 text-sm text-red-500">
          Esse não é um login válido do GitHub.
        </p>
      )}
    </section>
  );
}
