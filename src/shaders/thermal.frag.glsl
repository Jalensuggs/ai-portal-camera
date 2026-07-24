vec3 thermalRamp(float value) {
  vec3 cold = vec3(0.02, 0.02, 0.35);
  vec3 mid = vec3(0.95, 0.05, 0.12);
  vec3 hot = vec3(1.0, 0.95, 0.2);
  return value < 0.55 ? mix(cold, mid, value / 0.55) : mix(mid, hot, (value - 0.55) / 0.45);
}
vec3 effectThermal(vec2 uv) {
  vec3 color = samplePortal(uv);
  float light = luminance(color);
  float edge = abs(light - luminance(samplePortal(uv + vec2(uTexel.x * 2.0, 0.0))));
  return thermalRamp(light) + edge * vec3(0.2, 0.8, 1.0) * 2.0;
}
