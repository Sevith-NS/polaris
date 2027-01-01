#include <metal_stdlib>
using namespace metal;

// t: place in the loop, 0 to 1. px: size of a 4K pixel here. span: length of the loop in steps of 20 seconds, so that
// things that travel keep their speed in a longer loop. zoom, gain, lift: framing for upright pictures.
struct U { float2 res; float t; float px; float bloom; float levels; uint seed; float zoom; float gain; float lift; float span; float pad; };
struct V { float4 pos [[position]]; float size [[point_size]]; float2 c [[flat]]; float sigma [[flat]]; float disc [[flat]]; float side [[flat]]; };

constant float TAU = 6.283185307179586;

static uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28) + 4u)) ^ s) * 277803737u; return (w >> 22) ^ w; }
static float r1(uint a, uint salt) { return float(pcg(pcg(a) ^ (salt * 2654435769u))) / 4294967296.0; }
static float4 r4(uint a, uint salt) { uint h = pcg(pcg(a) ^ (salt * 2654435769u)); uint i = pcg(h + 1u), j = pcg(i + 7u), k = pcg(j + 13u); return float4(h, i, j, k) / 4294967296.0; }
static float gaussian(float2 h) { return sqrt(-2.0 * log(max(h.x, 1e-7))) * cos(TAU * h.y); }

static V none() { V o; o.pos = float4(9, 9, 0, 1); o.size = 0; o.c = 0; o.sigma = 1; o.disc = 0; o.side = 0; return o; }

static float2 pole();
/** An upright frame steps back around the star and moves it up, so the text has room under it. */
static float2 framed(float2 p, constant U& u) { return pole() + (p - pole()) * u.zoom + float2(0, u.lift); }
// One soft point. `p` is in screen units (y from -1 to 1), `sigma` its blur in 4K pixels, `flux` its light in total.
static V dot_at(float2 p, float sigma, float2 flux, constant U& u) {
  float aspect = u.res.x / u.res.y;
  p = framed(p, u); flux *= u.zoom;
  if (abs(p.x) > aspect + 0.1 || abs(p.y) > 1.1 || flux.x + flux.y <= 0) return none();
  V o;
  float s = max(sigma * u.px, 0.55);
  bool disc = s > 2.2;                                   // far out of focus: a lens disc, not a bell
  float r = disc ? s * 2.0 : s;
  o.pos = float4(p.x / aspect, p.y, 0, 1);
  o.size = min(disc ? 2.0 * r + 2.0 : 6.0 * s, 500.0);
  o.sigma = r; o.disc = disc ? 1 : 0; o.side = o.size;
  o.c = flux * u.px * u.px / (disc ? 3.14159 * r * r : TAU * s * s);
  return o;
}

static V glow_at(float2 p, float sigma, float2 flux, constant U& u) {
  float aspect = u.res.x / u.res.y, s = max(sigma * u.px, 0.55); p.y += u.lift;
  V o; o.pos = float4(p.x / aspect, p.y, 0, 1); o.size = min(6.4 * s, 510.0); o.sigma = s; o.disc = 0; o.side = o.size;
  o.c = flux * u.px * u.px / (TAU * s * s);
  return o;
}

fragment float2 f_dot(V in [[stage_in]], float2 q [[point_coord]]) {
  float d = length((q - 0.5) * in.side);
  float w = in.disc > 0.5 ? (1.0 - smoothstep(in.sigma - 1.2, in.sigma + 0.8, d)) * (0.72 + 0.28 * smoothstep(0.0, in.sigma, d)) : exp(-d * d / (2.0 * in.sigma * in.sigma));
  return in.c * w;
}

