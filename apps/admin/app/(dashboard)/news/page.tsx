import { ArrowSquareOutIcon, ArrowsClockwiseIcon, NewspaperIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import accidents from "../../../../../datasets/accidents/accidents.json";
import { JobForm } from "../../_components/job-form";
import { EmptyState, PageHeader, ago } from "../../_components/ui";
import { requireEditor } from "../../_lib/auth";
import { actionsUrl, canStartJobs, jobRuns, readRepoJson, type JobRun } from "../../_lib/github";
import { addIncidentHref, blankIncident, possibleIncident } from "../../_lib/incidents";
import { fetchNow, strike } from "./actions";

/* ============================================================
   The news, as the site has it

   Read from datasets/news on GitHub, so what is listed is what the site is built from. fetch-news.yml reads the feeds
   five times a day and commits what is new; no AI is in it. What is left to an editor is what its rules cannot tell: a
   story that only mentions the region, and which stories are incidents for the map.
   ============================================================ */

type Story = { url: string; title: string; source: string; summary: string; feed: string; published_at: string };
type Struck = Partial<Story> & { url: string; title: string; reason: string };
type Index = { generatedAt: string; weeks: string[]; dropped?: Struck[]; feedErrors?: string[] };

const TABS = [
  ["site", "On the site"],
  ["incidents", "Possible incidents"],
  ["struck", "Struck"],
] as const;

const manilaDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

function runResult(r: JobRun): [string, string] {
  if (r.status !== "completed") return ["pill-info", r.status === "in_progress" ? "Running" : "Waiting"];
  return r.conclusion === "success" ? ["pill-good", "Done"] : ["pill-warn", r.conclusion === "cancelled" ? "Cancelled" : "Failed"];
}

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { supabase } = await requireEditor();
  const { tab: wanted } = await searchParams;
  const tab = TABS.some(([t]) => t === wanted) ? wanted! : "site";

  const [index, runs, { data: added }] = await Promise.all([
    readRepoJson<Index>("datasets/news/index.json"),
    jobRuns("fetch-news.yml", 6),
    supabase.from("records").select("data").eq("workspace", "accidents").eq("collection", "added"),
  ]);
  const weeks = await Promise.all((index?.weeks ?? []).slice(0, 2).map((w) => readRepoJson<{ items: Story[] }>(`datasets/news/weeks/${w}.json`)));

  // The site's own window: the 7 days up to the newest story.
  const all = weeks.flatMap((w) => w?.items ?? []).sort((a, b) => b.published_at.localeCompare(a.published_at));
  const newest = all[0] ? Date.parse(all[0].published_at) : 0;
  const stories = all.filter((s) => Date.parse(s.published_at) > newest - 7 * 86_400_000);
  const struck = [...(index?.dropped ?? [])].reverse();

  // Already on the map, or added here and waiting to be published.
  const recorded = new Set([
    ...(accidents.incidents as { sources: { url: string }[] }[]).flatMap((i) => i.sources.map((s) => s.url)),
    ...(added ?? []).flatMap((r) => ((r.data as { sources?: { url: string }[] }).sources ?? []).map((s) => s.url)),
  ]);
  const incidents = stories.filter((s) => possibleIncident(s.title) && !recorded.has(s.url));
  const newRef = `admin-${(added?.length ?? 0) + 1}`;

  const counts = { site: stories.length, incidents: incidents.length, struck: struck.length };
  const rows = tab === "site" ? stories : tab === "incidents" ? incidents : struck.slice(0, 200);
  const last = runs[0];
  const errors = index?.feedErrors ?? [];

  const list = (
    <ul className="mt-4 divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
      {rows.map((s) => {
        const date = s.published_at;
        const type = tab === "incidents" ? possibleIncident(s.title) : null;
        // A story struck before whole records were kept has no date to go back to.
        const tickable = tab === "site" || (tab === "struck" && Boolean(date));
        return (
          <li key={s.url} className="flex items-start gap-3 py-3">
            {tab !== "incidents" ? <input type="checkbox" name="url" value={s.url} disabled={!tickable} aria-label={`Pick “${s.title}”`} className="mt-1 size-4 shrink-0 cursor-pointer accent-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-30" /> : null}
            <div className="min-w-0 flex-1">
              <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1.5 text-[0.90625rem] font-medium leading-snug hover:text-[var(--accent)]">
                {s.title}
                <ArrowSquareOutIcon size={13} className="mt-1 shrink-0" aria-hidden="true" />
              </a>
              {s.summary && tab !== "struck" ? <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-5 text-[var(--ink-3)]">{s.summary}</p> : null}
              <p className="mt-1 text-xs text-[var(--ink-mute)]">{[s.source, date ? ago(date) : null, "reason" in s ? (s as Struck).reason : null].filter(Boolean).join(" · ")}</p>
            </div>
            {type ? (
              <Link href={addIncidentHref(blankIncident(newRef, { type, date: manilaDay(date!), title: s.title, source: { outlet: s.source!, url: s.url, title: s.title, date: manilaDay(date!) } }))} className="btn btn-secondary btn-sm">
                <PlusIcon size={13} weight="bold" aria-hidden="true" /> Add incident
              </Link>
            ) : null}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div>
      <PageHeader
        title="News"
        description="Headlines about the Bangsamoro, read from the outlets’ feeds at about 5am, 9am, 12nn, 3pm and 9pm and put on the site by themselves. Strike what is not about the region; nothing is deleted, and a struck story can be put back."
      />

      <section className="panel mb-6" aria-label="Fetching">
        <div className="px-[1.125rem] py-3.5">
          <JobForm
            action={fetchNow}
            button={
              <>
                <ArrowsClockwiseIcon size={13} weight="bold" aria-hidden="true" /> Run now
              </>
            }
            bar={
              <p className="text-[0.8125rem] text-[var(--ink-3)]">
                {index?.generatedAt ? `Last brought something new ${ago(index.generatedAt)}` : "Nothing read yet"}
              </p>
            }
          />
        </div>
        {!canStartJobs() ? (
          <p className="border-t border-[var(--rule)] px-[1.125rem] py-3 text-[0.8125rem] text-[var(--ink-3)]">
            Run now and striking need a GitHub token on the admin’s Vercel project (GITHUB_TOKEN, Actions read and write). The schedule runs without it.
          </p>
        ) : null}
        {errors.length ? (
          <details className="border-t border-[var(--rule)] px-[1.125rem] py-3 text-[0.8125rem] text-[var(--ink-3)]">
            <summary className="cursor-pointer">
              {errors.length} {errors.length === 1 ? "feed" : "feeds"} could not be read that time
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
          </details>
        ) : null}
        {last ? (
          <ul className="border-t border-[var(--rule)] px-[1.125rem] py-3 text-[0.8125rem] text-[var(--ink-3)]">
            {runs.map((r) => {
              const [tone, label] = runResult(r);
              return (
                <li key={r.id} className="flex items-center justify-between gap-4 py-1">
                  <a href={r.html_url} target="_blank" rel="noreferrer" className="hover:text-[var(--accent)]">
                    {ago(r.run_started_at)} · {r.event === "schedule" ? "on schedule" : "run by hand"}
                  </a>
                  <span className={`pill ${tone}`}>{label}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="border-t border-[var(--rule)] px-[1.125rem] py-3 text-[0.8125rem] text-[var(--ink-3)]">
            GitHub did not list the runs. <a href={actionsUrl("fetch-news.yml")} target="_blank" rel="noreferrer" className="underline">See them there</a>.
          </p>
        )}
      </section>

      <div className="mb-5 inline-flex flex-wrap rounded-lg bg-[var(--surface-2)] p-1">
        {TABS.map(([t, label]) => (
          <Link
            key={t}
            href={`/news?tab=${t}`}
            aria-current={t === tab ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 text-[0.8125rem] font-medium transition ${t === tab ? "bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-sm)]" : "text-[var(--ink-3)] hover:text-[var(--ink)]"}`}
          >
            {label} <span className="tabular-nums text-[var(--ink-mute)]">{counts[t]}</span>
          </Link>
        ))}
      </div>

      {index && weeks.some((w) => !w) ? (
        <p role="status" className="mb-4 text-[0.8125rem] text-[var(--accent)]">GitHub did not send all of the last 7 days, so some stories are missing below. Reload in a minute.</p>
      ) : null}

      <div className="panel px-[1.125rem] py-4">
        {!rows.length ? (
          <EmptyState icon={NewspaperIcon} title={!index ? "The news could not be read from GitHub" : tab === "incidents" ? "No incidents to look at" : "Nothing here"}>
            {!index ? "Reload in a minute. The site itself is not affected." : null}
          </EmptyState>
        ) : tab === "incidents" ? (
          <>
            <p className="text-[0.8125rem] leading-5 text-[var(--ink-3)]">
              This week’s headlines with the words of a shooting, crash, fire, flood or boat mishap, less those already cited in Incident Watch. Read the story first: some are trials, peace talks or a second report of an incident already there.
            </p>
            {list}
          </>
        ) : (
          <JobForm
            key={tab}
            action={strike}
            button={tab === "site" ? "Strike the ticked" : "Put back the ticked"}
            bar={
              tab === "site" ? (
                <select name="reason" aria-label="Why" className="field !min-h-8 !w-auto !py-1 !text-[0.8125rem]">
                  <option value="off-topic">Not about the region</option>
                  <option value="not-news">Not a news report</option>
                  <option value="copy">A copy of another story</option>
                </select>
              ) : (
                <input type="hidden" name="reason" value="restore" />
              )
            }
          >
            {list}
          </JobForm>
        )}
      </div>
    </div>
  );
}
