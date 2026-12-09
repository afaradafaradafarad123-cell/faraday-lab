import { iconResponse } from '@/lib/brand-image'

export const dynamic = 'force-static'

export function GET() {
  // Extra padding keeps the monogram inside the maskable-icon safe zone.
  return iconResponse(512, 0.2)
}
