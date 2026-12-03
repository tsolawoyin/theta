import { useEffect, useState } from "react";
import { Check, Highlighter, Pipette } from "lucide-react";
import { Editor, useEditorState } from "@tiptap/react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HighlightPickerProps {
  editor: Editor;
  className?: string;
}

const HIGHLIGHT_COLORS = [
  { value: "#FFF066", name: "Yellow" },
  { value: "#FFB454", name: "Orange" },
  { value: "#FF8A8A", name: "Red" },
  { value: "#FF8AC7", name: "Pink" },
  { value: "#D9A5FF", name: "Purple" },
  { value: "#8AB4FF", name: "Blue" },
  { value: "#6FE0FF", name: "Sky" },
  { value: "#7DE68C", name: "Green" },
];

export default function HighlightPicker({
  editor,
  className,
}: HighlightPickerProps) {
  const [open, setOpen] = useState(false);
  const [customColor, setCustomColor] = useState("#FEF08A");

  /*
   * Keep the picker in sync with whatever highlight
   * the current selection already has.
   */
  const currentColor = useEditorState({
    editor,
    selector: ({ editor }) => editor.getAttributes("highlight").color || null,
  });

  useEffect(() => {
    if (currentColor) {
      setCustomColor(currentColor);
    }
  }, [currentColor]);

  const applyColor = (color: string) => {
    setCustomColor(color);
    editor.chain().focus().setHighlight({ color }).run();
    setOpen(false);
  };

  const removeHighlight = () => {
    editor.chain().focus().unsetHighlight().run();
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={
              currentColor ? "Highlight color, active" : "Highlight color"
            }
            className={cn(
              "relative h-8 w-8 p-0 bg-popover",
              className,
            )}
          />
        }
      >
        <Highlighter size={16} style={{ color: currentColor ?? undefined }} />
        {currentColor && (
          <span
            className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full ring-1 ring-background"
            style={{ backgroundColor: currentColor }}
          />
        )}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        side="bottom"
        className="w-56 p-3"
        initialFocus={false}
      >
        <div className="space-y-3">
          {/* No-highlight / none swatch first, then presets — one row, one mental model */}
          <div className="grid grid-cols-5 gap-1.5">
            <button
              type="button"
              title="No highlight"
              aria-label="No highlight"
              aria-pressed={!currentColor}
              onMouseDown={(event) => event.preventDefault()}
              onClick={removeHighlight}
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground transition hover:scale-110 hover:border-foreground/40 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
            >
              <span className="absolute inset-0 rounded-full bg-[linear-gradient(to_top_right,transparent_calc(50%-0.5px),currentColor,transparent_calc(50%+0.5px))]" />
            </button>

            {HIGHLIGHT_COLORS.map(({ value, name }) => {
              const selected =
                currentColor?.toLowerCase() === value.toLowerCase();

              return (
                <button
                  key={value}
                  type="button"
                  title={name}
                  aria-label={`Highlight ${name}`}
                  aria-pressed={selected}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyColor(value)}
                  className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  style={{ backgroundColor: value }}
                >
                  {selected && <Check size={14} className="text-foreground" />}
                </button>
              );
            })}
          </div>

          {/* Custom color, inline rather than its own labeled section */}
          <div className="flex items-center gap-2 border-t pt-3">
            <div className="relative h-8 w-8 shrink-0">
              <div
                className="pointer-events-none absolute inset-0 rounded-full border border-border"
                style={{ backgroundColor: customColor }}
              />
              <input
                type="color"
                aria-label="Custom highlight color"
                value={customColor}
                onChange={(event) => {
                  const color = event.target.value;
                  setCustomColor(color);
                  applyColor(color);
                }}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
              <Pipette
                size={12}
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 rounded-full bg-popover p-0.5 text-muted-foreground shadow-sm"
              />
            </div>

            <code className="text-xs text-muted-foreground">
              {customColor.toUpperCase()}
            </code>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
