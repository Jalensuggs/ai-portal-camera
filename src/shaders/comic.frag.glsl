vec3 effectComic(vec2 uv) {
  vec3 color = samplePortal(uv);
  float left = luminance(samplePortal(uv - vec2(uTexel.x * 2.0, 0.0)));
  float right = luminance(samplePortal(uv + vec2(uTexel.x * 2.0, 0.0)));
  float up = luminance(samplePortal(uv - vec2(0.0, uTexel.y * 2.0)));
  float down = luminance(samplePortal(uv + vec2(0.0, uTexel.y * 2.0)));
  float edge = smoothstep(0.08, 0.22, length(vec2(right - left, down - up)));
  vec3 quantized = floor(pow(color, vec3(0.82)) * 5.0) / 5.0;
  return mix(quantized * vec3(1.08, 1.02, 0.96), vec3(0.02), edge);
}
