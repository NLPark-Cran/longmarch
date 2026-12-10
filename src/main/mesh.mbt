///|
/// One terrain mesh. Horizontal unit is kilometres, vertical unit is metres
/// scaled by VERTICAL_EXAGGERATION so the ranges read at flight altitude.
const VERTICAL_EXAGGERATION : Double = 3.2

///|
/// Shading is baked into the vertex colours, including a slope term and a
/// curvature term. A lit material cannot do this here: the normals come off a
/// 670 m grid, so they average out into a pale plain and the ridges vanish.
fn build_terrain_mesh(terrain : Terrain) -> @core.Object3D {
  let nx = terrain.nx
  let ny = terrain.ny
  let (w, h) = terrain.extent_km()
  let positions : Array[Double] = []
  let colors : Array[Double] = []
  let indices : Array[Double] = []
  let uvs : Array[Double] = []
  let cell_x = w / (nx - 1).to_double()
  let cell_z = h / (ny - 1).to_double()

  // Matches the directional light in main.mbt: low sun from the south-west.
  let sun = @math.Vector3::new(-0.6, 0.42, 0.58)
  sun.normalize() |> ignore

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
      // UV runs bottom-up, the same order the relief png was written in.
      uvs.push(i.to_double() / (nx - 1).to_double())
      uvs.push(1.0 - j.to_double() / (ny - 1).to_double())
      let shade = slope_shade(terrain, i, j, cell_x, cell_z, sun)
      let (r, g, b) = ground_color(elev, shade, relief(terrain, i, j, cell_x, cell_z))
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
  geometry.set_attribute("uv", @core.Float32BufferAttribute::new(uvs, 2))
  |> ignore
  geometry.set_index(indices) |> ignore
  let material = @core.MeshBasicMaterial::new()
  material.vertex_colors = true
  material.fog = Some(true)
  @core.Mesh::new(geometry~, material=Single(material))
}

///|
/// Curvature of the heightfield at a sample: how much higher the point sits
/// than the average of its neighbours. Ridges come out positive, gullies
/// negative, which is what separates them once the slope term has done its
/// work. Without this the whole plateau is one continuous sheet.
fn relief(terrain : Terrain, i : Int, j : Int, cell_x : Double, cell_z : Double) -> Double {
  let nx = terrain.nx
  let ny = terrain.ny
  let i0 = if i > 0 { i - 1 } else { i }
  let i1 = if i < nx - 1 { i + 1 } else { i }
  let j0 = if j > 0 { j - 1 } else { j }
  let j1 = if j < ny - 1 { j + 1 } else { j }
  let here = terrain.heights[j * nx + i]
  let around = (terrain.heights[j * nx + i0] + terrain.heights[j * nx + i1] + terrain.heights[j0 * nx + i] + terrain.heights[j1 * nx + i]) / 4.0
  // Normalised by the local cell size so the amplitude does not change with
  // latitude; 0.35 km of relief is roughly a full step.
  let span = (cell_x + cell_z) / 2.0 * 1000.0 * VERTICAL_EXAGGERATION
  ((here - around) / span).clamp(min=-1.0, max=1.0)
}

///|
/// Dot of the surface normal with the sun, from central differences on the
/// heightfield. 0 for a face turned away, 1 for one facing it.
fn slope_shade(
  terrain : Terrain,
  i : Int,
  j : Int,
  cell_x : Double,
  cell_z : Double,
  sun : @math.Vector3,
) -> Double {
  let nx = terrain.nx
  let ny = terrain.ny
  let scale = VERTICAL_EXAGGERATION / 1000.0
  let i0 = if i > 0 { i - 1 } else { i }
  let i1 = if i < nx - 1 { i + 1 } else { i }
  let j0 = if j > 0 { j - 1 } else { j }
  let j1 = if j < ny - 1 { j + 1 } else { j }
  let east = (terrain.heights[j * nx + i1] - terrain.heights[j * nx + i0]) * scale / (cell_x * (i1 - i0).to_double())
  let north = (terrain.heights[j1 * nx + i] - terrain.heights[j0 * nx + i]) * scale / (cell_z * (j1 - j0).to_double())
  // East is +x and north is +y in the tangent plane, which is -z in world
  // space, so the normal of z = f(x, y) tilts by (-df/dx, 1, -df/dy).
  let length = @cmath.pow(east * east + 1.0 + north * north, 0.5)
  let dot = (-east * sun.x + sun.y + north * sun.z) / length
  dot.clamp(min=0.0, max=1.0)
}

