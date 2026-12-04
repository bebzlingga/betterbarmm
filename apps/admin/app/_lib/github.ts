/* ============================================================
   The repository, through GitHub's API

   The sites are built from datasets/, and the jobs that change it run in GitHub Actions, so the admin starts a job
   and reads what is there now. Reading works without a token, at GitHub's 60 requests an hour. Starting a job needs one
   on the admin's Vercel project:
     GITHUB_TOKEN       fine-grained, this repository only, Actions read and write
     GITHUB_REPOSITORY  optional; "bebzlingga/betterbarmm" when not set
   ============================================================ */

const REPO = process.env.GITHUB_REPOSITORY || "bebzlingga/betterbarmm";
const API = `https://api.github.com/repos/${REPO}`;

const headers = (accept = "application/vnd.github+json") => ({
  Accept: accept,
  "X-GitHub-Api-Version": "2022-11-28",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
});

export const canStartJobs = () => Boolean(process.env.GITHUB_TOKEN);
export const actionsUrl = (workflow: string) => `https://github.com/${REPO}/actions/workflows/${workflow}`;

export type JobState = { message: string | null; ok: boolean };

/** Start a workflow on main. `started` is what to tell the editor when GitHub takes it. */
export async function startJob(workflow: string, started: string, inputs?: Record<string, string>): Promise<JobState> {
  if (!canStartJobs()) return { ok: false, message: `The admin has no GITHUB_TOKEN, so it cannot start this. Run ${workflow} in GitHub Actions instead.` };
  try {
    const res = await fetch(`${API}/actions/workflows/${workflow}/dispatches`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ ref: "main", inputs }),
      signal: AbortSignal.timeout(15_000),
    });
    return res.ok ? { ok: true, message: started } : { ok: false, message: `GitHub refused (${res.status}). Run ${workflow} in GitHub Actions instead.` };
  } catch {
    return { ok: false, message: "GitHub did not answer. Try again in a minute." };
  }
}

/** A JSON file as it is on main now, or null. Past the API's hourly limit, the public copy, which can be 5 minutes old. */
export async function readRepoJson<T>(path: string): Promise<T | null> {
  const tries = [
    () => fetch(`${API}/contents/${path}?ref=main`, { headers: headers("application/vnd.github.raw+json"), next: { revalidate: 30 }, signal: AbortSignal.timeout(15_000) }),
    () => fetch(`https://raw.githubusercontent.com/${REPO}/main/${path}`, { next: { revalidate: 30 }, signal: AbortSignal.timeout(15_000) }),
  ];
  for (const get of tries) {
    try {
      const res = await get();
      if (res.ok) return (await res.json()) as T;
    } catch {}
  }
  return null;
}

export type JobRun = { id: number; event: string; status: string; conclusion: string | null; run_started_at: string; updated_at: string; html_url: string };

/** A workflow's latest runs, newest first; empty when GitHub will not say. */
export async function jobRuns(workflow: string, n: number): Promise<JobRun[]> {
  try {
    const res = await fetch(`${API}/actions/workflows/${workflow}/runs?per_page=${n}`, { headers: headers(), next: { revalidate: 15 }, signal: AbortSignal.timeout(15_000) });
    return res.ok ? ((await res.json()) as { workflow_runs: JobRun[] }).workflow_runs : [];
  } catch {
    return [];
  }
}
