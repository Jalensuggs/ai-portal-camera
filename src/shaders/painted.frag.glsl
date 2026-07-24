vec3 effectPainted(vec2 uv) {
  vec3 mean = vec3(0.0);
  float total = 0.0;
  for (int x = -2; x <= 2; x++) {
    for (int y = -2; y <= 2; y++) {
      float weight = 1.0 - 0.12 * length(vec2(float(x), float(y)));
      mean += samplePortal(uv + vec2(float(x), float(y)) * uTexel * mix(2.0, 4.0, 1.0 - uQuality)) * weight;
      total += weight;
    }
  }
  vec3 color = mean / total;
  color = mix(vec3(luminance(color)), color, 1.35);
  float canvas = (hash21(uv * uResolution) - 0.5) * 0.035;
  return floor((color + canvas) * 12.0) / 12.0;
}
