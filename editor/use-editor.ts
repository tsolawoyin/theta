import { useEditor } from "@tiptap/react";
import { useState, useEffect } from "react";
import StarterKit from "@tiptap/starter-kit";
import MathExtension from "@aarkue/tiptap-math-extension";
import { Placeholder, CharacterCount } from "@tiptap/extensions";
import Highlight from "@tiptap/extension-highlight";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import { BulletList, ListItem, OrderedList } from "@tiptap/extension-list";
import Link from "@tiptap/extension-link";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { lowlight } from "./lowlight";
import {
  CodeBlockIndent,
  handleCodeBlockOutdent,
  handleMobileCodeBlockNewline,
} from "./code-indent";
import {
  TableOfContentData,
  TableOfContents,
  getHierarchicalIndexes,
} from "@tiptap/extension-table-of-contents";

export default function useEditorInt(
  defaultContent: string,
  placeholder: string = "Type stuff",
  parseMath: boolean,
  minHeight?: number,
  autoFocus?: boolean,
  limit?: number,
  editable?: boolean,
  ariaLabel?: string,
  reset?: boolean,
) {
  const [content, setContent] = useState(defaultContent);
  const [text, setText] = useState("");

  const [count, setCount] = useState<number>(content.length);
  const [toc, setToc] = useState<TableOfContentData>([]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: false, // you're adding Link separately
        bulletList: false, // you're adding these via ListKit / individual imports
        orderedList: false,
        listItem: false,
        codeBlock: false, // replaced by the lowlight-highlighted code block below
      }),
      CodeBlockLowlight.configure({
        lowlight,
        enableTabIndentation: true,
        tabSize: 2,
      }),
      CodeBlockIndent,
      ...(parseMath ? [MathExtension.configure({})] : []),
      Placeholder.configure({
        placeholder: placeholder,
      }),
      CharacterCount.configure({
        limit,
      }),
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color.configure({
        types: ["textStyle"],
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      BulletList,
      OrderedList,
      ListItem,
      Link.configure({
        openOnClick: false, // don't navigate away while editing
        autolink: true, // auto-detect pasted URLs and typed www./http(s):// text
        linkOnPaste: true, // turn pasted URLs into links automatically
        HTMLAttributes: {
          class: "text-primary underline underline-offset-2 cursor-pointer",
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
      TableOfContents.configure({
        getIndex: getHierarchicalIndexes,
        onUpdate(content) {
          setToc(content);
        },
      }),
    ],

    editorProps: {
      attributes: {
        ...(ariaLabel ? { "aria-label": ariaLabel } : {}),
        style: `min-height: ${minHeight}px`,
        // Keep the virtual keyboard's autocorrect/suggestion strip away from
        // the contenteditable. When it spell-checks the last word it
        // consumes the Enter key (Gboard quirk — the same bug that hit
        // Obsidian) and no newline is ever created. Spellcheck adds no value
        // in a rich-text/code editor; it only breaks the return key.
        spellcheck: "false",
        autocorrect: "off",
        autocapitalize: "off",
        "data-gramm": "false",
      },

      handleKeyDown: (view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === "a") {
          if (!editor || editor.isDestroyed) return false;
          event.preventDefault();
          editor.commands.selectAll();
          return true;
        }

        if (handleCodeBlockOutdent(view, event)) return true;
      },

      handleDOMEvents: {
        beforeinput(view, event) {
          return handleMobileCodeBlockNewline(view, event as InputEvent);
        },
      },

      handleClick(view, pos, event) {
        const target = event.target as HTMLElement;
        const anchor = target.closest("a");
        if (anchor) {
          event.preventDefault();
          return true; // tell ProseMirror the click was handled
        }
        return false;
      },
    },
    content: defaultContent,
    editable,
    autofocus: autoFocus ? "end" : false,
    immediatelyRender: false,
  });

  useEffect(() => {
    if (!editor) return;

    const sync = () => {
      // The editor may be destroyed (this.version sets schema to null on
      // destroy), so guard against reads that would throw on a null schema.
      if (!editor || editor.isDestroyed || !editor.schema) return;
      const text = editor.getText();
      setContent(editor.getHTML());
      setCount(text.length);
      setText(text);
    };

    sync(); // initial sync — covers the mount case
    editor.on("update", sync);

    return () => {
      editor.off("update", sync);
    };
  }, [editor]);

  useEffect(() => {
    if (editor && !editor.isDestroyed && editor.isEditable !== editable) {
      editor.setEditable(editable as boolean);
    }
  }, [editable, editor]);

  return {
    editor,
    count,
    content,
    text,
    toc,
    setText,
    setContent,
  };
}