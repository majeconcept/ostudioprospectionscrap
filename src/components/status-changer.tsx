"use client";

import { useTransition } from "react";
import { updateProspectStatus } from "@/lib/actions";
import { PIPELINE_STATUSES, PIPELINE_STATUS_ORDER, getPipelineColor } from "@/lib/constants";
import { type PipelineStatus } from "@/generated/prisma/client";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatusChanger({
  prospectId,
  currentStatus,
}: {
  prospectId: string;
  currentStatus: PipelineStatus;
}) {
  const [isPending, startTransition] = useTransition();

  const handleClick = (status: PipelineStatus) => {
    if (status === currentStatus) return;
    startTransition(async () => {
      await updateProspectStatus(prospectId, status);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {PIPELINE_STATUS_ORDER.map((status) => {
        const isActive = status === currentStatus;
        return (
          <Button
            key={status}
            variant={isActive ? "default" : "outline"}
            size="sm"
            disabled={isPending}
            onClick={() => handleClick(status as PipelineStatus)}
            className={cn(
              "justify-start",
              isActive && `${getPipelineColor(status)} text-white border-0 hover:opacity-90`,
            )}
          >
            {isPending ? (
              <Loader2 className="h-3 w-3 mr-2 animate-spin" />
            ) : null}
            {PIPELINE_STATUSES[status as keyof typeof PIPELINE_STATUSES]}
          </Button>
        );
      })}
    </div>
  );
}
