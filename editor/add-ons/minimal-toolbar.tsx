import { Editor } from "@tiptap/react";
import ToolbarButton from "./toobar";
import { cn } from "@/lib/utils";

import {
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  List,
  ListOrdered,
  ListTodo,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  RemoveFormatting,
  Quote,
} from "lucide-react";

interface MainToolbarProps {
  editor: Editor | null;
  className: string;
}

export default function MinimalToolbar({ editor, className }: MainToolbarProps) {
  if (!editor) return null;
  return (
    <div className={cn(className, "flex w-full flex-wrap items-center gap-1")}>
      {/* 1. History (Undo / Redo) */}
      {/* <div className="flex items-center gap-1 shrink-0">
        <ToolbarButton
          editor={editor}
          label="Undo"
          isActive={() => false}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          label="Redo"
          isActive={() => false}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>
      </div> */}

      {/* 3. Text Formatting */}
      <div className="flex items-center gap-1 shrink-0">
        <ToolbarButton
          editor={editor}
          label="Bold"
          isActive={() => editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          label="Italic"
          isActive={() => editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          label="Underline"
          isActive={() => editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          label="Strikethrough"
          isActive={() => editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="h-4 w-4" />
        </ToolbarButton>
      </div>

      {/* 4. Pickers (Color, Highlight, Images) */}
      {/* <div className="flex items-center gap-1 shrink-0">
        <TextColorPicker editor={editor} />
        <HighlightPicker editor={editor} />
        <ImagePicker editor={editor} />
      </div> */}

      {/* <Divider /> */}

      {/* 5. Lists & Blocks */}
      <div className="flex items-center gap-1 shrink-0">
        <ToolbarButton
          editor={editor}
          label="Bullet List"
          isActive={() => editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          label="Numbered List"
          isActive={() => editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>
      </div>

      {/* <Divider /> */}

      {/* 6. Alignment */}
      {/* <div className="flex items-center gap-1 shrink-0">
        <ToolbarButton
          editor={editor}
          label="Align Left"
          isActive={() => editor.isActive({ textAlign: "left" })}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
        >
          <AlignLeft className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          label="Align Center"
          isActive={() => editor.isActive({ textAlign: "center" })}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
        >
          <AlignCenter className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          label="Align Right"
          isActive={() => editor.isActive({ textAlign: "right" })}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
        >
          <AlignRight className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          editor={editor}
          label="Justify"
          isActive={() => editor.isActive({ textAlign: "justify" })}
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}
        >
          <AlignJustify className="h-4 w-4" />
        </ToolbarButton>
      </div> */}
    </div>
  );
}