// --------------------------------------------------------------- star-trails (Still point)
// The camera stands inside the sky, looking up towards the pole. Every star circles it; the pole star doesn't move.
vertex V v_trails(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  const uint PER = 1400;
  uint s = id / PER, k = id % PER;
  float4 h = r4(s, 11), g = r4(s, 12);
  float a = (float(k) + r1(id, 5)) / PER;                // 0 at the tail, 1 at the star
  float th = acos(mix(cos(0.035), cos(2.05), pow(h.x, 0.85)));
  float life = fract(u.t + h.y);
  float fade = smoothstep(0.0, 0.2, life) * smoothstep(1.0, 0.8, life);
  float len = 0.75;
  float ph = h.w * TAU + 0.62 * u.span * (life - 0.5) - len * (1.0 - a);
  float3 d = float3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th));
  float tilt = 0.40;                                     // the pole sits above the middle
  float3 v = float3(d.x, d.y * cos(tilt) + d.z * sin(tilt), -d.y * sin(tilt) + d.z * cos(tilt));
  if (v.z < 0.06) return none();
  float2 p = v.xy / v.z * 1.02;
  float mag = pow(g.x, 14.0) * 5.0 + 0.045 + 0.30 * pow(g.y, 5.0);   // few bright stars, many faint ones
  float trail = pow(a, 3.2) * 0.75 + 0.25 * a * a;
  float2 copy = (p - float2(0, -0.38)) / float2(0.95, 0.46);         // the copy sits here, so the sky is quieter around it
  float calm = mix(0.20, 1.0, smoothstep(-1.0, 0.20, p.y)) * (1.0 - 0.80 * exp(-dot(copy, copy)));
  float reach = smoothstep(2.35, 0.55, length(p - float2(0, 0.43)));
  float light = mag * trail * fade * smoothstep(0.06, 0.35, v.z) * 0.80 * min(th, 1.3) * calm * (0.12 + 0.88 * reach);
  return dot_at(p, 0.60 + 0.05 * min(mag, 3.0), float2(light, 0), u);
}

vertex V v_pole(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  float4 h = r4(id, 21);
  float2 c = float2(0, tan(0.40) * 1.02);
  float2 g = float2(gaussian(h.xy), gaussian(h.zw));
  float2 p; float light;
  if (id % 3 == 0) { p = g * 0.0030; light = 1.1; }
  else {                                                 // the four fine rays of the mark, the upper one longest
    uint arm = id % 4; float l = pow(h.x, 2.4);
    float len = arm == 0 ? 0.150 : arm == 1 ? 0.098 : 0.086;
    float2 dir = arm == 0 ? float2(0, 1) : arm == 1 ? float2(0, -1) : arm == 2 ? float2(1, 0) : float2(-1, 0);
    p = dir * l * len + float2(dir.y, dir.x) * g.x * 0.0019 * (1.0 - l) * (1.0 - l); light = 0.62 * (1.0 - l);
  }
  return dot_at(c + p, 0.7, float2(light, 0), u);
}

