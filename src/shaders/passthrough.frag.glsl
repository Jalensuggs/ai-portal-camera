#version 300 es
precision highp float;
uniform sampler2D uCamera;
in vec2 vUv;
out vec4 outColor;
void main() { outColor = texture(uCamera, vec2(1.0 - vUv.x, vUv.y)); }
