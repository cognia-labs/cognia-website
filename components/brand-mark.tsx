import { cn } from "@web/lib/utils"

interface BrandMarkProps {
  className?: string
  size?: number
}

/** The same local portrait as the iOS shortcut. The adjacent wordmark names it. */
export function BrandMark({ className, size = 20 }: BrandMarkProps) {
  return (
    // The static export serves this Next.js metadata file directly.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/apple-icon.png"
      alt=""
      aria-hidden
      width={size}
      height={size}
      className={cn("shrink-0 rounded-[23%]", className)}
    />
  )
}
