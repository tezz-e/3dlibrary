uniform float uTime;
uniform sampler2D uPerlinTexture;
uniform vec3 uColor;
uniform float uBurst;

varying vec2 vUv;

void main() {
    vec2 smokeUv = vUv;
    smokeUv.x *= 0.55;
    smokeUv.y *= 0.35;
    smokeUv.y -= uTime * (0.065 + uBurst * 0.05);

    float smoke = texture2D(uPerlinTexture, smokeUv).r;
    smoke = smoothstep(0.32, 0.92, smoke);

    // Softly fade all edges so the ribbon never shows hard bounds
    smoke *= smoothstep(0.0, 0.22, vUv.x);
    smoke *= smoothstep(1.0, 0.78, vUv.x);
    smoke *= smoothstep(0.0, 0.16, vUv.y);
    smoke *= smoothstep(1.0, 0.42, vUv.y);

    float alpha = smoke * (0.58 + uBurst * 0.28);
    gl_FragColor = vec4(uColor, alpha);
}
