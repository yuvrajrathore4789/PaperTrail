"use client";

import { useState, type FormEvent } from "react";
import type { CustomerStatus } from "../../lib/customer";

export default function StatusPage() {
  const [result, setResult] = useState<CustomerStatus | null>(null);
  const [error, setError] = useState("");

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setResult(null);
    setError("");
    try {
      const response = await fetch("/api/status", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (response.ok) setResult(data);
      else setError(data.error);
    } catch {
      setError("Something went wrong. Please try again.");
    }
  }

  return (
    <>
      <h1>Where is my order?</h1>
      <form onSubmit={check}>
        <input name="reference" placeholder="Order reference, e.g. PT-1001" aria-label="Order reference" required />
        <input name="email" type="email" placeholder="Your email" aria-label="Email" required />
        <button>Check</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {result && (
        <section>
          <h2>{result.service} ({result.reference})</h2>
          <p><strong>{result.message}</strong></p>
          {result.timing && <p>{result.timing}</p>}
          <ol className="steps">
            {result.steps.map((s) => (
              <li key={s.label} className={s.current ? "done current" : s.done ? "done" : ""}>{s.label}</li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}