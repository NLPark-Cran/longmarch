// 地形着色。高程和法线来自两张 RGBA8 图，片元里还原。
//
// 高度存成 16 位分高低字节：2500 米落差摊到 65535 级，每级 4 厘米，
// 不会出现 8 位单通道那种 10 米一级的台阶。
// 法线存 x 和 z，y 用 sqrt(1 - x² - z²) 补回来。
//
// 材质走航拍照片的路子：不同坡度给不同色调、山脊有明确的受光边、
// 高处混一点灰白。不是一片均匀的绿。

export const TERRAIN_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aGrid;

uniform mat4 uViewProj;
uniform sampler2D uHeight;
uniform vec2 uGridSize;
uniform float uSpacing;
uniform float uSpacingZ;
uniform float uExaggerate;
uniform float uMinElev;
uniform float uElevSpan;
uniform float uWorldScale;

out vec3 vWorld;
out vec2 vUv;
out float vElev;

float unpackHeight(vec2 uv) {
  vec4 texel = texture(uHeight, uv);
  return (texel.r * 255.0 * 256.0 + texel.g * 255.0) / 65535.0;
}

void main() {
  vec2 uv = aGrid;
  float elev = uMinElev + unpackHeight(uv) * uElevSpan;

  // 地形整体放大，方形边界推到视口外；采样仍用原始 UV。
  vec3 world;
  world.x = (uv.x - 0.5) * uSpacing * (uGridSize.x - 1.0) * uWorldScale;
  world.z = (uv.y - 0.5) * uSpacingZ * (uGridSize.y - 1.0) * uWorldScale;
  world.y = (elev - uMinElev) * uExaggerate * uWorldScale;

  vWorld = world;
  vUv = uv;
  vElev = elev;

  gl_Position = uViewProj * vec4(world, 1.0);
}
`;

export const TERRAIN_FS = `#version 300 es
precision highp float;

in vec3 vWorld;
in vec2 vUv;
in float vElev;

uniform sampler2D uNormal;
uniform sampler2D uAO;
uniform vec3 uLight;
uniform float uLightIntensity;
uniform vec3 uTint;
uniform vec3 uCamera;
uniform float uMinElev;
uniform float uMaxElev;
uniform float uHalfX;
uniform float uHalfZ;
uniform float uTime;

out vec4 fragColor;

vec3 terrainNormal(vec2 uv) {
  vec4 texel = texture(uNormal, clamp(uv, 0.0, 1.0));
  vec2 xz = texel.rg * 2.0 - 1.0;
  float y = sqrt(max(0.0, 1.0 - dot(xz, xz)));
  return vec3(xz.x, y, xz.y);
}

void main() {
  vec3 n = terrainNormal(vUv);

  float t = clamp((vElev - uMinElev) / max(1.0, uMaxElev - uMinElev), 0.0, 1.0);

  // 坡向明暗。主光从西北来，仰角 38 度；再补一盏很弱的天光，
  // 让背光坡不是死黑，还能看出走向。
  float lambert = max(dot(n, uLight), 0.0);
  float sky = 0.5 + 0.5 * n.y;
  float lit = pow(lambert, 1.06) * 3.10 * uLightIntensity + sky * 0.62;

  // 坡度：法线越偏向水平，坡越陡。
  float steep = 1.0 - n.y;

  // 底色。低处是河谷的灰青，中段是植被的暗绿，高处转成岩土的暖灰。
  vec3 valley = vec3(0.142, 0.168, 0.162);
  vec3 plant  = vec3(0.236, 0.298, 0.218);
  vec3 rock   = vec3(0.448, 0.462, 0.418);
  vec3 peak   = vec3(0.640, 0.660, 0.640);

  vec3 tint = mix(valley, plant, smoothstep(0.01, 0.34, t));
  tint = mix(tint, rock, smoothstep(0.42, 0.80, t));
  tint = mix(tint, peak, smoothstep(0.82, 0.99, t));

  // 陡坡露岩：坡度大的地方往冷灰偏，这是航拍里最明显的一层。
  tint = mix(tint, vec3(0.386, 0.404, 0.382), smoothstep(0.20, 0.68, steep) * 0.55);

  vec3 color = tint * lit * uTint;

  // 环境光遮蔽：山谷和背光面更暗，山脊更亮。
  float ao = texture(uAO, vUv).r;
  color *= ao;

  // 山脊：正对光源又接近水平面的地方挑一条窄边，山就有了骨头。
  float crest = smoothstep(0.86, 0.995, n.y) * smoothstep(0.18, 0.72, lambert);
  color += vec3(0.120, 0.128, 0.118) * crest;

  // 沟谷压暗：低处、凹陷处、背光处一起收，河道会自己显出来。
  float hollow = (1.0 - smoothstep(0.0, 0.26, t)) * (1.0 - smoothstep(0.0, 0.55, lambert));
  color *= 1.0 - hollow * 0.48;

  // 等高线。每 200 米一条，只在坡面显，细到几乎看不出但能定住体积。
  float band = vElev / 200.0;
  float gap = abs(fract(band - 0.5) - 0.5) / max(fwidth(band), 1e-5);
  float line = 1.0 - min(gap, 1.0);
  color = mix(color, color + vec3(0.030), line * 0.26 * smoothstep(0.04, 0.30, t));

  // 边缘溶进背景，按实际公里数算。
  // 用 UV 比例的话，地形范围一变，可看区域就跟着变，没法控制。
  vec2 rel = (vUv - 0.5) * 2.0;
  float radius = length(rel);
  float fade = 1.0 - smoothstep(0.70, 1.32, radius);
  color *= fade * fade;

  // 大气：远处抬向背景色，别在边缘留一圈发亮的晕。
  float d = length(vWorld - uCamera);
  float haze = 1.0 - exp(-d * 0.00062);
  color = mix(color, vec3(0.016, 0.027, 0.039), haze * 0.55);

  // 极轻的颗粒，压住大面积渐变的色带。
  float grain = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  color += (grain - 0.5) * 0.008;

  // 让地形退成背景。饱和度降下来、对比收一点，
  // 山形还在，但它不再跟左侧的文字抢注意力。
  float lum = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(lum), color, 0.78) * 0.88;

  fragColor = vec4(color, 1.0);
}
`;
