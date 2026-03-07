"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function SyncButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <Button
        onClick={async () => {
          setLoading(true);
          setMessage(null);
          const response = await fetch("/api/sync", { method: "POST" });
          setLoading(false);

          if (!response.ok) {
            setMessage("Sync request failed.");
            return;
          }

          setMessage("Manual sync enqueued.");
        }}
        disabled={loading}
      >
        {loading ? "Queueing..." : "Sync now"}
      </Button>
      {message ? <p className="text-xs text-slate-500">{message}</p> : null}
    </div>
  );
}