// --------------------------------------------------------------- combined (on the landing page)
// The same sky. Faint stars become threads as fine as the grooves of a record, and one lamp lies across them.
constant float TILT = 0.40;                              // the pole sits above the middle
constant float LAMP = 0.08, WIDE = 14.0, DARK = 0.06, GAIN = 2.6, GLINT = 6.0;
constant float TURN = 0.62;                              // how far a star goes in 20 seconds, in radians
static bool sky(float th, float ph, thread float2& p, thread float& depth) {
  float3 d = float3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th));
  float3 v = float3(d.x, d.y * cos(TILT) + d.z * sin(TILT), -d.y * sin(TILT) + d.z * cos(TILT));
  depth = v.z;
  if (v.z < 0.06) return false;
  p = v.xy / v.z * 1.02;
  return true;
}
static float2 pole() { return float2(0, tan(TILT) * 1.02); }
static float hash1(float x, uint salt) { return r1(uint(int(x) + 100000), salt); }
static float noise1(float x, uint salt) { float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(hash1(i, salt), hash1(i + 1.0, salt), f); }
/** How bright the sky is at each distance from the pole, like the rings of a planet. */
static float rings(float th) {
  float wide = pow(noise1(th * 9.0, 91), 1.6) * (0.55 + 0.9 * noise1(th * 31.0, 92));
  float fine = noise1(th * 120.0, 93), glint = pow(noise1(th * 210.0, 94), 9.0);   // a few grooves catch far more light
  return 0.16 + 1.35 * wide + 0.35 * fine * (0.4 + wide) + GLINT * glint * (0.25 + wide);
}
/** A lamp on fine circular grooves shines as two wedges that meet at the pole. They sway a little in each loop. */
static float sheen(float2 p, float t, float gain) {
  float2 r = p - pole(); float l = max(length(r), 1e-3); r /= l;
  float at = LAMP + 0.10 * sin(TAU * t) + 0.10 * l;      // the angle of the lamp, bending with distance
  float s = r.x * sin(at) - r.y * cos(at);               // across the lamp's direction
  float k = 1.0 - s * s;
  return DARK + GAIN * gain * (0.80 * pow(k, WIDE) + 0.75 * pow(k, WIDE * 5.0));
}
static float quiet(float2 p, constant U& u) {            // the copy sits here, so the sky is calmer around it
  if (u.res.x < u.res.y) {
    float2 q = framed(p, u), low = (q - float2(0, -0.17)) / float2(0.85, 0.44);
    return mix(0.30, 1.0, smoothstep(-1.0, 0.10, q.y)) * (1.0 - 0.86 * exp(-dot(low, low) * dot(low, low)));
  }
  float2 copy = (p - float2(0, -0.38)) / float2(0.95, 0.46);
  return mix(0.20, 1.0, smoothstep(-1.0, 0.20, p.y)) * (1.0 - 0.82 * exp(-dot(copy, copy)));
}
vertex V v_threads(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  const uint PER = 1500;
  uint s = id / PER;
  float4 h = r4(s, 111), g = r4(id, 112);
  float a = g.x;                                         // 0 at the tail, 1 at the front
  float c = pow(h.x, 0.60), th = acos(mix(cos(0.030), cos(2.05), c));
  float even = (1.25 * pow(c, 0.25)) / (1.6667 * pow(c, 0.6667)) * 0.6;   // more grains far from the pole, each with less light
  float life = fract(u.t + h.y);
  float fade = smoothstep(0.0, 0.25, life) * smoothstep(1.0, 0.75, life);
  float len = 0.9 + 1.1 * h.z;
  float ph = h.w * TAU + TURN * u.span * (life - 0.5) - len * (1.0 - a);
  float2 p; float z;
  if (!sky(th + 0.0014 * gaussian(g.yz), ph, p, z)) return none();
  float shape = smoothstep(0.0, 0.35, a) * smoothstep(1.0, 0.80, a);
  float reach = smoothstep(2.6, 0.45, length(p - pole()));
  float spark = 0.62 + 2.6 * pow(g.w, 6.0);              // most grains are faint and a few catch the light
  float light = 0.028 * u.zoom * even * rings(th) * sheen(p, u.t, u.gain) * shape * fade * spark * min(th * 1.6, 1.0) * quiet(p, u) * (0.10 + 0.90 * reach) * smoothstep(0.06, 0.35, z);
  return dot_at(p, 0.58, float2(light, 0), u);
}
vertex V v_trails2(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  const uint PER = 1300;
  uint s = id / PER, k = id % PER;
  float4 h = r4(s, 11), g = r4(s, 12), j = r4(id, 13);
  float a = (float(k) + j.x) / PER;
  a = 1.0 - (1.0 - a) * (1.0 - a) * 0.5 - (1.0 - a) * 0.5;            // more grains near the star
  float th = acos(mix(cos(0.035), cos(2.05), pow(h.x, 0.85)));
  float life = fract(u.t + h.y);
  float fade = smoothstep(0.0, 0.2, life) * smoothstep(1.0, 0.8, life);
  float ph = h.w * TAU + TURN * u.span * (life - 0.5) - 0.75 * (1.0 - a);
  float loose = pow(1.0 - a, 1.6);                       // the tail comes apart into dust
  float2 p; float z;
  if (!sky(th + gaussian(j.yz) * (0.00025 + 0.0035 * loose * j.w), ph, p, z)) return none();
  float mag = pow(g.x, 14.0) * 5.0 + 0.045 + 0.30 * pow(g.y, 5.0);
  float trail = pow(a, 3.2) * 0.75 + 0.25 * a * a;
  float reach = smoothstep(2.35, 0.55, length(p - pole()));
  float grain = mix(1.0, 0.25 + 4.5 * pow(j.w, 5.0), smoothstep(0.98, 0.70, a));
  float light = mag * trail * fade * grain * smoothstep(0.06, 0.35, z) * 0.85 * min(th, 1.3) * quiet(p, u) * (0.12 + 0.88 * reach) * (0.55 + 0.75 * sheen(p, u.t, u.gain));
  return dot_at(p, 0.58 + 0.05 * min(mag, 3.0), float2(light, 0), u);
}
vertex V v_orbit_dust(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  float4 h = r4(id, 121), g = r4(id, 122);
  float life = fract(u.t + h.y);
  float fade = smoothstep(0.0, 0.25, life) * smoothstep(1.0, 0.75, life);
  float th = acos(mix(cos(0.05), cos(1.9), h.x));
  float ph = h.w * TAU + TURN * 0.55 * u.span * (life - 0.5);
  float2 p; float z;
  if (!sky(th, ph, p, z)) return none();
  float near = pow(h.z, 16.0);
  float light = fade * (0.05 + 6.0 * pow(g.z, 22.0)) * 0.75 * quiet(p, u) * smoothstep(0.06, 0.35, z);
  return dot_at(p, 0.60 + near * 2.6, float2(light, 0), u);
}
// The star of the mark, out of overlapping soft lights, so its edge is smooth at any size.
vertex V v_star(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  float2 c = pole();
  if (id < 5) {
    const float size[5] = { 2.7, 6.5, 17.0, 40.0, 78.0 };
    const float flux[5] = { 460, 260, 300, 520, 900 };
    return glow_at(c, size[id], float2(flux[id], 0), u);
  }
  uint arm = id % 4; float l = float(id / 4) / 1250.0;
  float len = arm == 0 ? 0.168 : arm == 1 ? 0.110 : 0.096;
  float2 dir = arm == 0 ? float2(0, 1) : arm == 1 ? float2(0, -1) : arm == 2 ? float2(1, 0) : float2(-1, 0);
  float thin = (1.0 - l) * (1.0 - l);
  return glow_at(c + dir * l * len, 0.55 + 2.3 * thin * thin, float2(7.0 * thin * (0.25 + 0.75 * thin), 0), u);
}

