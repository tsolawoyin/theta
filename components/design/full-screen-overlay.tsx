"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/**
 * Full-screen takeover used for focused, single-purpose flows (create bank,
 * edit bank details). It covers the viewport, animates in, locks page scroll
 * and closes on Escape.
 *
 * It is rendered in a portal on `document.body` on purpose: the overlay is
 * usually declared inside the tree of its trigger (which can live in a
 * `pointer-events-none` wrapper, a scroller or a transformed container).
 * Inheriting those styles would make the whole overlay click-through, so
 * clicks meant for the form would land on the elements underneath it.
 */
export default function FullScreenOverlay({
  open,
  onOpenChange,
  children,
  className,
  label,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  const [mounted, setMounted] = useState(false);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Portaled popovers (e.g. the question-type menu) own Escape handling.
      // Letting them close first avoids closing the whole overlay with them.
      if (event.target instanceof Element && event.target.closest("[data-overlay-focus-exempt]")) {
        return;
      }
      event.stopPropagation();
      onOpenChange(false);
    };

    // Capture phase: the overlay wins over handlers deeper in the tree.
    document.addEventListener("keydown", onKeyDown, true);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const previouslyFocused = document.activeElement as HTMLElement | null;

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onOpenChange]);

  // Move focus into the overlay unless something inside it already took it
  // (the title field autofocuses itself when creating a bank).
  useEffect(() => {
    if (!open) return;
    const overlay = overlayRef.current;
    if (!overlay) return;
    if (overlay.contains(document.activeElement)) return;
    overlay.focus();
  }, [open]);

  // Keep focus inside the overlay. A menu that is closing right before the
  // overlay opens (e.g. "Edit details" in a card menu) restores focus to its
  // trigger, which would otherwise leave the keyboard outside the form.
  useEffect(() => {
    if (!open) return;
    const overlay = overlayRef.current;
    if (!overlay) return;

    let lastFocusedInside: HTMLElement | null = null;

    const onFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement)) return;
      const target = event.target;
      // Popups rendered in a portal are outside the overlay in the DOM but are
      // still part of this flow. Keep their focus instead of pulling it back.
      if (target.closest("[data-overlay-focus-exempt]")) return;
      if (overlay.contains(target)) {
        lastFocusedInside = target;
        return;
      }
      // Focus escaped the overlay — pull it back to where it was.
      const fallback = overlay.querySelector<HTMLElement>(
        "input, textarea, select, [contenteditable='true']",
      );
      const target2 =
        lastFocusedInside && overlay.contains(lastFocusedInside)
          ? lastFocusedInside
          : (fallback ?? overlay);
      target2.focus();
    };

    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, [open]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      // Keep interactions inside the overlay: the React tree the overlay is
      // declared in can sit inside clickable cards, and React events bubble
      // through that tree even though the DOM lives on `document.body`.
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        "fixed inset-0 z-[100] flex flex-col bg-background pointer-events-auto",
        "animate-in fade-in-0 slide-in-from-bottom-4 duration-300 ease-out",
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  );
}
