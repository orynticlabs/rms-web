import sanitizeHtml from "sanitize-html";

// Menu item descriptions are authored with orycms/components/ui/rich-text-editor.tsx (Tiptap)
// and rendered on the PUBLIC menu page (app/menu/[tenantId]) via dangerouslySetInnerHTML. The
// editor only ever produces a known set of tags client-side, but the save API accepts a raw
// `description` string directly — nothing stops a request crafted outside the editor UI from
// containing a script tag or an event-handler attribute. Sanitize server-side, on every save,
// so stored HTML can never be anything but what the editor itself can produce. Never skip this
// before storing a description.
const ALLOWED_TAGS = ["p", "br", "strong", "em", "s", "ul", "ol", "li", "blockquote", "a"];

export function sanitizeMenuDescription(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: { a: ["href", "rel", "target"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow", target: "_blank" }),
    },
  });
}
