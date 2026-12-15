import { sanitizeRichText } from "@/lib/sanitize";

interface SafeHtmlProps {
  html: string | undefined | null;
  className?: string;
}

/**
 * Biçimli metin editörüyle girilen içeriği XSS saldırılarına karşı
 * sunucu/istemci tarafında sanitize ederek güvenle görüntüler (Kural 2).
 */
export function SafeHtml({ html, className = "" }: SafeHtmlProps) {
  const cleanHtml = sanitizeRichText(html);

  if (!cleanHtml) {
    return (
      <div className={`text-slate-400 italic text-sm ${className}`}>
        İçerik girilmemiş.
      </div>
    );
  }

  return (
    <div
      className={`rich-content prose prose-slate max-w-none ${className}`}
      dangerouslySetInnerHTML={{ __html: cleanHtml }}
    />
  );
}

