// Trả về đối tượng URL, hoặc null nếu không phải http, https
export function webUrl(value) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return /^https?:$/.test(url.protocol) ? url : null
  } catch {
    return null
  }
}

export function sourceLink(p) {
  const id = String(p.id)
  const osm = id.match(/^([nw])\/(\d+)$/)
  if (osm)
    return {
      href:
        'https://www.openstreetmap.org/' +
        (osm[1] === 'n' ? 'node/' : 'way/') +
        osm[2],
      label: 'OpenStreetMap · ' + id,
    }
  const url = id.startsWith('m/') ? webUrl(p.source_url) : null
  return url
    ? { href: url.href, label: url.hostname }
    : { href: null, label: 'Không có liên kết nguồn' }
}
