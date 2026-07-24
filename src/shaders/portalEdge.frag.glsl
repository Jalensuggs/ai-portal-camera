float portalEdge(vec2 uv) {
  float distanceToEdge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  float line = 1.0 - smoothstep(0.005, 0.025, distanceToEdge);
  float pulse = 0.75 + 0.25 * sin(uTime * 4.0 + (uv.x + uv.y) * 18.0);
  return line * pulse;
}
