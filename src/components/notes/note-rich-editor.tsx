import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";
import { useEffect, useRef, useState } from "react";
import {
  Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2,
  List, ListOrdered, Highlighter, AlignLeft, AlignCenter, AlignRight,
  Undo2, Redo2, BookOpen, Smile, Palette,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import EmojiPicker, { Theme, EmojiStyle } from "emoji-picker-react";

const COLORS = [
  "#fafafa", "#f4d36b", "#f0a04b", "#e85d3a",
  "#c084fc", "#7dd3fc", "#86efac", "#f9a8d4",
];

const SYMBOLS = ["🙏", "✨", "📖", "❤️", "🔥", "🕊️", "✝️", "🌿", "💫", "🎵", "👑", "💎"];

interface Props {
  value: string;
  onChange: (html: string) => void;
}

export function NoteRichEditor({ value, onChange }: Props) {
  const [mounted, setMounted] = useState(false);
  const lastValue = useRef(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        blockquote: {
          HTMLAttributes: { class: "verse-block" },
        },
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value || "<p></p>",
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      lastValue.current = html;
      onChange(html);
    },
    editorProps: {
      attributes: {
        class:
          "note-rich-content prose prose-invert prose-sm sm:prose-base max-w-none focus:outline-none min-h-[55vh] px-1 py-2",
      },
    },
  });

  useEffect(() => { setMounted(true); }, []);

  // Sync external value changes (e.g. opening a different note)
  useEffect(() => {
    if (!editor) return;
    if (value !== lastValue.current) {
      lastValue.current = value;
      editor.commands.setContent(value || "<p></p>", { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) return null;

  const Btn = ({ active, onClick, children, title }: any) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`h-10 min-w-10 px-2 rounded-lg inline-flex items-center justify-center text-sm transition-colors ${
        active
          ? "bg-primary/20 text-primary"
          : "text-foreground/80 hover:bg-muted/60"
      }`}
    >
      {children}
    </button>
  );

  function insertEmoji(emoji: string) {
    editor!.chain().focus().insertContent(emoji).run();
  }

  function markVerse() {
    // Wrap current selection (or line) into a styled blockquote
    editor!.chain().focus().toggleBlockquote().run();
  }

  return (
    <div className="rounded-2xl border border-border/60 bg-card/40 overflow-hidden">
      {/* Toolbar */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 p-2 border-b border-border/60 bg-background/95 backdrop-blur">
        <Btn title="Negrito" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold size={16} />
        </Btn>
        <Btn title="Itálico" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic size={16} />
        </Btn>
        <Btn title="Sublinhado" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <UnderlineIcon size={16} />
        </Btn>
        <Btn title="Destaque" active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight({ color: "#f4d36b55" }).run()}>
          <Highlighter size={16} />
        </Btn>

        <div className="w-px h-6 bg-border/60 mx-1" />

        <Btn title="Título" active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
          <Heading1 size={16} />
        </Btn>
        <Btn title="Subtítulo" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 size={16} />
        </Btn>
        <Btn title="Lista" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List size={16} />
        </Btn>
        <Btn title="Lista numerada" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered size={16} />
        </Btn>

        <div className="w-px h-6 bg-border/60 mx-1" />

        <Btn title="Esquerda" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}>
          <AlignLeft size={16} />
        </Btn>
        <Btn title="Centro" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}>
          <AlignCenter size={16} />
        </Btn>
        <Btn title="Direita" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()}>
          <AlignRight size={16} />
        </Btn>

        <div className="w-px h-6 bg-border/60 mx-1" />

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              title="Cor do texto"
              className="h-10 min-w-10 px-2 rounded-lg inline-flex items-center justify-center hover:bg-muted/60"
            >
              <Palette size={16} />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2">
            <div className="grid grid-cols-4 gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  className="h-7 w-7 rounded-md border border-border/60"
                  style={{ background: c }}
                  onClick={() => editor.chain().focus().setColor(c).run()}
                />
              ))}
              <button
                className="h-7 w-7 rounded-md border border-border/60 text-[10px]"
                onClick={() => editor.chain().focus().unsetColor().run()}
                title="Padrão"
              >
                ✕
              </button>
            </div>
          </PopoverContent>
        </Popover>

        <Btn title="Marcar versículo" active={editor.isActive("blockquote")} onClick={markVerse}>
          <BookOpen size={16} />
          <span className="ml-1 hidden sm:inline text-xs font-semibold">Versículo</span>
        </Btn>

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              title="Emojis"
              className="h-10 min-w-10 px-2 rounded-lg inline-flex items-center justify-center hover:bg-muted/60"
            >
              <Smile size={16} />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2 space-y-2">
            <div className="flex flex-wrap gap-1">
              {SYMBOLS.map((s) => (
                <button
                  key={s}
                  onClick={() => insertEmoji(s)}
                  className="h-9 w-9 rounded-md hover:bg-muted/60 text-xl"
                >
                  {s}
                </button>
              ))}
            </div>
            {mounted && (
              <EmojiPicker
                theme={Theme.DARK}
                emojiStyle={EmojiStyle.NATIVE}
                width={300}
                height={350}
                onEmojiClick={(e) => insertEmoji(e.emoji)}
                searchPlaceholder="Buscar emoji..."
                previewConfig={{ showPreview: false }}
                lazyLoadEmojis
              />
            )}
          </PopoverContent>
        </Popover>

        <div className="w-px h-6 bg-border/60 mx-1" />

        <Btn title="Desfazer" onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 size={16} />
        </Btn>
        <Btn title="Refazer" onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 size={16} />
        </Btn>
      </div>

      <EditorContent editor={editor} className="px-3 sm:px-5 py-3" />
    </div>
  );
}
