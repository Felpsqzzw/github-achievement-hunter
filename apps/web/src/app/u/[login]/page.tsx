import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GitHubLogin } from "@devquest/github-client";
import { toApiError } from "@/lib/errors";
import { getReport } from "@/lib/report";
import type { AchievementReport, AchievementReportItem } from "@/lib/tracker";

type Props = { params: Promise<{ login: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { login } = await params;
  return { title: `Conquistas de ${login}` };
}

const STATUS_LABEL: Record<AchievementReportItem["status"], string> = {
  available: "Disponíveis",
  historical: "Históricas",
  unavailable: "Indisponíveis",
};

function ProgressLine({ item }: { item: AchievementReportItem }) {
  const { progress } = item;
  if (item.status !== "available") {
    return <p className="text-xs text-muted">Não pode ser conquistada hoje.</p>;
  }
  if (!progress.nextTierName) {
    const text = item.tier >= 4 ? "Nível máximo." : item.earned ? "Conquistada." : "Ainda não conquistada.";
    return <p className="text-xs text-muted">{text}</p>;
  }
  if (progress.source === "manual" || progress.measured === null) {
    return (
      <p className="text-xs text-muted">
        Próximo: {progress.nextTierName} com {progress.nextThreshold} {progress.unit}. Verificação manual necessária.
      </p>
    );
  }
  const percent = Math.round((progress.ratio ?? 0) * 100);
  return (
    <div className="space-y-1">
      <div
        className="h-1.5 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={`Progresso para ${progress.nextTierName}`}
      >
        <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-xs text-muted">
        {progress.measured} / {progress.nextThreshold} {progress.unit} para {progress.nextTierName}
      </p>
    </div>
  );
}

function Card({ item }: { item: AchievementReportItem }) {
  return (
    <li className={`rounded-lg border border-line p-4 ${item.earned ? "bg-surface-2" : ""}`}>
      <div className="flex items-start gap-3">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="" width={56} height={56} className="h-14 w-14 shrink-0" />
        ) : (
          <div
            aria-hidden
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-dashed border-line text-muted"
          >
            ?
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-medium">
            {item.name}
            {item.tierName && <span className="ml-2 text-xs text-gold">{item.tierName}</span>}
            {item.earned && !item.tierName && <span className="ml-2 text-xs text-gold">Conquistada</span>}
          </h3>
          {item.pendingTierName && (
            <p className="text-xs text-accent">
              Critério de {item.pendingTierName} atingido, aguardando o GitHub atualizar o perfil.
            </p>
          )}
          <p className="text-sm text-muted">{item.description}</p>
          <ProgressLine item={item} />
          <details className="text-xs text-muted">
            <summary className="cursor-pointer">Critérios</summary>
            <p className="mt-1">
              <strong>Oficial:</strong> {item.officialCriteria ?? "o GitHub não publica."}
            </p>
            <p>
              <strong>Comunidade:</strong> {item.communityCriteria}
            </p>
          </details>
        </div>
      </div>
    </li>
  );
}

export default async function AchievementsPage({ params }: Props) {
  const { login: raw } = await params;
  const parsed = GitHubLogin.safeParse(raw);
  if (!parsed.success) notFound();

  let report: AchievementReport;
  try {
    report = await getReport(parsed.data);
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status === 404) notFound();
    return (
      <p role="alert" className="rounded-md border border-line p-4">
        {apiError.message}
      </p>
    );
  }

  const groups = (["available", "historical", "unavailable"] as const).map((status) => ({
    status,
    items: report.items.filter((item) => item.status === status),
  }));
  const earnedCount = report.items.filter((item) => item.earned).length;

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        <img src={report.avatarUrl} alt="" width={64} height={64} className="h-16 w-16 rounded-full" />
        <div>
          <h1 className="text-2xl font-semibold">{report.name ?? report.login}</h1>
          <p className="text-muted">
            <a href={report.profileUrl} className="hover:underline">
              @{report.login}
            </a>{" "}
            · {earnedCount} {earnedCount === 1 ? "conquista" : "conquistas"}
          </p>
        </div>
      </header>

      {report.warnings.length > 0 && (
        <div role="status" className="rounded-md border border-line p-3 text-sm text-muted">
          Alguns dados não carregaram: {report.warnings.join("; ")}
        </div>
      )}

      {groups.map((group) => (
        <section key={group.status} aria-labelledby={`g-${group.status}`}>
          <h2 id={`g-${group.status}`} className="mb-3 text-lg font-semibold">
            {STATUS_LABEL[group.status]}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {group.items.map((item) => (
              <Card key={item.slug} item={item} />
            ))}
          </ul>
        </section>
      ))}

      {report.unknownEarned.length > 0 && (
        <p className="text-sm text-muted">
          Conquistas no perfil que o catálogo ainda não conhece:{" "}
          {report.unknownEarned.map((item) => item.slug).join(", ")}.
        </p>
      )}

      <p className="text-xs text-muted">
        Gerado em {new Date(report.generatedAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}. O GitHub
        não tem API de conquistas: elas são lidas da página pública do perfil, e os níveis são observações da
        comunidade.
      </p>
    </div>
  );
}
