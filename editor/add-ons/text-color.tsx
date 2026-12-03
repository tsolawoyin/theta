import { useEffect, useState } from "react";
import { Check, Palette, Pipette } from "lucide-react";
import { Editor, useEditorState } from "@tiptap/react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TextColorPickerProps {
  editor: Editor;
  className?: string;
}

const TEXT_COLORS = [
  { value: "#000000", name: "Black" },
  { value: "#374151", name: "Slate" },
  { value: "#6B7280", name: "Gray" },
  { value: "#DC2626", name: "Red" },
  { value: "#EA580C", name: "Orange" },
  { value: "#CA8A04", name: "Yellow" },
  { value: "#16A34A", name: "Green" },
  { value: "#2563EB", name: "Blue" },
  { value: "#7C3AED", name: "Purple" },
  { value: "#DB2777", name: "Pink" },
];

export default function TextColorPicker({
  editor,
  className,
}: TextColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [customColor, setCustomColor] = useState("#000000");

  const currentColor = useEditorState({
    editor,
    selector: ({ editor }) => editor.getAttributes("textStyle").color || null,
  });

  useEffect(() => {
    if (currentColor) {
      setCustomColor(currentColor);
    }
  }, [currentColor]);

  const applyColor = (color: string) => {
    setCustomColor(color);
    editor.chain().focus().setColor(color).run();
    setOpen(false);
  };

  const removeColor = () => {
    editor.chain().focus().unsetColor().run();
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
            aria-label={currentColor ? "Text color, active" : "Text color"}
            className={cn(
              "relative h-8 w-8 p-0 bg-popover",
              className,
            )}
          />
        }
      >
        <Palette size={16} style={{ color: currentColor ?? undefined }} />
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
          {/* Default / no-color, then presets — one grid, one mental model */}
          <div className="grid grid-cols-6 gap-1.5">
            <button
              type="button"
              title="Default"
              aria-label="Default text color"
              aria-pressed={!currentColor}
              onMouseDown={(event) => event.preventDefault()}
              onClick={removeColor}
              className="relative flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground transition hover:scale-110 hover:border-foreground/40 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
            >
              <span className="absolute inset-0 rounded-full bg-[linear-gradient(to_top_right,transparent_calc(50%-0.5px),currentColor,transparent_calc(50%+0.5px))]" />
            </button>

            {TEXT_COLORS.map(({ value, name }) => {
              const selected =
                currentColor?.toLowerCase() === value.toLowerCase();

              return (
                <button
                  key={value}
                  type="button"
                  title={name}
                  aria-label={`Text color ${name}`}
                  aria-pressed={selected}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyColor(value)}
                  className="relative flex h-7 w-7 items-center justify-center rounded-full border border-border transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  style={{ backgroundColor: value }}
                >
                  {selected && <Check size={13} className="text-primary-foreground" />}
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
                aria-label="Custom text color"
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
