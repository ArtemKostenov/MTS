import { Node, mergeAttributes } from "@tiptap/core";

export interface PageMentionAttributes {
  pageId: string;
  title: string;
  slug?: string | null;
}

export const PageMentionExtension = Node.create({
  name: "pageMention",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      pageId: { default: "" },
      title: { default: "Страница" },
      slug: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-page-mention]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-page-mention": "true",
        class: "wikilive-page-mention",
      }),
      `@${HTMLAttributes.title || "Страница"}`,
    ];
  },

  renderText({ node }) {
    return `@${node.attrs.title || "Страница"}`;
  },
});
