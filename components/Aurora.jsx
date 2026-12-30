'use client'

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSeed;
  uniform float uIntensity;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = m * p * 2.04 + vec2(11.3, 7.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.1 + uSeed;

    float center = 0.52
      + 0.13 * sin(uv.x * 2.8 + t * 1.4)
      + 0.06 * sin(uv.x * 5.2 - t * 0.9 + uSeed * 2.0);
    float halfWidth = 0.2 + 0.035 * sin(uv.x * 3.6 + t * 0.7);

    float d = uv.y - center;
    float bottom = smoothstep(-halfWidth, -halfWidth * 0.4, d);
    float topFade = pow(1.0 - smoothstep(0.0, halfWidth * 1.5, d), 1.5);
    float ribbon = bottom * topFade;

    float cloudBreak = fbm(vec2(uv.x * 2.3 - t * 0.5, uSeed * 1.7));
    ribbon *= smoothstep(0.22, 0.68, cloudBreak);
    ribbon *= smoothstep(0.04, 0.15, uv.x) * (1.0 - smoothstep(0.85, 0.96, uv.x));

    float rayBroad = fbm(vec2(uv.x * 15.0 - t * 0.45, uv.y * 0.45 + uSeed));
    float rayFine  = fbm(vec2(uv.x * 34.0 + t * 0.3, uv.y * 0.85 - uSeed));
    float rays = 0.5 + 0.7 * pow(rayBroad * 0.6 + rayFine * 0.4, 1.3);

    float verticalMod = 0.68 + 0.5 * pow(max(0.0, 1.0 - abs(d) / halfWidth), 1.8);
    float intensity = ribbon * rays * verticalMod;

    float hNorm = clamp((d + halfWidth) / (halfWidth * 2.0), 0.0, 1.0);
    vec3 emerald = vec3(0.10, 1.0, 0.58);
    vec3 cyan    = vec3(0.12, 0.84, 0.98);
    vec3 violet  = vec3(0.52, 0.30, 0.98);
    vec3 pink    = vec3(0.95, 0.36, 0.82);

    vec3 col = mix(emerald, cyan, smoothstep(0.12, 0.6, uv.x + 0.12 * sin(t)));
    col = mix(col, violet, smoothstep(0.5, 0.9, hNorm) * 0.62);
    col = mix(col, pink, smoothstep(0.76, 1.0, hNorm) * 0.3);

    col *= 0.95 + 0.5 * smoothstep(0.85, 0.1, hNorm);

    gl_FragColor = vec4(col, intensity * uIntensity);
  }
`

function AuroraRibbon({
  position,
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  seed = 0,
  intensity = 0.8,
}) {
  const matRef = useRef()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSeed: { value: seed },
      uIntensity: { value: intensity },
    }),
    [seed, intensity]
  )

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    }
  })

  return (
    <mesh position={position} rotation={rotation} scale={scale} raycast={() => null}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  )
}

export default function Aurora() {
  return (
    <group>
      <AuroraRibbon
        position={[-4, 13.5, -58]}
        rotation={[0.1, 0.05, 0.06]}
        scale={[110, 30, 1]}
        seed={0.2}
        intensity={0.58}
      />
      <AuroraRibbon
        position={[10, 14.5, -50]}
        rotation={[0.05, -0.1, -0.08]}
        scale={[82, 26, 1]}
        seed={2.6}
        intensity={0.82}
      />
      <AuroraRibbon
        position={[-20, 13.0, -48]}
        rotation={[0.02, 0.16, 0.12]}
        scale={[64, 22, 1]}
        seed={5.3}
        intensity={0.72}
      />
      <AuroraRibbon
        position={[2, 18.0, -56]}
        rotation={[0.12, 0.02, -0.03]}
        scale={[96, 24, 1]}
        seed={8.1}
        intensity={0.42}
      />
    </group>
  )
}