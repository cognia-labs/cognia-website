import type { Metadata } from "next"
import { PetsPage } from "@web/components/pages/pets-page"
import { en } from "@web/content/en"
import { buildMetadata } from "@web/lib/metadata"

export const metadata: Metadata = buildMetadata("en", "/pets", en.meta.pets)

export default function Page() {
  return <PetsPage locale="en" />
}
