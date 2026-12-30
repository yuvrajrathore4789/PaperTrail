"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Status } from "../lib/domain";
import type { Action } from "../lib/rules";

const NAME_KEY = "papertrail.name";

export function OrderActions({ reference, stage, version }: { reference: string; stage: Status; version: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (stage === "DELIVERED") return null;

  async function send(action: Action) {
    // Ask once and remember; "Change name" is on the orders page.
    const actor = localStorage.getItem(NAME_KEY) ?? window.prompt("Your name (recorded in history):")?.trim();
    if (!actor) return;
    localStorage.setItem(NAME_KEY, actor);

    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(reference)}/actions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, actor, expectedVersion: version }),
      });
      if (!response.ok) setError((await response.json()).error);
      router.refresh();
    } catch {
      setError("Could not reach the server. Reload to check whether the change was saved.");
    } finally {
      setBusy(false);
    }
  }

  function hold() {
    const reason = window.prompt("Why is this order on hold?");
    if (reason !== null) send({ type: "hold", reason });
  }

  return (
    <div className="actions">
      {stage === "ON_HOLD" ? (
        <button disabled={busy} onClick={() => send({ type: "resume" })}>Take off hold</button>
      ) : (
        <>
          <button disabled={busy} onClick={() => send({ type: "advance" })}>Next stage</button>
          <button disabled={busy} onClick={hold}>Hold</button>
        </>
      )}
      {error && <span className="error" role="alert">{error}</span>}
    </div>
  );
}

export function ChangeName() {
  return (
    <button type="button" onClick={() => localStorage.removeItem(NAME_KEY)} title="You will be asked on your next change">
      Change name
    </button>
  );
}