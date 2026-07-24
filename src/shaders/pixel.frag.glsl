vec3 effectPixel(vec2 uv) {
  float cells = mix(28.0, 120.0, uQuality);
  vec2 sampleUv = (floor(uv * cells) + 0.5) / cells;
  vec3 color = samplePortal(sampleUv);
  color = floor(color * vec3(6.0, 7.0, 5.0)) / vec3(6.0, 7.0, 5.0);
  return color * (0.94 + 0.06 * step(0.5, fract(uv.y * cells)));
}
