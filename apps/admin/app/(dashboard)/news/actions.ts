"use server";

import { revalidatePath } from "next/cache";
import { requireEditor } from "../../_lib/auth";
import { startJob, type JobState } from "../../_lib/github";

/** Read the feeds now; the same job runs by itself five times a day. */
export async function fetchNow(): Promise<JobState> {
  await requireEditor();
  const state = await startJob("fetch-news.yml", "Started. New stories are on the site in about 15 minutes.");
  revalidatePath("/news");
  return state;
}

const REASONS = ["off-topic", "not-news", "copy", "restore"];

/** Take the ticked stories off the news, or put them back. */
export async function strike(form: FormData): Promise<JobState> {
  await requireEditor();
  const reason = String(form.get("reason"));
  const urls = form.getAll("url").map(String).filter((u) => /^https?:\/\//.test(u));
  if (!REASONS.includes(reason)) return { ok: false, message: "Pick a reason." };
  if (!urls.length) return { ok: false, message: "Tick at least one story." };
  // GitHub takes 65,535 characters of inputs a run.
  if (urls.length > 100) return { ok: false, message: "100 stories at most at a time." };
  const many = `${urls.length} ${urls.length === 1 ? "story" : "stories"}`;
  const state = await startJob("strike-news.yml", `${reason === "restore" ? "Putting back" : "Striking"} ${many}. Off this list in about a minute, and the site follows when it rebuilds.`, { urls: JSON.stringify(urls), reason });
  revalidatePath("/news");
  return state;
}
