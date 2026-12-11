import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ChangelogReleasePage } from "@web/components/pages/changelog-release-page"
import { evidence } from "@web/components/site-shell"
import { zh } from "@web/content/zh"
import { findReleaseByParam, staticReleaseDetailList } from "@web/lib/changelog-releases"
import { buildMetadata } from "@web/lib/metadata"

export const dynamicParams = false

export function generateStaticParams(): Array<{ version: string }> {
  return staticReleaseDetailList(evidence, "zh").map((release) => ({
    version: release.tagName,
  }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ version: string }>
}): Promise<Metadata> {
  const { version } = await params
  const release = findReleaseByParam(evidence, "zh", version)
  if (!release) return buildMetadata("zh", "/changelog", zh.meta.changelog)
  return buildMetadata("zh", `/changelog/${encodeURIComponent(release.tagName)}`, {
    title: `${release.name} — ${zh.meta.changelog.title}`,
    description: zh.meta.changelog.description,
  })
}

export default async function Page({ params }: { params: Promise<{ version: string }> }) {
  const { version } = await params
  const release = findReleaseByParam(evidence, "zh", version)
  if (!release) notFound()
  return <ChangelogReleasePage locale="zh" release={release} />
}
