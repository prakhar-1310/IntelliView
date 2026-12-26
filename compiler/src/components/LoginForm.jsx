"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "./useAction";

export default function LoginForm() {
  const router = useRouter();
  const { run, isBusy, error } = useAction();
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (await run("/api/login", { body: { password } })) router.refresh();
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="card w-full max-w-sm space-y-5">
        <div>
          <h1 className="text-2xl text-primary">IntelliView Compiler</h1>
          <p className="text-sm text-black/60 mt-1">Admin login</p>
        </div>
        <div>
          <label htmlFor="password" className="label mb-2">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input"
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
        <button disabled={isBusy} className="btn btn-primary w-full">
          {isBusy ? "Logging in..." : "Log in"}
        </button>
      </form>
    </main>
  );
}
