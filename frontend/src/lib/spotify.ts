export const inputStyle = {
  background: 'var(--color-bg)',
  border: '1px solid var(--color-border)',
  color: 'var(--color-text-primary)',
} as const

/** Parse a Spotify share URL or spotify:... URI into `type/id`, or null if invalid. */
export function parseSpotifyInput(raw: string): string | null {
  const s = raw.trim()
  const uri = s.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)$/)
  if (uri) return `${uri[1]}/${uri[2]}`
  const url = s.match(/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/)
  if (url) return `${url[1]}/${url[2]}`
  return null
}
