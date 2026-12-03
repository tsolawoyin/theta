import { Editor } from "@tiptap/react";
import { Toggle } from "@/components/ui/toggle";
import { useEditorState } from "@tiptap/react";

type ToolbarButtonProps = {
  editor: Editor;
  isActive: () => boolean;
  onClick: () => void;
  label: string;
  className?: string;
  children: React.ReactNode;
};

export default function ToolbarButton({
  editor,
  isActive,
  onClick,
  label,
  className,
  children,
}: ToolbarButtonProps) {
  const pressed = useEditorState({
    editor,
    selector: () => isActive(),
  });
  return (
    <Toggle
      aria-label={label}
      size="sm"
      variant="outline"
      pressed={pressed}
      onPressedChange={onClick}
      className={className}
    >
      {children}
    </Toggle>
  );
}
