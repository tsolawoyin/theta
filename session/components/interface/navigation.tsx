"use client";

import { ArrowLeft, ArrowRight, Check, LayoutGrid } from "lucide-react";

import { Button } from "@/components/ui/button";
import type Session from "@/session/schema/session";

export default function Navigation({
  session,
  position,
  total,
  onNavigate,
  onOpenPalette,
  canCheck = false,
  onCheck,
}: {
  session: Session;
  position: number;
  total: number;
  onNavigate: (session: Session) => void;
  onOpenPalette: () => void;
  canCheck?: boolean;
  onCheck?: () => void;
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
      className="mt-auto flex shrink-0 items-center gap-2.5 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={!canPrev}
        onClick={() => move("prev")}
        aria-label="Previous question"
        className="size-14 shrink-0 rounded-[18px]"
      >
        <ArrowLeft className="size-5" />
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={onOpenPalette}
        className="h-14 min-w-0 flex-1 gap-2 rounded-[18px] bg-card text-[15px] font-bold tabular-nums"
      >
        <LayoutGrid className="size-[18px]" />
        <span>
          {position} / {total}
        </span>
      </Button>

      {canCheck ? (
        <Button
          type="button"
          onClick={onCheck}
          className="h-14 w-[108px] shrink-0 gap-1.5 rounded-[18px] text-base font-bold"
        >
          Check
          <Check className="size-[18px]" />
        </Button>
      ) : (
        <Button
          type="button"
          disabled={!canNext}
          onClick={() => move("next")}
          className="h-14 w-[108px] shrink-0 gap-1.5 rounded-[18px] text-base font-bold"
        >
          Next
          <ArrowRight className="size-[18px]" />
        </Button>
      )}
    </nav>
  );
}
