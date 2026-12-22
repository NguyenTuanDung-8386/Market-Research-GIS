export function validate(data, layer) {
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features))
    throw new Error('Cần FeatureCollection')
  const ids = new Set()
  for (const [i, f] of data.features.entries()) {
    const g = f?.geometry
    if (
      f?.type !== 'Feature' ||
      !layer.geometry.includes(g?.type) ||
      !Array.isArray(g.coordinates) ||
      !g.coordinates.length
    )
      throw new Error('Sai hình học tại phần tử ' + i)
    if (g.type === 'Point') {
      const [x, y] = g.coordinates
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        Math.abs(x) > 180 ||
        Math.abs(y) > 90
      )
        throw new Error('Sai tọa độ điểm ' + i)
    }
    const p = f.properties
    const fail = () => {
      throw new Error('Sai thuộc tính hoặc trùng mã ở phần tử ' + i)
    }
    if (!p) fail()
    const id =
      layer.id === 'province'
        ? p.province_id
        : ['communes', 'population'].includes(layer.id)
          ? p.commune_id
          : p.id
    if (typeof id !== 'string' || !id || ids.has(id)) fail()
    ids.add(id)
    if (
      ['population', 'communes', 'pois', 'companies'].includes(layer.id) &&
      !/^\d{5}$/.test(p.commune_id)
    )
      fail()
    if (
      !['population', 'roads'].includes(layer.id) &&
      !(typeof p.name === 'string' && p.name.trim())
    )
      fail()
    if (layer.id === 'province' && p.province_id !== '25') fail()
    if (
      layer.id === 'communes' &&
      (!(p.area_km2 > 0) || !Array.isArray(p.center) || p.province_id !== '25')
    )
      fail()
    if (g.type === 'Point' && (!/^[nw]\/\d+$/.test(id) || !p.category)) fail()
    if (layer.id === 'companies' && (!p.address || !p.coordinate_source)) fail()
    if (layer.id === 'roads' && (!p.road_type || ![0, 1, 2].includes(p.level)))
      fail()
    if (
      layer.id === 'population' &&
      (typeof p.is_estimate !== 'boolean' || p.year !== 2025)
    )
      fail()
    if (
      layer.id === 'population' &&
      (!p?.commune_id || !Number.isInteger(p.population) || p.population < 0)
    )
      throw new Error('Thiếu mã xã hoặc sai dân số tại phần tử ' + i)
  }
  return data.features.length
}
