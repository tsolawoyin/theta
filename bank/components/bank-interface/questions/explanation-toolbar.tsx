import { Editor } from "@tiptap/react";
import ToolbarButton from "@/editor/add-ons/toobar";
import { cn } from "@/lib/utils";
import TextColorPicker from "@/editor/add-ons/text-color";
import HighlightPicker from "@/editor/add-ons/highlighter";

interface MainToolbarProps {
  editor: Editor | null;
  className?: string;
}

/** Flat toolbar cell — matches the mockup's divided, borderless buttons. */
const cell = cn(
  "h-10 flex-1 rounded-lg border-0 border-r border-border bg-card px-0 text-[14px] font-medium text-foreground transition-colors hover:bg-muted data-pressed:bg-muted data-pressed:text-foreground dark:bg-card",
);

export default function ExplanationToolbar({
  editor,
  className,
}: MainToolbarProps) {
  if (!editor) return null;
  return (
    <div
      role="toolbar"
      aria-label="Explanation formatting"
      className={cn(className, "flex w-full items-stretch bg-card")}
    >
      <ToolbarButton
        editor={editor}
        label="Bold"
        isActive={() => editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={cell}
      >
        <span className="font-semibold">B</span>
      </ToolbarButton>

      <ToolbarButton
        editor={editor}
        label="Italic"
        isActive={() => editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={cell}
      >
        <span className="italic">I</span>
      </ToolbarButton>

      <ToolbarButton
        editor={editor}
        label="Underline"
        isActive={() => editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        className={cell}
      >
        <span className="underline">U</span>
      </ToolbarButton>

      <ToolbarButton
        editor={editor}
        label="Strikethrough"
        isActive={() => editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        className={cell}
      >
        <span className="line-through">S</span>
      </ToolbarButton>

      <TextColorPicker editor={editor} className={cell} />
      <HighlightPicker editor={editor} className={cn(cell, "border-r-0")} />
    </div>
  );
}
