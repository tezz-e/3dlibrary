uniform vec3 uColor;
varying float vAlpha;

void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    float strength = 1.0 - smoothstep(0.08, 0.5, dist);
    strength = pow(strength, 1.6);
    if (strength < 0.02) discard;

    gl_FragColor = vec4(uColor, strength * vAlpha * 0.9);
}
