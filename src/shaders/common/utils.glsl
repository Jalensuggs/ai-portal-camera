float luminance(vec3 color) { return dot(color, vec3(0.2126, 0.7152, 0.0722)); }
float hash21(vec2 point) { return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453); }
vec2 rawCameraUv(vec2 displayUv) { return vec2(1.0 - displayUv.x, 1.0 - displayUv.y); }
