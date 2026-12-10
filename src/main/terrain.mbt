// Terrain grid baked by tools/fetch_terrain.py from AWS Terrain Tiles (terrarium
// encoding, zoom 9). The browser never talks to S3: the heightfield ships with
// the page.

///|
/// Grid definition plus route waypoints, read from web/assets/terrain.json.
pub struct Terrain {
  nx : Int
  ny : Int
  /// Grid corners in degrees; row 0 is lat0 (south), column 0 is lon0 (west).
  lat0 : Double
  lat1 : Double
  lon0 : Double
  lon1 : Double
  min_elev : Double
  max_elev : Double
  /// Local tangent plane about the grid centre, in kilometres per degree.
  km_per_deg_lat : Double
  km_per_deg_lon : Double
  heights : @core.TypedArray
  waypoints : Array[Waypoint]
}

///|
pub struct Waypoint {
  name : String
  x : Double
  y : Double
  elev : Double
}

///|
/// How far the grid spans in the local tangent plane, in kilometres.
pub fn Terrain::extent_km(self : Terrain) -> (Double, Double) {
  (
    (self.lon1 - self.lon0) * self.km_per_deg_lon,
    (self.lat1 - self.lat0) * self.km_per_deg_lat,
  )
}

///|
/// Bilinear elevation at a local tangent-plane position (x east, y north, km).
pub fn Terrain::height_at(self : Terrain, x : Double, y : Double) -> Double {
  let (w, h) = self.extent_km()
  let u = (x / w + 0.5) * (self.nx - 1).to_double()
  let v = (y / h + 0.5) * (self.ny - 1).to_double()
  if u < 0.0 || v < 0.0 || u > (self.nx - 1).to_double() || v > (self.ny - 1).to_double() {
    return 0.0
  }
  let i0 = u.floor().to_int()
  let j0 = v.floor().to_int()
  let i1 = if i0 + 1 < self.nx { i0 + 1 } else { i0 }
  let j1 = if j0 + 1 < self.ny { j0 + 1 } else { j0 }
  let fu = u - i0.to_double()
  let fv = v - j0.to_double()
  let a = self.heights[j0 * self.nx + i0]
  let b = self.heights[j0 * self.nx + i1]
  let c = self.heights[j1 * self.nx + i0]
  let d = self.heights[j1 * self.nx + i1]
  (a * (1.0 - fu) + b * fu) * (1.0 - fv) + (c * (1.0 - fu) + d * fu) * fv
}

///|
fn number_field(json : Json, key : String) -> Double {
  guard json is Object(fields) else { abort("terrain.json: expected an object") }
  guard fields.get(key) is Some(Number(value, ..)) else {
    abort("terrain.json: missing number field \{key}")
  }
  value
}

///|
fn string_field(json : Json, key : String) -> String {
  guard json is Object(fields) else { abort("terrain.json: expected an object") }
  guard fields.get(key) is Some(String(value)) else {
    abort("terrain.json: missing string field \{key}")
  }
  value
}

///|
fn array_field(json : Json, key : String) -> Array[Json] {
  guard json is Object(fields) else { abort("terrain.json: expected an object") }
  guard fields.get(key) is Some(Array(value)) else {
    abort("terrain.json: missing array field \{key}")
  }
  value
}

///|
/// Reads the JSON header and the Float32 heightfield the page hands over.
pub fn Terrain::parse(json_text : String, heights : @core.TypedArray) -> Terrain {
  let json = @json.parse(json_text) catch {
    error => abort("terrain.json: \{error}")
  }
  let waypoints : Array[Waypoint] = []
  for item in array_field(json, "waypoints") {
    waypoints.push({
      name: string_field(item, "name"),
      x: number_field(item, "x"),
      y: number_field(item, "y"),
      elev: number_field(item, "elev"),
    })
  }
  {
    nx: number_field(json, "nx").to_int(),
    ny: number_field(json, "ny").to_int(),
    lat0: number_field(json, "lat0"),
    lat1: number_field(json, "lat1"),
    lon0: number_field(json, "lon0"),
    lon1: number_field(json, "lon1"),
    min_elev: number_field(json, "minElev"),
    max_elev: number_field(json, "maxElev"),
    km_per_deg_lat: number_field(json, "kmPerDegLat"),
    km_per_deg_lon: number_field(json, "kmPerDegLon"),
    heights,
    waypoints,
  }
}
