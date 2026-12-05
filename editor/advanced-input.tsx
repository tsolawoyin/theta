"use client";
import "./editor.css";
import "./code-block.css";
import useEditorInt from "./use-editor";
import { Editor, EditorContent } from "@tiptap/react";
import { Suspense, useEffect } from "react";
import { cn } from "@/lib/utils";
import { TableOfContentData } from "@tiptap/extension-table-of-contents";

interface InputBoxProp {
  defaultContent: string | null;
  minHeight?: number;
  maxHeight?: number;
  showToolbar?: boolean;
  showPreview?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  limit?: number;
  parseMath?: boolean;
  className?: string;
  editable?: boolean;
  ariaLabel?: string;
  setIsEditable?: () => void;
  setEditor?: (editor: Editor) => void;
  updater?: (content: string) => void;
  getText?: (text: string) => void;
  getJson?: (json: any) => void;
  getToc?: (toc: TableOfContentData) => void;
}

export default function InputBox(props: InputBoxProp) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className={cn(
            props.className,
            "flex items-center text-muted-foreground",
          )}
          style={{ minHeight: props.minHeight }}
        >
          {props.placeholder}
        </div>
      }
    >
      <InputBoxContent {...props} />
    </Suspense>
  );
}

function InputBoxContent({
  defaultContent,
  minHeight = 1, // this is still kept
  maxHeight,
  showToolbar = true,
  showPreview = false,
  placeholder,
  limit,
  autoFocus,
  parseMath = true,
  className,
  editable = true,
  ariaLabel,
  setEditor,
  setIsEditable,
  updater,
  getText,
  getJson,
  getToc,
}: InputBoxProp) {
  const { editor, count, content, text, toc } = useEditorInt(
    defaultContent ?? "",
    placeholder,
    parseMath,
    minHeight,
    autoFocus,
    limit,
    editable,
    ariaLabel,
  );

  useEffect(() => {
    if (updater) updater(content);
    if (getText) getText(text);
  }, [content, text]);

  useEffect(() => {
    // The editor instance can be destroyed before this effect re-runs (e.g.
    // on a remount/fast-refresh reconnection), and a destroyed tiptap editor
    // throws on .commands — optional chaining only guards a null editor.
    if (defaultContent) return;
    if (!editor || editor.isDestroyed) return;
    editor.commands.clearContent();
  }, [defaultContent, editor]);

  useEffect(() => {
    if (setEditor && editor && !editor.isDestroyed) setEditor(editor);
  }, [editor]);

  useEffect(() => {
    if (getToc) getToc(toc);
  }, [toc]);

  if (!editor) return null;

  return (
    <div
      className={cn(className, "scrollbar-none overflow-auto")}
      onClick={() => {
        if (setIsEditable) setIsEditable();
      }}
    >
      <EditorContent editor={editor} />
    </div>
  );
}