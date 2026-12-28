uniform vec3 uColorHorizon;
uniform vec3 uColorZenith;
uniform vec3 uColorGlow;
uniform vec3 uSunDirection;
uniform float uGlowStrength;
uniform float uTime;
uniform float uStarOpacity;

varying vec3 vWorldPosition;

float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, -0.15, 1.0);

    // Smooth radial horizon-to-zenith gradient inspired by brunosimon/folio-2025 Fog.js
    float gradientMix = smoothstep(-0.04, 0.72, h);
    vec3 skyColor = mix(uColorHorizon, uColorZenith, pow(gradientMix, 0.85));

    // Soft atmospheric horizon band
    float horizonBand = exp(-abs(dir.y - 0.02) * 7.5);
    skyColor = mix(skyColor, uColorGlow, horizonBand * 0.42);

    // Sun / moon directional scatter disc
    float sunDot = max(dot(dir, normalize(uSunDirection)), 0.0);
    float sunHalo = pow(sunDot, 12.0) * 0.45 * uGlowStrength;
    float sunDisc = smoothstep(0.9965, 0.9988, sunDot);
    skyColor += uColorGlow * sunHalo;
    skyColor = mix(skyColor, vec3(1.0, 0.96, 0.88), sunDisc * 0.95);

    // Subtle crisp twinkling winter stars at dusk/night
    if (uStarOpacity > 0.01 && dir.y > 0.06) {
        vec3 starCell = floor(dir * 180.0);
        float s = hash(starCell);
        if (s > 0.9935) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + s * 90.0);
            float starAlpha = smoothstep(0.06, 0.32, dir.y) * uStarOpacity * twinkle;
            skyColor += vec3(0.92, 0.95, 1.0) * starAlpha;
        }
    }

    gl_FragColor = vec4(skyColor, 1.0);
}
