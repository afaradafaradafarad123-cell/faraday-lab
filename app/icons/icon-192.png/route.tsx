import { iconResponse } from '@/lib/brand-image'

export const dynamic = 'force-static'

export function GET() {
  return iconResponse(192)
}
