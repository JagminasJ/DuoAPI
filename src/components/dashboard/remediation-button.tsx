"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

type Props = {
  actionType: string;
  accountId: string;
  targetUserId?: string;
  targetGroupId?: string;
  label: string;
  confirmText: string;
};

export function RemediationButton({
  actionType,
  accountId,
  targetUserId,
  targetGroupId,
  label,
  confirmText,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-1">
      <Button
        variant="secondary"
        onClick={async () => {
          if (!window.confirm(confirmText)) {
            return;
          }

          setLoading(true);
          setMessage(null);

          const response = await fetch("/api/remediation", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              actionType,
              accountId,
              targetUserId,
              targetGroupId,
            }),
          });

          setLoading(false);

          if (!response.ok) {
            setMessage("Request failed");
            return;
          }

          setMessage("Queued");
        }}
        disabled={loading}
      >
        {loading ? "Queueing..." : label}
      </Button>
      {message ? <p className="text-xs text-slate-500">{message}</p> : null}
    </div>
  );
}
