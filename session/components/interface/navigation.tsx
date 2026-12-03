"use client";

import { ArrowLeft, ArrowRight, Grid2x2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type Session from "@/session/schema/session";

export default function Navigation({
  session,
  position,
  total,
  onNavigate,
  onOpenPalette,
}: {
  session: Session;
  position: number;
  total: number;
  onNavigate: (session: Session) => void;
  onOpenPalette: () => void;
}) {
  const canPrev = session.prev().moved;
  const canNext = session.next().moved;

  const move = (direction: "prev" | "next") => {
    const result = session.navigate(direction);
    if (result.moved) onNavigate(result.session);
  };

  return (
    <nav
      aria-label="Question navigation"
      className="sticky bottom-0 z-10 mt-auto flex items-center gap-2 border-t border-border bg-background/95 py-3 backdrop-blur"
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={!canPrev}
        onClick={() => move("prev")}
        aria-label="Previous question"
        className="size-14 shrink-0 rounded-2xl"
      >
        <ArrowLeft className="size-5" />
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={onOpenPalette}
        className="h-14 min-w-0 flex-1 gap-2 rounded-2xl bg-card text-[15px] font-semibold tabular-nums"
      >
        <Grid2x2 className="size-5" />
        {position} / {total}
      </Button>

      <Button
        type="button"
        disabled={!canNext}
        onClick={() => move("next")}
        className="h-14 w-[108px] shrink-0 gap-1.5 rounded-2xl text-[15px] font-semibold"
      >
        Next
        <ArrowRight className="size-5" />
      </Button>
    </nav>
  );
}