///|
/// Elevation ramp in sRGB. The Yunnan-Guizhou plateau stays forested up past
/// 2000 m, so the greens run high; rock and snow only take over above the tree
/// line. Interpolated rather than banded, because hard thresholds read as
/// pasted-on patches once the mesh is shaded.
fn ramp() -> Array[(Double, Int32)] {
  [
    (0.0, 0x33452a),
    (600.0, 0x41522f),
    (1500.0, 0x5a6a3c),
    (2500.0, 0x6d7247),
    (3300.0, 0x7d7a58),
    (3900.0, 0x918974),
    (4400.0, 0xa9a396),
    (4900.0, 0xcbc8bf),
    (5500.0, 0xeef2f7),
    (6600.0, 0xffffff),
  ]
}

///|
fn ground_color(elev : Double, shade : Double, relief : Double) -> (Double, Double, Double) {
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
  // Sunlit faces keep their colour, turned-away faces fall toward a cool
  // ambient. The floor keeps valleys readable instead of black, which matters
  // because the whole plateau sits in the 1000 to 2500 m band. Curvature rides
  // on top of that: ridgelines catch a little more light, gullies a little
  // less, which is what stops the surface reading as one smooth sheet.
  let lit = (0.46 + 0.54 * shade) * (1.0 + 0.30 * relief)
  let cool = 1.0 - shade
  let r = mix_channel(lower.1, upper.1, 16, t) * lit + 0.05 * cool
  let g = mix_channel(lower.1, upper.1, 8, t) * lit + 0.07 * cool
  let b = mix_channel(lower.1, upper.1, 0, t) * lit + 0.11 * cool
  (
    srgb_to_linear(r.clamp(min=0.0, max=1.0)),
    srgb_to_linear(g.clamp(min=0.0, max=1.0)),
    srgb_to_linear(b.clamp(min=0.0, max=1.0)),
  )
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
/// The route as a ribbon hugging the terrain. A 1 px line is invisible against a
/// plateau: at 40 km out the whole route is a few pixels wide, so the line has
/// to carry real width and its own lift off the surface.
const ROUTE_WIDTH : Double = 0.22

///|
/// Distance above the terrain, in kilometres. Enough that the ribbon clears the
/// mesh's own interpolation between grid samples.
const ROUTE_LIFT : Double = 0.22

///|
fn build_route(terrain : Terrain) -> @core.Object3D {
  let positions : Array[Double] = []
  let indices : Array[Double] = []
  let points = terrain.waypoints
  let mut vertex = 0
  // A centre line first, then offset to both sides along the segment normal.
  for k in 0..<(points.length() - 1) {
    let a = points[k]
    let b = points[k + 1]
    let steps = 24
    for s in 0..<steps {
      let t = s.to_double() / steps.to_double()
      let x = a.x + (b.x - a.x) * t
      let y = a.y + (b.y - a.y) * t
      push_route_pair(positions, terrain, x, y, b.x - a.x, b.y - a.y)
      if s > 0 {
        let base = vertex - 2
        indices.push((base).to_double())
        indices.push((base + 1).to_double())
        indices.push((base + 2).to_double())
        indices.push((base + 1).to_double())
        indices.push((base + 3).to_double())
        indices.push((base + 2).to_double())
      }
      vertex = vertex + 2
    }
  }
  let last = points[points.length() - 1]
  let prev = points[points.length() - 2]
  push_route_pair(
    positions,
    terrain,
    last.x,
    last.y,
    last.x - prev.x,
    last.y - prev.y,
  )
  let base = vertex - 2
  indices.push((base).to_double())
  indices.push((base + 1).to_double())
  indices.push((base + 2).to_double())
  indices.push((base + 1).to_double())
  indices.push((base + 3).to_double())
  indices.push((base + 2).to_double())
  let geometry = @core.BufferGeometry::new()
  geometry.set_attribute(
    "position",
    @core.Float32BufferAttribute::new(positions, 3),
  )
  |> ignore
  geometry.set_index(indices) |> ignore
  geometry.compute_vertex_normals()
  let material = @core.MeshBasicMaterial::new()
  material.color = Some(@math.Color::from_hex(0xff2d20))
  material.side = @core.DoubleSide
  material.fog = Some(true)
  @core.Mesh::new(geometry~, material=Single(material))
}

///|
/// Two vertices, one either side of the centre line, at terrain height plus the
/// lift. The normal is the segment direction turned ninety degrees.
fn push_route_pair(
  positions : Array[Double],
  terrain : Terrain,
  x : Double,
  y : Double,
  dx : Double,
  dy : Double,
) -> Unit {
  let length = @cmath.pow(dx * dx + dy * dy, 0.5)
  let nx = if length > 0.000001 { -dy / length } else { 0.0 }
  let ny = if length > 0.000001 { dx / length } else { 1.0 }
  for side in [-1.0, 1.0] {
    let px = x + nx * ROUTE_WIDTH * side
    let py = y + ny * ROUTE_WIDTH * side
    positions.push(px)
    positions.push(
      terrain.height_at(px, py) / 1000.0 * VERTICAL_EXAGGERATION + ROUTE_LIFT,
    )
    positions.push(-py)
  }
}
