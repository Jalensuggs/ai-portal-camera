vec3 effectGlitch(vec2 uv) {
  float band = step(0.72, hash21(vec2(floor(uv.y * 38.0), floor(uTime * 9.0))));
  float shift = (hash21(vec2(floor(uv.y * 38.0), floor(uTime * 14.0))) - 0.5) * 0.07 * band;
  vec2 warped = uv + vec2(shift + sin(uv.y * 130.0 + uTime * 8.0) * 0.002, 0.0);
  float split = 0.006 + band * 0.014;
  return vec3(
    samplePortal(warped + vec2(split, 0.0)).r,
    samplePortal(warped).g,
    samplePortal(warped - vec2(split, 0.0)).b
  ) * 1.18;
}
