import type { MetadataRoute } from "next"
import evidenceData from "@web/content/generated/evidence.json"
import { staticReleaseDetailList } from "@web/lib/changelog-releases"
import type { Evidence } from "@web/lib/evidence"
import { LOCALES, ROUTES, alternateLanguages, localePath } from "@web/lib/locale"
import { absoluteUrl } from "@web/lib/site"

export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  const baseRoutes = ROUTES.flatMap((route) => {
    const alternates = alternateLanguages(route)
    return LOCALES.map((locale) => ({
      url: absoluteUrl(localePath(locale, route)),
      changeFrequency: "weekly" as const,
      priority: route === "/" ? 1 : 0.7,
      alternates: {
        languages: Object.fromEntries(
          Object.entries(alternates).map(([tag, path]) => [tag, absoluteUrl(path)])
        ),
      },
    }))
  })

  const releaseRoutes = staticReleaseDetailList(evidenceData as Evidence, "en").flatMap(
    (release) => {
      const route = `/changelog/${encodeURIComponent(release.tagName)}`
      const alternates = alternateLanguages(route)
      return LOCALES.map((locale) => ({
        url: absoluteUrl(localePath(locale, route)),
        changeFrequency: "monthly" as const,
        priority: 0.6,
        alternates: {
          languages: Object.fromEntries(
            Object.entries(alternates).map(([tag, path]) => [tag, absoluteUrl(path)])
          ),
        },
      }))
    }
  )

  return [...baseRoutes, ...releaseRoutes]
}
