import type { Metadata } from "next"
import { ChangelogPage } from "@web/components/pages/changelog-page"
import { zh } from "@web/content/zh"
import { buildMetadata } from "@web/lib/metadata"
import { absoluteUrl } from "@web/lib/site"

const base = buildMetadata("zh", "/changelog", zh.meta.changelog)

export const metadata: Metadata = {
  ...base,
  alternates: {
    ...base.alternates,
    types: {
      "application/rss+xml": absoluteUrl("/zh/changelog/rss.xml"),
    },
  },
}

export default function Page() {
  return <ChangelogPage locale="zh" />
}
