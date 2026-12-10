///|
/// One terrain mesh. Horizontal unit is kilometres, vertical unit is metres
/// scaled by VERTICAL_EXAGGERATION so the ranges read at flight altitude.
const VERTICAL_EXAGGERATION : Double = 3.2

///|
fn build_terrain_mesh(terrain : Terrain) -> @core.Object3D {
  let nx = terrain.nx
  let ny = terrain.ny
  let (w, h) = terrain.extent_km()
  let positions : Array[Double] = []
  let colors : Array[Double] = []
  let indices : Array[Double] = []
  for j in 0..<ny {
    let z = (j.to_double() / (ny - 1).to_double() - 0.5) * h
    for i in 0..<nx {
      let x = (i.to_double() / (nx - 1).to_double() - 0.5) * w
      // Terrarium voids near the coast come back as small negatives; the sea
      // floor is not part of the story, so clamp to zero.
      let elev = terrain.heights[j * nx + i].max(0.0)
      positions.push(x)
      positions.push(elev / 1000.0 * VERTICAL_EXAGGERATION)
      positions.push(-z)
      let (r, g, b) = ground_color(elev)
      colors.push(r)
      colors.push(g)
      colors.push(b)
    }
  }
  // Winding has to be counter-clockwise seen from above, or the faces are
  // back-facing and get culled, leaving only the sky. Rows run north to south
  // in world z, so the upward order is a, b, c / b, d, c.
  for j in 0..<(ny - 1) {
    for i in 0..<(nx - 1) {
      let a = (j * nx + i).to_double()
      let b = (j * nx + i + 1).to_double()
      let c = ((j + 1) * nx + i).to_double()
      let d = ((j + 1) * nx + i + 1).to_double()
      indices.push(a)
      indices.push(b)
      indices.push(c)
      indices.push(b)
      indices.push(d)
      indices.push(c)
    }
  }
  let geometry = @core.BufferGeometry::new()
  geometry.set_attribute(
    "position",
    @core.Float32BufferAttribute::new(positions, 3),
  )
  |> ignore
  geometry.set_attribute("color", @core.Float32BufferAttribute::new(colors, 3))
  |> ignore
  geometry.set_index(indices) |> ignore
  geometry.compute_vertex_normals()
  let material = @core.MeshStandardMaterial::new()
  material.vertex_colors = true
  material.roughness = Some(0.95)
  material.metalness = Some(0.0)
  material.flat_shading = Some(false)
  @core.Mesh::new(geometry~, material=Single(material))
}

///|
/// Elevation ramp in sRGB. The Yunnan-Guizhou plateau stays forested up past
/// 2000 m, so the greens run high; rock and snow only take over above the tree
/// line. Interpolated rather than banded, because hard thresholds read as
/// pasted-on patches once the mesh is shaded.
fn ramp() -> Array[(Double, Int32)] {
  [
    (0.0, 0x2b3a25),
    (400.0, 0x33452a),
    (1200.0, 0x3f4f2f),
    (2200.0, 0x4b5735),
    (3000.0, 0x58603c),
    (3600.0, 0x6b6a4d),
    (4200.0, 0x8b8577),
    (4700.0, 0xb8b2a6),
    (5200.0, 0xe4eaf0),
    (6400.0, 0xf4f7fa),
  ]
}

///|
fn ground_color(elev : Double) -> (Double, Double, Double) {
  let stops = ramp()
  let mut lower = stops[0]
  let mut upper = stops[stops.length() - 1]
  for k in 1..<stops.length() {
    if elev <= stops[k].0 {
      lower = stops[k - 1]
      upper = stops[k]
      break
    }
    lower = stops[k]
    upper = stops[k]
  }
  let span = upper.0 - lower.0
  let t = if span > 0.0 {
    ((elev - lower.0) / span).clamp(min=0.0, max=1.0)
  } else {
    0.0
  }
  let r = mix_channel(lower.1, upper.1, 16, t)
  let g = mix_channel(lower.1, upper.1, 8, t)
  let b = mix_channel(lower.1, upper.1, 0, t)
  (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b))
}

///|
fn mix_channel(low : Int32, high : Int32, shift : Int32, t : Double) -> Double {
  let a = ((low >> shift) & 0xff).to_double()
  let b = ((high >> shift) & 0xff).to_double()
  (a + (b - a) * t) / 255.0
}

///|
/// Vertex colours feed the shader in linear space.
fn srgb_to_linear(c : Double) -> Double {
  if c <= 0.04045 {
    c / 12.92
  } else {
    @cmath.pow((c + 0.055) / 1.055, 2.4)
  }
}

///|
/// The route as a polyline hugging the terrain, lifted so it never z-fights.
fn build_route(terrain : Terrain) -> @core.Object3D {
  let positions : Array[Double] = []
  let points = terrain.waypoints
  for k in 0..<(points.length() - 1) {
    let a = points[k]
    let b = points[k + 1]
    let steps = 24
    for s in 0..<steps {
      let t = s.to_double() / steps.to_double()
      let x = a.x + (b.x - a.x) * t
      let y = a.y + (b.y - a.y) * t
      let elev = terrain.height_at(x, y)
      positions.push(x)
      positions.push(elev / 1000.0 * VERTICAL_EXAGGERATION + 0.05)
      positions.push(-y)
    }
  }
  let last = points[points.length() - 1]
  positions.push(last.x)
  positions.push(last.elev / 1000.0 * VERTICAL_EXAGGERATION + 0.05)
  positions.push(-last.y)
  let geometry = @core.BufferGeometry::new()
  geometry.set_attribute(
    "position",
    @core.Float32BufferAttribute::new(positions, 3),
  )
  |> ignore
  let material = @core.LineBasicMaterial::new()
  material.color = Some(@math.Color::from_hex(0xc8102e))
  @core.Line::new(geometry~, material=Single(material))
}
