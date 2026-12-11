/**
 * Safe, dependency-free Markdown parser for both published release notes and
 * commit-time changeset summaries (W06).
 *
 * Supports headings (`#`–`######`), paragraphs, unordered and ordered lists,
 * fenced code blocks (```` ``` ````), blockquotes (`>`), inline `**strong**`,
 * `_em_` / `*em*`, `` `code` ``, and safe Markdown links (`https://`, `http://`,
 * or site-relative `/...`). Any unknown HTML or unsafe scheme (`javascript:`,
 * `data:`) stays literal text.
 */

export type InlineNode =
  | { kind: "text"; text: string }
  | { kind: "strong"; children: InlineNode[] }
  | { kind: "em"; children: InlineNode[] }
  | { kind: "code"; text: string }
  | { kind: "link"; href: string; children: InlineNode[] }

export type BlockNode =
  | { kind: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; children: InlineNode[] }
  | { kind: "paragraph"; children: InlineNode[] }
  | { kind: "list"; ordered?: boolean; items: InlineNode[][] }
  | { kind: "codeBlock"; language?: string; code: string }
  | { kind: "blockquote"; children: InlineNode[] }

export function isSafeHref(raw: string): boolean {
  const href = raw.trim()
  if (!href) return false
  if (href.startsWith("/") && !href.startsWith("//")) return true
  if (href.startsWith("#")) return true
  try {
    const parsed = new URL(href)
    return parsed.protocol === "https:" || parsed.protocol === "http:"
  } catch {
    return false
  }
}

/** `**strong**`, `_em_`, `*em*`, `` `code` `` and safe `[label](url)`, left to right. */
export function parseInline(source: string): InlineNode[] {
  const nodes: InlineNode[] = []
  let text = ""
  const flush = () => {
    if (text) nodes.push({ kind: "text", text })
    text = ""
  }

  let i = 0
  while (i < source.length) {
    const rest = source.slice(i)

    const code = /^`([^`\n]+)`/.exec(rest)
    if (code) {
      flush()
      nodes.push({ kind: "code", text: code[1] })
      i += code[0].length
      continue
    }

    const link = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(rest)
    if (link && isSafeHref(link[2])) {
      flush()
      nodes.push({ kind: "link", href: link[2].trim(), children: parseInline(link[1]) })
      i += link[0].length
      continue
    }

    const strong = /^\*\*(.+?)\*\*/.exec(rest)
    if (strong) {
      flush()
      nodes.push({ kind: "strong", children: parseInline(strong[1]) })
      i += strong[0].length
      continue
    }

    // Emphasis needs a word boundary on the outside, or `snake_case_names`
    // and `a * b` would turn into italics.
    const before = i === 0 ? " " : source[i - 1]
    const em = /^([_*])(?!\s)(.+?)(?<!\s)\1(?![\w*])/.exec(rest)
    if (em && !/\w/.test(before)) {
      flush()
      nodes.push({ kind: "em", children: parseInline(em[2]) })
      i += em[0].length
      continue
    }

    text += source[i]
    i += 1
  }
  flush()
  return nodes
}

/** Headings, paragraphs, fenced code blocks, blockquotes, and bullet/ordered lists. */
export function parseBlocks(source: string): BlockNode[] {
  const blocks: BlockNode[] = []
  let paragraph: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let quote: string[] = []
  let fence: { language?: string; lines: string[] } | null = null

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ kind: "paragraph", children: parseInline(paragraph.join(" ")) })
      paragraph = []
    }
  }
  const flushList = () => {
    if (list && list.items.length) {
      blocks.push({
        kind: "list",
        ...(list.ordered ? { ordered: true } : {}),
        items: list.items.map((item) => parseInline(item)),
      })
    }
    list = null
  }
  const flushQuote = () => {
    if (quote.length) {
      blocks.push({ kind: "blockquote", children: parseInline(quote.join(" ")) })
      quote = []
    }
  }
  const flushAll = () => {
    flushParagraph()
    flushList()
    flushQuote()
  }

  for (const raw of source.replace(/\r\n/g, "\n").split("\n")) {
    const trimmed = raw.trim()

    if (fence) {
      if (/^```/.test(trimmed)) {
        blocks.push({
          kind: "codeBlock",
          ...(fence.language ? { language: fence.language } : {}),
          code: fence.lines.join("\n"),
        })
        fence = null
      } else {
        fence.lines.push(raw)
      }
      continue
    }

    const fenceStart = /^```([A-Za-z0-9._+-]*)\s*$/.exec(trimmed)
    if (fenceStart) {
      flushAll()
      fence = { language: fenceStart[1] || undefined, lines: [] }
      continue
    }

    if (!trimmed) {
      flushAll()
      continue
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed)
    if (heading) {
      flushAll()
      blocks.push({
        kind: "heading",
        level: heading[1].length as 1 | 2 | 3 | 4 | 5 | 6,
        children: parseInline(heading[2].trim()),
      })
      continue
    }

    const quoteMatch = /^>\s?(.*)$/.exec(trimmed)
    if (quoteMatch) {
      flushParagraph()
      flushList()
      quote.push(quoteMatch[1].trim())
      continue
    }

    const bullet = /^[-*+]\s+(.*)$/.exec(trimmed)
    if (bullet) {
      flushParagraph()
      flushQuote()
      if (!list || list.ordered) {
        flushList()
        list = { ordered: false, items: [] }
      }
      list.items.push(bullet[1])
      continue
    }

    const ordered = /^\d+\.\s+(.*)$/.exec(trimmed)
    if (ordered) {
      flushParagraph()
      flushQuote()
      if (!list || !list.ordered) {
        flushList()
        list = { ordered: true, items: [] }
      }
      list.items.push(ordered[1])
      continue
    }

    if (list && list.items.length > 0) {
      list.items[list.items.length - 1] += ` ${trimmed}`
      continue
    }

    flushQuote()
    paragraph.push(trimmed)
  }

  if (fence) {
    blocks.push({
      kind: "codeBlock",
      ...(fence.language ? { language: fence.language } : {}),
      code: fence.lines.join("\n"),
    })
  }
  flushAll()
  return blocks
}

/** The tree flattened back to plain words, for previews and search. */
export function plainText(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.kind) {
        case "text":
        case "code":
          return node.text
        case "strong":
        case "em":
        case "link":
          return plainText(node.children)
      }
    })
    .join("")
}

/**
 * Whether an entry is long enough to fold. One short paragraph reads in full.
 * Anything with several blocks, or more than a few lines of prose, opens
 * folded to its first block so a month of entries stays scannable.
 */
export const FOLD_CHARACTERS = 320

export function shouldFold(blocks: BlockNode[]): boolean {
  if (blocks.length > 1) return true
  const [only] = blocks
  if (!only) return false
  const length = only.kind === "paragraph" ? plainText(only.children).length : Infinity
  return length > FOLD_CHARACTERS
}
