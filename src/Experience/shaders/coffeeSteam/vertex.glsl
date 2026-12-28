uniform float uTime;
uniform sampler2D uPerlinTexture;
uniform float uBurst;

varying vec2 vUv;

vec2 rotate2D(vec2 value, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    mat2 m = mat2(c, s, -s, c);
    return m * value;
}

void main() {
    vec3 newPosition = position;

    // Gentle upward curl twist inspired by brunosimon/my-room-in-3d coffeeSteam
    float twistPerlin = texture2D(
        uPerlinTexture,
        vec2(0.5, uv.y * 0.25 - uTime * 0.015)
    ).r;
    float angle = (twistPerlin - 0.5) * 6.5;
    newPosition.xz = rotate2D(newPosition.xz, angle);

    // Subtle rising draft sway
    vec2 windOffset = vec2(
        texture2D(uPerlinTexture, vec2(0.25, uTime * 0.025)).r - 0.5,
        texture2D(uPerlinTexture, vec2(0.75, uTime * 0.025)).r - 0.5
    );
    windOffset *= pow(uv.y, 1.8) * (0.28 + uBurst * 0.22);
    newPosition.xz += windOffset;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
    vUv = uv;
}
