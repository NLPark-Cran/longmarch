///|
struct App {
  renderer : @nodes.Renderer
  camera : @core.Object3D
  waypoints : Array[Waypoint]
  /// Arc length, along the flight path, at which each waypoint is reached.
  waypoint_at : Array[Double]
  route_total : Double
  mut progress : Double
  mut place : String
}

///|
let app : Ref[App?] = { val: None }

///|
/// Distance of the camera behind the current point, in kilometres. Far enough
/// that the plateau reads as terrain rather than as a wall of polygons: the
/// grid cell is 0.9 km, so anything under ~15 km shows individual quads.
const CAMERA_BACK : Double = 46.0

///|
/// Clearance above the terrain under the camera, in kilometres. The camera
/// sits on a smoothed ceiling so it never dives into a ridge or skims a peak.
const CAMERA_UP : Double = 17.0

///|
pub fn start(
  canvas : @core.JsValue,
  width : Double,
  height : Double,
  pixel_ratio : Double,
  terrain_json : String,
  heights : @core.TypedArray,
  on_ready : (String?, String) -> Unit,
  on_place : (String) -> Unit,
) -> Unit {
  let renderer = @webgpu.WebGPURenderer::new(canvas~)
  renderer.set_pixel_ratio(pixel_ratio)
  renderer.set_size(width, height, update_style=false)
  renderer.tone_mapping = @core.ACESFilmicToneMapping
  renderer.tone_mapping_exposure = 1.15
  let scene = @core.Scene::new()
  let camera = @core.PerspectiveCamera::new(
    fov=48.0,
    aspect=width / height,
    near=0.5,
    far=24000.0,
  )

  let terrain = Terrain::parse(terrain_json, heights)
  scene.add(build_sky()) |> ignore
  scene.add(build_terrain_mesh(terrain)) |> ignore
  scene.add(build_route(terrain)) |> ignore

  let scene_data = scene.as_scene()
  // Exponential-away-from-camera fog, tuned so the far edge of the grid
  // dissolves into the sky. Density 0.00010 keeps the first few ridges fully
  // solid and only greys out what is more than ~40 km away; anything denser
  // washes the foreground into flat white.
  scene_data.fog = Some(
    @core.FogExp2(
      @core.FogExp2::new(color=@math.Color::from_hex(0x9fb8d0), density=0.00010),
    ),
  )

  // No lights in the scene: every surface here is MeshBasicMaterial with its
  // shading baked into vertex colours, so a light rig would only cost frames.

  // Flight path. The vertical component is a smoothed ceiling: take the max
  // elevation in a window around each sample, then blur it, so the camera
  // glides over ridges instead of tracing every gully.
  let ceiling = flight_ceiling(terrain)
  let route : Array[@math.Vector3] = []
  let points = terrain.waypoints
  for k in 0..<(points.length() - 1) {
    let a = points[k]
    let b = points[k + 1]
    let steps = 24
    for s in 0..<steps {
      let t = s.to_double() / steps.to_double()
      let x = a.x + (b.x - a.x) * t
      let y = a.y + (b.y - a.y) * t
      let elev = ceiling.height_at(x, y)
      route.push(
        @math.Vector3::new(x, elev / 1000.0 * VERTICAL_EXAGGERATION, -y),
      )
    }
  }
  let last = points[points.length() - 1]
  route.push(
    @math.Vector3::new(
      last.x,
      ceiling.height_at(last.x, last.y) / 1000.0 * VERTICAL_EXAGGERATION,
      -last.y,
    ),
  )
  let route_lengths : Array[Double] = [0.0]
  for k in 1..<route.length() {
    route_lengths.push(route_lengths[k - 1] + route[k].distance_to(route[k - 1]))
  }
  let route_total = route_lengths[route_lengths.length() - 1]

  // The route samples 24 points per segment, so waypoint k lands at k * 24.
  let waypoint_at : Array[Double] = []
  for k in 0..<points.length() {
    waypoint_at.push(route_lengths[(k * 24).min(route_lengths.length() - 1)])
  }

  app.val = Some({
    renderer,
    camera,
    waypoints: points,
    waypoint_at,
    route_total,
    progress: 0.0,
    place: "",
  })

  renderer.init(on_done=fn(error) {
    if error is Some(_) {
      on_ready(error, "")
      return
    }
    renderer.set_animation_loop(
      Some(fn(_now, _frame) {
        let state = app.val.unwrap()
        place_camera(camera, route, route_lengths, route_total, state.progress)
        let place = place_at(
          state.waypoints,
          state.waypoint_at,
          state.route_total,
          state.progress,
        )
        if place != state.place {
          state.place = place
          on_place(place)
        }
        renderer.render(scene, camera)
      }),
    )
    let backend = if renderer.backend.has_flag("isWebGPUBackend") {
      "WebGPU"
    } else {
      "WebGL 2"
    }
    on_ready(None, backend)
  })
}

