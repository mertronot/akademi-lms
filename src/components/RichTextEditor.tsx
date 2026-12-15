"use client";

import React, { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import Youtube from "@tiptap/extension-youtube";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link as LinkIcon,
  Unlink,
  Code,
  Quote,
  Video,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
  id?: string;
}

/**
 * Ortak Kural 1: Uzun metin girilen alanlarda kullanılan TipTap tabanlı
 * Word benzeri Biçimli Metin Editörü (Kalın, İtalik, Başlık, Liste, Bağlantı, YouTube Video gömme vb.).
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = "İçeriğinizi buraya biçimli olarak yazın...",
  minHeight = "160px",
  id,
}: RichTextEditorProps) {
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const [youtubeModalOpen, setYoutubeModalOpen] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3],
        },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),
      Youtube.configure({
        inline: false,
        HTMLAttributes: {
          class: "w-full aspect-video rounded-xl shadow-md my-4",
        },
        nocookie: true,
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: value || "",
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "prose prose-slate max-w-none focus:outline-none px-4 py-3 text-slate-800 text-sm leading-relaxed",
        style: `min-height: ${minHeight};`,
      },
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "", false);
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div
        className="border border-slate-300 rounded-xl bg-slate-50 animate-pulse p-4 text-sm text-slate-400"
        style={{ minHeight }}
      >
        Biçimli metin editörü yükleniyor...
      </div>
    );
  }

  const openLinkInput = () => {
    const previousUrl = editor.getAttributes("link").href || "https://";
    setLinkUrl(previousUrl);
    setLinkModalOpen(true);
    setYoutubeModalOpen(false);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed || trimmed === "https://") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      const safeUrl =
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("mailto:")
          ? trimmed
          : `https://${trimmed}`;
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: safeUrl })
        .run();
    }
    setLinkModalOpen(false);
  };

  const openYoutubeInput = () => {
    setYoutubeUrl("");
    setYoutubeModalOpen(true);
    setLinkModalOpen(false);
  };

  const applyYoutubeVideo = () => {
    const trimmed = youtubeUrl.trim();
    if (trimmed) {
      editor.commands.setYoutubeVideo({
        src: trimmed,
        width: 640,
        height: 360,
      });
    }
    setYoutubeModalOpen(false);
  };

  const ToolbarButton = ({
    onClick,
    active,
    title,
    children,
  }: {
    onClick: () => void;
    active?: boolean;
    title: string;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
        active
          ? "bg-indigo-600 text-white shadow-sm"
          : "text-slate-700 hover:bg-slate-200/80"
      }`}
    >
      {children}
    </button>
  );

  return (
    <div
      id={id}
      className="border border-slate-300 rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition-all shadow-sm"
    >
      {/* Araç Çubuğu */}
      <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-slate-100 border-b border-slate-200">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          active={editor.isActive("bold")}
          title="Kalın (Ctrl+B)"
        >
          <Bold className="w-4 h-4" />
          <span className="sr-only">Kalın</span>
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          active={editor.isActive("italic")}
          title="İtalik (Ctrl+I)"
        >
          <Italic className="w-4 h-4" />
          <span className="sr-only">İtalik</span>
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          active={editor.isActive("underline")}
          title="Altı Çizili (Ctrl+U)"
        >
          <UnderlineIcon className="w-4 h-4" />
          <span className="sr-only">Altı Çizili</span>
        </ToolbarButton>

        <div className="w-px h-5 bg-slate-300 mx-1" />

        <ToolbarButton
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          active={editor.isActive("heading", { level: 2 })}
          title="Ana Başlık (H2)"
        >
          <Heading2 className="w-4 h-4" />
          <span className="hidden sm:inline">Başlık 1</span>
        </ToolbarButton>

        <ToolbarButton
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          active={editor.isActive("heading", { level: 3 })}
          title="Alt Başlık (H3)"
        >
          <Heading3 className="w-4 h-4" />
          <span className="hidden sm:inline">Başlık 2</span>
        </ToolbarButton>

        <div className="w-px h-5 bg-slate-300 mx-1" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          active={editor.isActive("bulletList")}
          title="Madde İşaretli Liste"
        >
          <List className="w-4 h-4" />
          <span className="hidden sm:inline">Liste</span>
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          active={editor.isActive("orderedList")}
          title="Numaralı Liste"
        >
          <ListOrdered className="w-4 h-4" />
          <span className="hidden sm:inline">Sıralı</span>
        </ToolbarButton>

        <div className="w-px h-5 bg-slate-300 mx-1" />

        <ToolbarButton
          onClick={openLinkInput}
          active={editor.isActive("link")}
          title="Bağlantı Ekle / Düzenle"
        >
          <LinkIcon className="w-4 h-4" />
          <span className="hidden sm:inline">Bağlantı</span>
        </ToolbarButton>

        {editor.isActive("link") && (
          <ToolbarButton
            onClick={() => editor.chain().focus().unsetLink().run()}
            title="Bağlantıyı Kaldır"
          >
            <Unlink className="w-4 h-4 text-rose-600" />
          </ToolbarButton>
        )}

        <ToolbarButton
          onClick={openYoutubeInput}
          active={youtubeModalOpen}
          title="YouTube Videosu Göm"
        >
          <Video className="w-4 h-4 text-rose-600" />
          <span className="hidden sm:inline font-semibold text-rose-700">YouTube</span>
        </ToolbarButton>

        <div className="w-px h-5 bg-slate-300 mx-1" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          active={editor.isActive("blockquote")}
          title="Alıntı Bloğu"
        >
          <Quote className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          active={editor.isActive("codeBlock")}
          title="Kod Bloğu"
        >
          <Code className="w-4 h-4" />
        </ToolbarButton>
      </div>

      {/* Bağlantı Ekleme Kutusu */}
      {linkModalOpen && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-indigo-50 border-b border-indigo-100 text-xs">
          <span className="font-medium text-indigo-900">URL:</span>
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://ornek.com"
            className="flex-1 min-w-[180px] px-2.5 py-1 rounded-md border border-indigo-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
            }}
          />
          <button
            type="button"
            onClick={applyLink}
            className="px-2.5 py-1 rounded-md bg-indigo-600 text-white font-medium hover:bg-indigo-700"
          >
            Uygula
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(false)}
            className="px-2 py-1 rounded-md text-slate-600 hover:bg-slate-200"
          >
            İptal
          </button>
        </div>
      )}

      {/* YouTube Videosu Gömme Kutusu */}
      {youtubeModalOpen && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-rose-50 border-b border-rose-200 text-xs">
          <span className="font-semibold text-rose-900 flex items-center gap-1">
            <Video className="w-3.5 h-3.5 text-rose-600" />
            YouTube Video Linki:
          </span>
          <input
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... veya https://youtu.be/..."
            className="flex-1 min-w-[220px] px-2.5 py-1 rounded-md border border-rose-300 focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyYoutubeVideo();
              }
            }}
          />
          <button
            type="button"
            onClick={applyYoutubeVideo}
            className="px-3 py-1 rounded-md bg-rose-600 text-white font-semibold hover:bg-rose-700 shadow-sm"
          >
            Videoyu Göm
          </button>
          <button
            type="button"
            onClick={() => setYoutubeModalOpen(false)}
            className="px-2 py-1 rounded-md text-slate-600 hover:bg-slate-200"
          >
            İptal
          </button>
        </div>
      )}

      {/* Editör Alanı */}
      <EditorContent editor={editor} />
    </div>
  );
}
