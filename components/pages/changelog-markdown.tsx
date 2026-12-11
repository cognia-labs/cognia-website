import type { BlockNode, InlineNode } from "@web/lib/markdown-inline"

interface ChangelogMarkdownProps {
  blocks: BlockNode[]
  className?: string
}

function Inline({ nodes }: { nodes: InlineNode[] }) {
  return (
    <>
      {nodes.map((node, index) => {
        switch (node.kind) {
          case "text":
            return <span key={index}>{node.text}</span>
          case "strong":
            return (
              <strong key={index} className="font-medium text-ink">
                <Inline nodes={node.children} />
              </strong>
            )
          case "em":
            return (
              <em key={index}>
                <Inline nodes={node.children} />
              </em>
            )
          case "code":
            return (
              <code
                key={index}
                className="rounded-[4px] border border-hairline bg-surface px-1 py-px font-mono text-[0.8em] text-ink"
              >
                {node.text}
              </code>
            )
          case "link": {
            const external = /^https?:\/\//i.test(node.href)
            return (
              <a
                key={index}
                href={node.href}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer noopener" : undefined}
                className="text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
              >
                <Inline nodes={node.children} />
              </a>
            )
          }
        }
      })}
    </>
  )
}

/**
 * Safe Markdown renderer for published release notes and changeset entries (W06).
 * Consumes the pure AST produced by `lib/markdown-inline.ts`.
 */
export function ChangelogMarkdown({ blocks, className }: ChangelogMarkdownProps) {
  return (
    <div className={`flex flex-col gap-3 leading-relaxed text-muted ${className ?? ""}`}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "heading": {
            const Tag = block.level <= 2 ? "h4" : "h5"
            return (
              <Tag
                key={index}
                className="mt-2 font-mono text-xs font-medium uppercase tracking-widest text-ink"
              >
                <Inline nodes={block.children} />
              </Tag>
            )
          }
          case "paragraph":
            return (
              <p key={index}>
                <Inline nodes={block.children} />
              </p>
            )
          case "blockquote":
            return (
              <blockquote
                key={index}
                className="border-l-2 border-hairline-strong pl-3 text-muted italic"
              >
                <Inline nodes={block.children} />
              </blockquote>
            )
          case "codeBlock":
            return (
              <pre
                key={index}
                className="overflow-x-auto rounded-control border border-hairline bg-surface px-3.5 py-2.5 text-xs text-ink"
              >
                <code className="font-mono">{block.code}</code>
              </pre>
            )
          case "list":
            if (block.ordered) {
              return (
                <ol key={index} className="flex list-decimal flex-col gap-1.5 pl-5">
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>
                      <Inline nodes={item} />
                    </li>
                  ))}
                </ol>
              )
            }
            return (
              <ul key={index} className="flex flex-col gap-1.5 pl-1">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex} className="flex gap-3">
                    <span
                      aria-hidden
                      className="mt-[0.7em] size-1 shrink-0 rounded-full bg-hairline-strong"
                    />
                    <span>
                      <Inline nodes={item} />
                    </span>
                  </li>
                ))}
              </ul>
            )
        }
      })}
    </div>
  )
}