// --------------------------------------------------------------- currents (Two currents)
struct Sheet { float phase, twist, y, z, width, curl, tempo; };
static float3 sheet(float s, float a, Sheet k, float t) {
  float w = TAU * t;
  float x = mix(-2.7, 2.7, s);
  float3 c = float3(x, k.y + 0.34 * sin(0.75 * x + k.phase + w * k.tempo) + 0.06 * sin(1.9 * x - w + k.phase * 2.0),
                       k.z + 0.70 * cos(0.75 * x + k.phase + 0.6 * sin(w)));
  float th = k.twist + 0.8 * x + k.phase + 0.45 * sin(0.8 * x - w * k.tempo) + 0.22 * sin(w + x * 1.3);
  float W = k.width * (0.86 + 0.22 * sin(1.7 * x + w + k.phase));
  float2 dir = float2(cos(th), sin(th)), nor = float2(-dir.y, dir.x);
  float b = a * k.curl;                                  // the sheet is curled across, so its edges catch the light
  c.yz += dir * W * sin(b) / k.curl * 1.6 + nor * W * (cos(b) - 0.75) * 0.55;
  return c;
}
static V sheet_point(uint id, Sheet k, float threads, constant U& u, float flux, float focus) {
  float4 h = r4(id, 31), g = r4(id, 32);
  float life = fract(u.t + g.z);
  float fade = smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.85, life);
  float s = h.x + 0.030 * u.span * (life - 0.5);                  // the dust drifts along the sheet
  float a = h.y - 0.5;
  if (threads > 0) a = (floor(h.y * threads) + 0.5 + (r1(id, 35) < 0.45 ? 0.07 : 0.42) * gaussian(g.xy)) / threads - 0.5;
  float frill = pow(h.z, 9.0);                           // a few grains leave the edges
  a += sign(a) * frill * 0.42 * g.w;
  float3 p = sheet(s, a, k, u.t);
  p += (r4(id, 33).xyz - 0.5) * ((threads > 0 ? 0.002 : 0.010) + 0.30 * frill);
  float D = 3.3, z = D - p.z;
  if (z < 0.4) return none();
  float2 q = p.xy * D / z * 0.95;
  float coc = abs(z - focus) * 3.0 / z;
  float edge = smoothstep(0.5, 0.40, abs(a));
  float2 lamp = (q - float2(0.16 + 0.10 * sin(TAU * u.t), 0.24)) / float2(1.15, 0.80);   // one lamp near the crossing
  float lit = exp(-dot(lamp, lamp) * 1.35);
  if (r1(id, 36) > 0.16 + 1.05 * lit) return none();       // away from it the sheets thin out into dust
  flux *= 0.36 + 1.60 * lit;
  return dot_at(q, 0.60 + coc * coc * 2.2, float2(flux * fade * (0.35 + 0.65 * edge) * (0.6 + 0.8 * g.x), 0), u);
}
vertex V v_current_a(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  Sheet k = { 0.4, 0.5, 0.20, 0.30, 0.58, 2.3, 1 };
  return sheet_point(id, k, 0, u, 0.15, 3.0);
}
vertex V v_current_b(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  Sheet k = { 3.4, 1.7, 0.26, -0.45, 0.52, 1.6, -1 };
  return sheet_point(id, k, 96, u, 0.115, 3.75);
}
vertex V v_dust(uint id [[vertex_id]], constant U& u [[buffer(0)]]) {
  float4 h = r4(id, 41), g = r4(id, 42);
  float life = fract(u.t + h.w);
  float fade = smoothstep(0.0, 0.25, life) * smoothstep(1.0, 0.75, life);
  float z = mix(1.2, 7.0, h.z);
  float2 p = (h.xy - 0.5) * float2(5.6, 3.0) * z / 2.6 / (z / 2.6) + (g.xy - 0.5) * 0.10 * u.span * (life - 0.5);
  float near = smoothstep(2.0, 1.2, z);
  return dot_at(p, 0.62 + near * 2.4, float2(fade * (0.12 + 7.0 * pow(g.z, 16.0)) * 0.9, 0), u);
}

