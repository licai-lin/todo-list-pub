"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { AuthForm } from "@/components/auth-form";
import { TaskManager } from "@/components/task-manager";
import { supabase, supabaseConfigError } from "@/lib/supabase-client";

export function Dashboard({
  onOpenImage,
}: {
  onOpenImage: (src: string, title: string) => void;
}) {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const client = supabase;

    const loadSession = async () => {
      const currentSession = await client.auth.getSession();
      setSession(currentSession.data.session);
    };

    void loadSession();

    const { data: authListener } = client.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    if (!supabase) {
      return;
    }

    await supabase.auth.signOut();
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-3xl rounded-[28px] border border-white/10 bg-slate-950/80 p-6 shadow-soft backdrop-blur md:p-10">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.35em] text-cyan-300">
              Stay Organized
            </p>
            <h1 className="text-3xl font-semibold text-slate-100">Todo Workspace</h1>
            <p className="mt-2 text-sm text-slate-400">
              Capture tasks, update progress, and keep your latest priorities in one place.
            </p>
          </div>
          {session ? (
            <button
              className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-white/10"
              onClick={() => void logout()}
              type="button"
            >
              Log Out
            </button>
          ) : null}
        </div>

        {supabaseConfigError ? (
          <div className="rounded-3xl border border-amber-400/30 bg-amber-500/10 p-5 text-amber-100">
            <h2 className="text-lg font-semibold">Supabase Setup Required</h2>
            <p className="mt-2 text-sm text-amber-50/90">{supabaseConfigError}</p>
          </div>
        ) : session ? (
          <TaskManager onOpenImage={onOpenImage} session={session} />
        ) : (
          <AuthForm />
        )}
      </section>
    </main>
  );
}
