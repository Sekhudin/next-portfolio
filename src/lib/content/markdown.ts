import "server-only";

import path from "node:path";
import rehypeShiki from "@shikijs/rehype";
import matter from "gray-matter";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import { ContentValidationError } from "./errors.ts";
import { formatZodIssues, slugSchema } from "./schemas.ts";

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

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);
const HEADING_LEVEL_MAP: Readonly<Record<string, string>> = {
  h1: "h2",
  h2: "h3",
  h3: "h4",
  h4: "h5",
  h5: "h6",
};

type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

function isSafeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return false;
  }
  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("../")
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return SAFE_URL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

function hasHeadingOne(node: HastNode): boolean {
  if (node.type === "element" && node.tagName === "h1") {
    return true;
  }
  return node.children?.some(hasHeadingOne) ?? false;
}

export type RenderMarkdownOptions = {
  blogSlug?: string;
};

export function resolveBlogImageSrc(rawSrc: string, blogSlug: string): string {
  const slugResult = slugSchema.safeParse(blogSlug);
  if (!slugResult.success) {
    throw new ContentValidationError(`blog:${blogSlug}`, formatZodIssues(slugResult.error));
  }

  const trimmed = rawSrc.trim();
  if (trimmed.length === 0) {
    return trimmed;
  }

  // Leave external URLs, protocol-relative URLs, root-relative URLs, and hashes untouched.
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
  ) {
    return trimmed;
  }

  if (trimmed.includes("\\")) {
    throw new ContentValidationError(`blog:${blogSlug}`, [
      `Invalid blog image path "${rawSrc}": backslashes are not allowed`,
    ]);
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    throw new ContentValidationError(`blog:${blogSlug}`, [
      `Invalid blog image path "${rawSrc}": malformed URL encoding`,
    ]);
  }

  if (decoded.includes("\\") || decoded.includes("\0")) {
    throw new ContentValidationError(`blog:${blogSlug}`, [
      `Invalid blog image path "${rawSrc}": unsafe characters detected`,
    ]);
  }

  if (decoded.split("/").includes("..")) {
    throw new ContentValidationError(`blog:${blogSlug}`, [
      `Invalid blog image path "${rawSrc}": path traversal outside the article image directory is not allowed`,
    ]);
  }

  const normalized = path.posix.normalize(decoded);

  if (normalized === ".." || normalized.startsWith("../") || path.posix.isAbsolute(normalized)) {
    throw new ContentValidationError(`blog:${blogSlug}`, [
      `Invalid blog image path "${rawSrc}": path traversal outside the article image directory is not allowed`,
    ]);
  }

  if (normalized.startsWith("images/")) {
    const relativeAssetPath = normalized.slice("images/".length);
    if (relativeAssetPath.length === 0 || relativeAssetPath === ".") {
      throw new ContentValidationError(`blog:${blogSlug}`, [
        `Invalid blog image path "${rawSrc}": missing image filename`,
      ]);
    }
    return `/images/blog/${blogSlug}/${relativeAssetPath}`;
  }

  return trimmed;
}

function transformHastNode(
  node: HastNode,
  shiftHeadings: boolean,
  blogSlug?: string,
): HastNode | null {
  if (node.type === "element") {
    const tagName = node.tagName ?? "";
    if (tagName === "script" || tagName === "style" || tagName === "iframe") {
      return null;
    }

    if (shiftHeadings && tagName in HEADING_LEVEL_MAP) {
      node.tagName = HEADING_LEVEL_MAP[tagName];
    }

    if (node.properties) {
      for (const key of Object.keys(node.properties)) {
        if (key.toLowerCase().startsWith("on")) {
          delete node.properties[key];
          continue;
        }
        if (key === "src" && typeof node.properties[key] === "string") {
          let srcValue = node.properties[key];
          if (tagName === "img" && blogSlug) {
            srcValue = resolveBlogImageSrc(srcValue, blogSlug);
            node.properties[key] = srcValue;
          }
          if (!isSafeUrl(srcValue)) {
            delete node.properties[key];
          }
          continue;
        }
        if (key === "href" && typeof node.properties[key] === "string") {
          if (!isSafeUrl(node.properties[key])) {
            delete node.properties[key];
          }
        }
      }
    }
  }

  if (node.children) {
    const nextChildren: HastNode[] = [];
    for (const child of node.children) {
      const transformed = transformHastNode(child, shiftHeadings, blogSlug);
      if (!transformed) {
        continue;
      }
      if (transformed.type === "element" && transformed.tagName === "table") {
        nextChildren.push({
          type: "element",
          tagName: "div",
          properties: { className: ["blog-table-wrap"] },
          children: [transformed],
        });
      } else {
        nextChildren.push(transformed);
      }
    }
    node.children = nextChildren;
  }

  return node;
}

function rehypeSanitizeAndEnhance() {
  return (tree: HastNode, file: { data?: Record<string, unknown> }) => {
    const shiftHeadings = hasHeadingOne(tree);
    const blogSlug = typeof file.data?.blogSlug === "string" ? file.data.blogSlug : undefined;
    transformHastNode(tree, shiftHeadings, blogSlug);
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
  .use(rehypeSanitizeAndEnhance)
  .use(rehypeStringify);

export async function renderMarkdownToHtml(
  markdown: string,
  options?: RenderMarkdownOptions,
): Promise<string> {
  const result = await markdownProcessor.process({
    value: markdown,
    data: options?.blogSlug ? { blogSlug: options.blogSlug } : {},
  });
  return String(result);
}