// --------------------------------------------------------------- developing the frame
kernel void k_down(texture2d<float, access::read> in [[texture(0)]], texture2d<float, access::write> out [[texture(1)]], uint2 g [[thread_position_in_grid]]) {
  float2 s = 0; for (uint y = 0; y < 4; y++) for (uint x = 0; x < 4; x++) s += min(in.read(g * 4 + uint2(x, y)).xy, 40.0);
  out.write(float4(s / 16.0, 0, 0), g);
}
static float2 blur(texture2d<float, access::read> in, uint2 g, int2 d) {
  float2 s = 0; float w = 0; int2 m = int2(in.get_width(), in.get_height()) - 1;
  for (int i = -12; i <= 12; i++) { float k = exp(-float(i * i) / 50.0); s += in.read(uint2(clamp(int2(g) + d * i, int2(0), m))).xy * k; w += k; }
  return s / w;
}
kernel void k_blur_h(texture2d<float, access::read> in [[texture(0)]], texture2d<float, access::write> out [[texture(1)]], uint2 g [[thread_position_in_grid]]) { out.write(float4(blur(in, g, int2(1, 0)), 0, 0), g); }
kernel void k_blur_v(texture2d<float, access::read> in [[texture(0)]], texture2d<float, access::write> out [[texture(1)]], uint2 g [[thread_position_in_grid]]) { out.write(float4(blur(in, g, int2(0, 1)), 0, 0), g); }

static float2 soft(texture2d<float, access::read> in, float2 uv) {
  float2 q = uv * float2(in.get_width(), in.get_height()) - 0.5; int2 i = int2(floor(q)); float2 f = q - floor(q); int2 m = int2(in.get_width(), in.get_height()) - 1;
  auto at = [&](int2 p) { return in.read(uint2(clamp(p, int2(0), m))).xy; };
  return mix(mix(at(i), at(i + int2(1, 0)), f.x), mix(at(i + int2(0, 1)), at(i + int2(1, 1)), f.x), f.y);
}
kernel void k_develop(texture2d<float, access::read> acc [[texture(0)]], texture2d<float, access::read> small [[texture(1)]], texture2d<float, access::read> wide [[texture(2)]],
                      texture2d<float, access::write> out [[texture(3)]], constant U& u [[buffer(0)]], uint2 g [[thread_position_in_grid]]) {
  float2 uv = (float2(g) + 0.5) / u.res;
  float2 l = acc.read(g).xy + u.bloom * (0.55 * soft(small, uv) + 0.45 * soft(wide, uv));
  float2 q = (uv - 0.5) * float2(u.res.x < u.res.y ? 0.55 : 1.0, 0.92);   // an upright frame keeps its light at the sides
  float v = 1.0 - 0.55 * smoothstep(0.18, 0.62, dot(q, q) * 2.0);
  float e = (l.x + l.y) * v;
  float y = 1.0 - exp(-e);                               // film shoulder: bright folds never clip
  y = pow(y, 1.0 / 2.2);
  float3 ink = float3(11, 11, 12) / 255.0;               // the page's own black, so the picture has no edge
  float3 paper = float3(0.985, 0.99, 1.0);
  float3 c = ink + (paper - ink) * y;
  uint h = pcg(g.x + pcg(g.y + pcg(u.seed))); uint h2 = pcg(h);
  c += (float(h) - float(h2)) / 4294967296.0 / u.levels;    // hides banding in the dark parts
  out.write(float4(c, 1), g);
}
