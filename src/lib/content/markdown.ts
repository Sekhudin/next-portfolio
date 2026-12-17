import "server-only";

import rehypeShiki from "@shikijs/rehype";
import matter from "gray-matter";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import { ContentValidationError } from "./errors.ts";

export type ParsedMarkdownDocument = {
  data: Record<string, unknown>;
  body: string;
};

export function parseMarkdownDocument(
  rawContent: string,
  filePath: string,
): ParsedMarkdownDocument {
  let parsed: matter.GrayMatterFile<string>;
  try {
    parsed = matter(rawContent);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to parse YAML frontmatter";
    throw new ContentValidationError(filePath, [message]);
  }

  if (typeof parsed.data !== "object" || parsed.data === null || Array.isArray(parsed.data)) {
    throw new ContentValidationError(filePath, ["Frontmatter must be a YAML mapping"]);
  }

  return {
    data: parsed.data as Record<string, unknown>,
    body: parsed.content.trim(),
  };
}

const markdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeShiki, {
    themes: {
      light: "github-light",
      dark: "github-dark",
    },
    defaultColor: false,
  })
  .use(rehypeStringify);

export async function renderMarkdownToHtml(markdown: string): Promise<string> {
  const result = await markdownProcessor.process(markdown);
  return String(result);
}
