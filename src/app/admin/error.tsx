"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin-error-boundary]", error.message, error.digest ?? "", error);
  }, [error]);

  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card">
        <h1>Admin page unavailable</h1>
        <p>
          This admin page hit a server error. Reload it. If it stays unavailable, the admin service
          did not finish starting.
        </p>
        {error.digest ? (
          <p className="placeholder-note">Error ref: {error.digest}</p>
        ) : null}
        <button className="button" type="button" onClick={() => reset()}>
          Reload
        </button>
      </section>
    </main>
  );
}
