import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "h1",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "a",
  "hr",
  "span",
  "div",
  "iframe",
];

/**
 * Rich text editörden gelen HTML içeriğini XSS saldırılarına karşı temizler.
 * <script>, inline event handler (onerror, onclick vb.) ve javascript: protokollerini tamamen kaldırır.
 * YouTube iframe'lerine güvenli bir şekilde izin verir.
 */
export function sanitizeRichText(dirtyHtml: string | undefined | null): string {
  if (!dirtyHtml || typeof dirtyHtml !== "string") {
    return "";
  }

  return sanitizeHtml(dirtyHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      div: ["class", "data-youtube-video"],
      iframe: [
        "src",
        "width",
        "height",
        "frameborder",
        "allowfullscreen",
        "allow",
        "class",
        "title",
      ],
    },
    allowedIframeHostnames: [
      "www.youtube.com",
      "youtube.com",
      "www.youtube-nocookie.com",
      "youtu.be",
    ],
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = (attribs.href || "").trim();
        return {
          tagName: "a",
          attribs: {
            href,
            target: "_blank",
            rel: "noopener noreferrer nofollow",
          },
        };
      },
      iframe: (tagName, attribs) => {
        const src = (attribs.src || "").trim();
        return {
          tagName: "iframe",
          attribs: {
            ...attribs,
            src,
            allowfullscreen: "true",
            allow:
              "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
            class: "w-full aspect-video rounded-xl shadow-md my-4",
          },
        };
      },
    },
  }).trim();
}

/**
 * Biçimli metin alanının gerçekte boş olup olmadığını kontrol eder.
 * Örn: "<p>   </p>" veya "<p><br></p>" boş kabul edilir.
 */
export function isRichTextEmpty(html: string | undefined | null): boolean {
  if (!html || typeof html !== "string") return true;
  // YouTube videosu veya iframe içeriyorsa boş sayılmaz
  if (html.includes("<iframe") || html.includes("data-youtube-video")) {
    return false;
  }
  const plainText = sanitizeHtml(html, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/\u00a0/g, " ")
    .trim();
  return plainText.length === 0;
}
