"use client";

import { type ChangeEvent, type SubmitEvent, useState } from "react";
import { supabase } from "@/lib/supabase-client";

export function AuthForm() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!supabase) {
      return;
    }

    setMessage("");

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });

      if (error) {
        setMessage(error.message);
        return;
      }

      setMessage("Account created. Check your inbox to confirm your email.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Signed in.");
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-100">
          {isSignUp ? "Create your account" : "Sign in"}
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Use your Supabase credentials to access the task board.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Email</span>
          <input
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-cyan-400 focus:bg-white/10"
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setEmail(event.target.value)
            }
            placeholder="you@example.com"
            type="email"
            value={email}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">
            Password
          </span>
          <input
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-cyan-400 focus:bg-white/10"
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setPassword(event.target.value)
            }
            placeholder="Your password"
            type="password"
            value={password}
          />
        </label>

        <button
          className="w-full rounded-2xl bg-cyan-400 px-4 py-3 font-medium text-slate-950 transition hover:bg-cyan-300"
          type="submit"
        >
          {isSignUp ? "Create account" : "Sign in"}
        </button>
      </form>

      <button
        className="mt-4 text-sm font-medium text-cyan-300 underline-offset-4 hover:underline"
        onClick={() => setIsSignUp((current) => !current)}
        type="button"
      >
        {isSignUp ? "Switch to sign in" : "Switch to sign up"}
      </button>

      {message ? (
        <p className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
          {message}
        </p>
      ) : null}
    </div>
  );
}
