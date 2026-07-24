vec3 effectLiquid(vec2 uv) {
  vec2 centered = uv - 0.5;
  float radius = length(centered);
  float wave = sin(radius * 42.0 - uTime * 5.0) * 0.008;
  float noise = (hash21(floor(uv * 80.0) + floor(uTime * 8.0)) - 0.5) * 0.006;
  vec2 warped = uv + normalize(centered + 0.0001) * (wave + noise);
  float split = 0.007 * smoothstep(0.0, 0.7, radius);
  return vec3(
    samplePortal(warped + vec2(split, 0.0)).r,
    samplePortal(warped).g,
    samplePortal(warped - vec2(split, 0.0)).b
  ) * vec3(0.92, 1.08, 1.15);
}
