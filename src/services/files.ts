/** youtube.com/watch?v=, youtu.be/, youtube.com/shorts/ 만 받는다 */
export function youtubeIdFrom(url: string): string | undefined {
  try {
    const u = new URL(url.trim())
    const host = u.hostname.replace(/^www\.|^m\./, '')
    const id = host === 'youtu.be' ? u.pathname.slice(1) : host === 'youtube.com' ? (u.searchParams.get('v') ?? u.pathname.match(/^\/shorts\/([\w-]+)/)?.[1]) : undefined
    return id && /^[\w-]{11}$/.test(id) ? id : undefined
  } catch {
    return undefined
  }
}
