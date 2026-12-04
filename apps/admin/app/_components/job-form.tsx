"use client";

import { useActionState } from "react";
import type { JobState } from "../_lib/github";

/** A form that starts a GitHub job and says what GitHub answered beside its button, which stays in view over a long list. */
export function JobForm({ action, button, className, children, bar }: { action: (form: FormData) => Promise<JobState>; button: React.ReactNode; className?: string; children?: React.ReactNode; /** Fields that sit beside the button. */ bar?: React.ReactNode }) {
  const [state, submit, pending] = useActionState<JobState, FormData>((_, form) => action(form), { message: null, ok: false });
  return (
    <form action={submit} className={className}>
      <div className={`flex flex-wrap items-center justify-end gap-2 ${children ? "sticky top-16 z-10 -my-2 bg-[var(--surface)] py-2" : ""}`}>
        <p role="status" className={`mr-auto text-[0.8125rem] ${state.ok ? "text-[var(--good)]" : "text-[var(--accent)]"}`}>{state.message}</p>
        {bar}
        <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
          {pending ? "Starting…" : button}
        </button>
      </div>
      {children}
    </form>
  );
}
