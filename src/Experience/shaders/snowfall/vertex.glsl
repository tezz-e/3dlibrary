uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform float uWind;
uniform vec3 uBounds;

attribute float aScale;
attribute float aPhase;
attribute float aSpeed;

varying float vAlpha;

void main() {
    vec3 pos = position;

    // Continuous vertical wrap inspired by brunosimon/folio-2025 Snow layer
    float fall = uTime * aSpeed;
    pos.y = mod(pos.y - fall + uBounds.y * 0.5, uBounds.y) - uBounds.y * 0.5;

    // Gentle horizontal wind drift with sinusoidal flutter
    pos.x = mod(pos.x + uTime * uWind * 0.55 + sin(uTime * 0.7 + aPhase) * 0.32 + uBounds.x * 0.5, uBounds.x) - uBounds.x * 0.5;
    pos.z += cos(uTime * 0.55 + aPhase * 1.3) * 0.18;

    vec4 modelPosition = modelMatrix * vec4(pos, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    gl_Position = projectionMatrix * viewPosition;

    float size = uSize * aScale * uPixelRatio;
    gl_PointSize = clamp(size * (1.0 / max(-viewPosition.z, 1.0)), 1.5, 22.0);

    // Subtle twinkle and top/bottom soft fade
    float yNorm = (pos.y + uBounds.y * 0.5) / uBounds.y;
    float edgeFade = smoothstep(0.0, 0.14, yNorm) * smoothstep(1.0, 0.85, yNorm);
    float twinkle = 0.72 + 0.28 * sin(uTime * 1.8 + aPhase * 5.0);
    vAlpha = edgeFade * twinkle;
}
