/**
 * The brand mesh of cover and closing.
 *
 * Derived from the mesh gradient of Paper Shaders, Copyright 2026 Paper,
 * Apache-2.0 (see licenses/paper-shaders). Kept: the flow and the pull of the
 * roaming spots. Changed: colours blend in OKLab instead of sRGB, green keeps
 * away from the type, and anchored spots ride the flow but hold their place on
 * screen (green on the right, blue behind the title). The last line dithers,
 * so the wide gradients show no bands.
 */
export const meshFragmentShader = `#version 300 es
precision highp float;

uniform float u_time;
uniform mediump vec2 u_resolution;
uniform vec4 u_blue;
uniform vec4 u_deepBlue;
uniform vec4 u_green;
out vec4 fragColor;

vec3 toOklab(vec3 srgb) {
  vec3 linear = mix(srgb / 12.92, pow((srgb + .055) / 1.055, vec3(2.4)), step(.04045, srgb));
  vec3 lms = pow(mat3(.4122214708, .2119034982, .0883024619, .5363325363, .6806995451, .2817188376, .0514459929, .1073969566, .6299787005) * linear, vec3(1. / 3.));
  return mat3(.2104542553, 1.9779984951, .0259040371, .7936177850, -2.4285922050, .7827717662, -.0040720468, .4505937099, -.8086757660) * lms;
}
vec3 toSrgb(vec3 oklab) {
  vec3 lms = mat3(1., 1., 1., .3963377774, -.1055613458, -.0894841775, .2158037573, -.0638541728, -1.2914855480) * oklab;
  vec3 linear = clamp(mat3(4.0767416621, -1.2684380046, -.0041960863, -3.3077115913, 2.6097574011, -.7034186147, .2309699292, -.3413193965, 1.7076147010) * (lms * lms * lms), 0., 1.);
  return mix(linear * 12.92, 1.055 * pow(linear, vec3(1. / 2.4)) - .055, step(.0031308, linear));
}

vec2 flow(vec2 screen, float t) {
  vec2 uv = screen - vec2(.14, 0.) + .5;
  float radius = smoothstep(0., 1., length(uv - .5));
  float centre = 1. - radius;
  for (float i = 1.; i <= 2.; i++) {
    uv.x += centre / i * sin(t + i * .4 * smoothstep(0., 1., uv.y)) * cos(.2 * t + i * 2.4 * smoothstep(0., 1., uv.y));
    uv.y += centre / i * cos(t + i * 2. * smoothstep(0., 1., uv.x));
  }
  float angle = -1.5 * radius;
  return mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * (uv - .5) + .5;
}
vec2 roaming(float i, float t) {
  float a = i * .37;
  float b = .6 + fract(i / 3.) * .9;
  float c = .8 + fract((i + 1.) / 4.);
  return .5 + .5 * vec2(sin(t * b + a), cos(t * c + a * 1.5));
}
float pull(vec2 uv, vec2 spot) { return 1. / (pow(length(uv - spot), 3.5) + 1e-3); }

float typeNearby(vec2 screen) {
  float title = 1. - smoothstep(.10, .78, screen.x + .50 * max(abs(screen.y - .03) - .25, 0.));
  float footer = 1. - smoothstep(.80, 2.4, length((screen - vec2(.70, -.415)) / vec2(.16, .05)));
  return max(title, .8 * footer);
}
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 screen = (gl_FragCoord.xy - .5 * u_resolution) / u_resolution.y;
  float t = .5 * (u_time + 41.5);
  vec2 uv = flow(screen, t);

  float anchoredGreen = 1.35 * pull(uv, flow(vec2(.75 + .09 * sin(t * .83), .16 + .14 * cos(t * .71)), t));
  float roamingGreen = pull(uv, roaming(2., t)) + pull(uv, roaming(5., t));
  float blue = 1.6 * pull(uv, flow(vec2(-.30, .05), t)) + 1.2 * pull(uv, flow(vec2(-.62, -.30), t))
    + pull(uv, roaming(0., t)) + pull(uv, roaming(3., t));
  float deepBlue = pull(uv, roaming(1., t)) + pull(uv, roaming(4., t)) + .9 * pull(uv, flow(vec2(.46 + .08 * cos(t * .6), -.36), t));
  float total = anchoredGreen + roamingGreen + blue + deepBlue;

  float heldBack = typeNearby(screen);
  float green = (anchoredGreen + roamingGreen * mix(1., .15, heldBack)) / total;
  vec3 colour = mix(toOklab(u_blue.rgb), toOklab(u_deepBlue.rgb), smoothstep(.15, .95, deepBlue / total));
  colour = mix(colour, toOklab(u_green.rgb), smoothstep(.06 + heldBack * .75, .96 + heldBack * .75, green));

  float dither = (noise(gl_FragCoord.xy) + noise(gl_FragCoord.yx + 7.) - 1.) / 170.;
  fragColor = vec4(toSrgb(colour) + dither, 1.);
}
`
