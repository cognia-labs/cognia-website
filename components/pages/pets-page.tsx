import { SiteShell } from "@web/components/site-shell"
import { PetStudio } from "@web/components/pets/pet-studio"
import { getCopy } from "@web/content"
import type { Locale } from "@web/lib/locale"

export function PetsPage({ locale }: { locale: Locale }) {
  return (
    <SiteShell locale={locale} route="/pets">
      <PetStudio copy={getCopy(locale).pets} />
    </SiteShell>
  )
}
