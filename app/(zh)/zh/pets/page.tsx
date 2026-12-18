import type { Metadata } from "next"
import { PetsPage } from "@web/components/pages/pets-page"
import { zh } from "@web/content/zh"
import { buildMetadata } from "@web/lib/metadata"

export const metadata: Metadata = buildMetadata("zh", "/pets", zh.meta.pets)

export default function Page() {
  return <PetsPage locale="zh" />
}
