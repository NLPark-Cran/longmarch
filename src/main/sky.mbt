///|
/// A gradient dome. Vertex colours on a back-faced sphere: deep night blue at
/// the zenith down through haze to a dark plain below, so the terrain reads as
/// a silhouette against atmosphere rather than against a flat fill.
const SKY_RADIUS : Double = 2600.0

///|
/// Stops keyed by the y component of the surface direction: 1 is zenith, 0 the
/// horizon, -1 straight down.
fn sky_ramp() -> Array[(Double, Int32)] {
  [
    (1.0, 0x0e1a2f),
    (0.55, 0x1b3a5e),
    (0.22, 0x3d6b93),
    (0.05, 0x86a4bd),
    (0.0, 0xc4b9a6),
    (-0.06, 0x7d7869),
    (-1.0, 0x3f3c37),
  ]
}

///|
fn build_sky() -> @core.Object3D {
  let geometry = @geometries.SphereGeometry::new(
    radius=SKY_RADIUS,
    width_segments=64.0,
    height_segments=48.0,
  )
  guard geometry.get_attribute("position") is Some(Buffer(position)) else {
    abort("sky: sphere geometry has no position attribute")
  }
  let colors : Array[Double] = []
  let stops = sky_ramp()
  for k in 0..<position.count {
    let (r, g, b) = sky_color(stops, position.get_y(k) / SKY_RADIUS)
    colors.push(r)
    colors.push(g)
    colors.push(b)
  }
  geometry.set_attribute("color", @core.Float32BufferAttribute::new(colors, 3))
  |> ignore
  let material = @core.MeshBasicMaterial::new()
  material.vertex_colors = true
  material.side = @core.BackSide
  material.fog = Some(false)
  material.depth_write = false
  @core.Mesh::new(geometry~, material=Single(material))
}

///|
fn sky_color(
  stops : Array[(Double, Int32)],
  y : Double,
) -> (Double, Double, Double) {
  let mut lower = stops[0]
  let mut upper = stops[stops.length() - 1]
  for k in 1..<stops.length() {
    if y >= stops[k].0 {
      lower = stops[k - 1]
      upper = stops[k]
      break
    }
    lower = stops[k]
    upper = stops[k]
  }
  let span = lower.0 - upper.0
  let t = if span > 0.0001 {
    ((lower.0 - y) / span).clamp(min=0.0, max=1.0)
  } else {
    0.0
  }
  let r = mix_channel(lower.1, upper.1, 16, t)
  let g = mix_channel(lower.1, upper.1, 8, t)
  let b = mix_channel(lower.1, upper.1, 0, t)
  (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b))
}