///|
/// The name of the last waypoint reached at this progress.
fn place_at(
  waypoints : Array[Waypoint],
  waypoint_at : Array[Double],
  total : Double,
  progress : Double,
) -> String {
  let target = total * progress.clamp(min=0.0, max=1.0)
  let mut name = waypoints[0].name
  for k in 0..<waypoints.length() {
    if waypoint_at[k] <= target {
      name = waypoints[k].name
    }
  }
  name
}

///|
/// A heightfield whose every sample is the maximum of its neighbourhood,
/// blurred twice. Flying over this follows the ridgelines, not the valleys.
fn flight_ceiling(terrain : Terrain) -> Terrain {
  let nx = terrain.nx
  let ny = terrain.ny
  let raw = terrain.heights
  let raised : Array[Double] = []
  let radius = 4
  for j in 0..<ny {
    for i in 0..<nx {
      let mut peak = 0.0
      for dj in -radius..=radius {
        let jj = j + dj
        if jj < 0 || jj >= ny {
          continue
        }
        for di in -radius..=radius {
          let ii = i + di
          if ii < 0 || ii >= nx {
            continue
          }
          peak = peak.max(raw[jj * nx + ii])
        }
      }
      raised.push(peak)
    }
  }
  // Two passes of a box blur turn the stair-stepped max into a smooth ramp.
  let blurred = blur(blur(raised, nx, ny), nx, ny)
  { ..terrain, heights: @core.TypedArray::float32(blurred) }
}

///|
fn blur(
  source : Array[Double],
  nx : Int,
  ny : Int,
) -> Array[Double] {
  let radius = 6
  let out : Array[Double] = []
  for j in 0..<ny {
    for i in 0..<nx {
      let mut sum = 0.0
      let mut count = 0
      for dj in -radius..=radius {
        let jj = j + dj
        if jj < 0 || jj >= ny {
          continue
        }
        for di in -radius..=radius {
          let ii = i + di
          if ii < 0 || ii >= nx {
            continue
          }
          sum += source[jj * nx + ii]
          count += 1
        }
      }
      out.push(sum / count.to_double())
    }
  }
  out
}

///|
/// Positions the camera behind and above the point at `progress` along the route.
fn place_camera(
  camera : @core.Object3D,
  route : Array[@math.Vector3],
  lengths : Array[Double],
  total : Double,
  progress : Double,
) -> Unit {
  let target = total * progress.clamp(min=0.0, max=1.0)
  let mut k = 0
  while k < lengths.length() - 2 && lengths[k + 1] < target {
    k = k + 1
  }
  let span = lengths[k + 1] - lengths[k]
  let t = if span > 0.0 { (target - lengths[k]) / span } else { 0.0 }
  let here = route[k].clone().lerp(route[k + 1], t)

  // Look a little further along so the camera leads into the turn.
  let ahead_target = (target + 22.0).min(total)
  let mut m = k
  while m < lengths.length() - 2 && lengths[m + 1] < ahead_target {
    m = m + 1
  }
  let ahead_span = lengths[m + 1] - lengths[m]
  let ahead_t = if ahead_span > 0.0 {
    (ahead_target - lengths[m]) / ahead_span
  } else {
    0.0
  }
  let ahead = route[m].clone().lerp(route[m + 1], ahead_t)

  let direction = ahead.clone().sub(here)
  if direction.length() > 0.000001 {
    direction.normalize() |> ignore
  } else {
    direction.set(0.0, 0.0, -1.0) |> ignore
  }
  camera.position.set(
    here.x - direction.x * CAMERA_BACK,
    here.y + CAMERA_UP,
    here.z - direction.z * CAMERA_BACK,
  )
  |> ignore
  // Aim to the right of the path rather than straight down it, so the ribbon
  // sweeps through the frame instead of bisecting it.
  let side = @math.Vector3::new(direction.z, 0.0, -direction.x)
  let look = ahead.clone()
  look.x = look.x + side.x * 9.0
  look.z = look.z + side.z * 9.0
  look.y = look.y - 2.0
  camera.look_at(look)
}

///|
pub fn resize(width : Double, height : Double) -> Unit {
  guard app.val is Some({ renderer, camera, .. }) else { return }
  renderer.set_size(width, height, update_style=false)
  camera.as_perspective_camera().aspect = width / height
  camera.update_projection_matrix()
}

///|
/// Sets how far along the route the camera is, 0 to 1.
pub fn set_progress(progress : Double) -> Unit {
  guard app.val is Some(state) else { return }
  state.progress = progress
}

///|
fn main {

}
