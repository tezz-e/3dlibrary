uniform sampler2D uNoiseTexture;
uniform float uTime;
uniform vec3 uFrostColor;
uniform vec3 uTintColor;

varying vec2 vUv;

void main() {
    // Edge distance so frost creeps inward from the mullions while center stays clear
    float edgeX = min(vUv.x, 1.0 - vUv.x);
    float edgeY = min(vUv.y, 1.0 - vUv.y);
    float edge = min(edgeX, edgeY);

    float noise = texture2D(uNoiseTexture, vUv * 2.6 + vec2(0.04, -0.02)).r;
    float fineNoise = texture2D(uNoiseTexture, vUv * 6.5).r;

    float frostMask = 1.0 - smoothstep(0.04, 0.34, edge + (noise - 0.45) * 0.28);
    frostMask = clamp(frostMask + smoothstep(0.84, 0.96, fineNoise) * 0.14, 0.0, 1.0);

    // Subtle shimmering moonlit reflection band across the glass
    float sheen = smoothstep(0.42, 0.5, vUv.x + vUv.y * 0.4 - 0.35) *
                  smoothstep(0.62, 0.5, vUv.x + vUv.y * 0.4 - 0.35);

    vec3 color = mix(uTintColor, uFrostColor, frostMask * 0.85 + sheen * 0.22);
    float alpha = 0.14 + frostMask * 0.44 + sheen * 0.08;

    gl_FragColor = vec4(color, alpha);
}
