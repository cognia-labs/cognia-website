import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ChangelogReleasePage } from "@web/components/pages/changelog-release-page"
import { evidence } from "@web/components/site-shell"
import { en } from "@web/content/en"
import { findReleaseByParam, staticReleaseDetailList } from "@web/lib/changelog-releases"
import { buildMetadata } from "@web/lib/metadata"

export const dynamicParams = false

export function generateStaticParams(): Array<{ version: string }> {
  return staticReleaseDetailList(evidence, "en").map((release) => ({
    version: release.tagName,
  }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ version: string }>
}): Promise<Metadata> {
  const { version } = await params
  const release = findReleaseByParam(evidence, "en", version)
  if (!release) return buildMetadata("en", "/changelog", en.meta.changelog)
  return buildMetadata("en", `/changelog/${encodeURIComponent(release.tagName)}`, {
    title: `${release.name} — ${en.meta.changelog.title}`,
    description: en.meta.changelog.description,
  })
}

export default async function Page({ params }: { params: Promise<{ version: string }> }) {
  const { version } = await params
  const release = findReleaseByParam(evidence, "en", version)
  if (!release) notFound()
  return <ChangelogReleasePage locale="en" release={release} />
}
