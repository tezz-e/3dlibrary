uniform float uTime;
uniform float uProgress;
uniform float uOpacity;
uniform vec3 uColor;

varying vec2 vUv;

void main() {
    // Flowing tapered dash inspired by brunosimon/folio-2025 WindLines
    float p = mod(uProgress, 1.85) - 0.45;
    float head = smoothstep(p + 0.32, p + 0.04, vUv.x);
    float tail = smoothstep(p - 0.38, p - 0.02, vUv.x);
    float dash = head * tail;

    // Gentle fade near ribbon ends so paths emerge smoothly out of the air
    float ends = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
    float alpha = dash * ends * uOpacity;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(uColor, alpha);
}
