import type { Metadata } from "next"
import { ChangelogPage } from "@web/components/pages/changelog-page"
import { en } from "@web/content/en"
import { buildMetadata } from "@web/lib/metadata"
import { absoluteUrl } from "@web/lib/site"

const base = buildMetadata("en", "/changelog", en.meta.changelog)

export const metadata: Metadata = {
  ...base,
  alternates: {
    ...base.alternates,
    types: {
      "application/rss+xml": absoluteUrl("/changelog/rss.xml"),
    },
  },
}

export default function Page() {
  return <ChangelogPage locale="en" />
}
