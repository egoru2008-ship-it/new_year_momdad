'use client'

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export const GROUND_Y = -3.42

/* ---------------- 2D-шум ---------------- */

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function smoothNoise(x, y) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)

  const a = hash2(ix, iy)
  const b = hash2(ix + 1, iy)
  const c = hash2(ix, iy + 1)
  const d = hash2(ix + 1, iy + 1)

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

function fbm2(x, y, oct = 3) {
  let v = 0
  let a = 0.5
  let f = 1
  for (let i = 0; i < oct; i++) {
    v += a * smoothNoise(x * f, y * f)
    f *= 2.04
    a *= 0.5
  }
  return v
}

function ridged2(x, y, oct = 4) {
  let v = 0
  let a = 0.5
  let f = 1
  let weight = 1
  for (let i = 0; i < oct; i++) {
    let n = 1 - Math.abs(smoothNoise(x * f, y * f) * 2 - 1)
    n *= n
    n *= weight
    weight = THREE.MathUtils.clamp(n * 1.6, 0, 1)
    v += n * a
    f *= 2.06
    a *= 0.5
  }
  return v
}

function smoothstepJS(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/* ---------------- Горные массивы ---------------- */

const MASSIFS = [
  { x: -24, z: -44, r: 22, h: 24 },
  { x: -2, z: -48, r: 23, h: 31 },
  { x: 20, z: -46, r: 22, h: 27 },
  { x: 44, z: -40, r: 20, h: 22 },
  { x: -54, z: -76, r: 30, h: 38 },
  { x: -20, z: -82, r: 31, h: 43 },
  { x: 18, z: -84, r: 31, h: 44 },
  { x: 52, z: -74, r: 30, h: 39 },
  { x: 80, z: -36, r: 28, h: 30 },
  { x: -80, z: -36, r: 28, h: 30 },
  { x: 86, z: 4, r: 28, h: 23 },
  { x: -86, z: 4, r: 28, h: 23 },
  { x: 64, z: 48, r: 30, h: 23 },
  { x: -64, z: 48, r: 30, h: 23 },
  { x: 0, z: 82, r: 36, h: 25 },
]

const CABIN_PADS = [
  { x: -7.2, z: -5.2, r: 3.4 },
  { x: -14.2, z: -12.5, r: 3.1 },
  { x: 9.2, z: -7.2, r: 3.2 },
]

const TERRAIN_DRIFTS = [
  { x: -5.5, z: 1.8, rx: 2.6, rz: 1.8, h: 0.55 },
  { x: 5.2, z: 2.2, rx: 2.8, rz: 1.9, h: 0.6 },
  { x: -10.5, z: 1.5, rx: 3.2, rz: 2.2, h: 0.65 },
  { x: 10.8, z: 0.8, rx: 3.4, rz: 2.3, h: 0.68 },
  { x: -3.5, z: 7.2, rx: 3.0, rz: 2.0, h: 0.52 },
  { x: 4.0, z: 7.5, rx: 3.1, rz: 2.1, h: 0.55 },
  { x: 0.0, z: 9.8, rx: 3.6, rz: 2.2, h: 0.48 },
  { x: -15.0, z: -1.5, rx: 3.4, rz: 2.4, h: 0.62 },
  { x: 15.5, z: -3.0, rx: 3.4, rz: 2.4, h: 0.65 },
]

/* ---------------- Рельеф ---------------- */

export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z)

  const wx = x + (fbm2(x * 0.06 + 3.1, z * 0.06 - 1.7, 2) - 0.5) * 3.2
  const wz = z + (fbm2(x * 0.06 - 4.3, z * 0.06 + 2.8, 2) - 0.5) * 3.2

  const along = wx * 0.78 + wz * 0.62
  const across = -wx * 0.62 + wz * 0.78

  const duneWave =
    Math.sin(across * 0.34 + Math.sin(along * 0.16) * 1.4) * 0.25 +
    Math.cos(along * 0.24 - across * 0.14) * 0.16

  const bigDrift = (fbm2(wx * 0.035 + 1.7, wz * 0.035 - 0.9, 3) - 0.5) * 0.6
  const medDrift = (fbm2(wx * 0.09 - 3.2, wz * 0.09 + 2.4, 2) - 0.5) * 0.16

  const centerCalm = 0.14 + 0.86 * smoothstepJS(4.2, 14.0, r)
  let h = (duneWave * 0.62 + bigDrift + medDrift) * centerCalm

  h += 0.1 * Math.exp(-(r * r) / 8.5)

  h += 0.06 * Math.exp(-((x + 3.05) ** 2 + (z - 2.95) ** 2) / 2.2)
  h += 0.055 * Math.exp(-((x - 2.9) ** 2 + (z - 3.05) ** 2) / 2.2)
  h += 0.05 * Math.exp(-((x - 0.2) ** 2 + (z - 3.9) ** 2) / 1.8)

  for (let i = 0; i < TERRAIN_DRIFTS.length; i++) {
    const d = TERRAIN_DRIFTS[i]
    const dx = (x - d.x) / d.rx
    const dz = (z - d.z) / d.rz
    const g = Math.exp(-(dx * dx + dz * dz) * 1.15)
    h += d.h * g
  }

  for (let i = 0; i < CABIN_PADS.length; i++) {
    const pad = CABIN_PADS[i]
    const d = Math.hypot(x - pad.x, z - pad.z)
    const flat = 1 - smoothstepJS(pad.r * 0.52, pad.r * 1.15, d)
    h = h * (1 - flat * 0.88) + 0.06 * flat

    const ang = Math.atan2(z - pad.z, x - pad.x)
    h +=
      0.26 *
      Math.exp(-((d - pad.r * 0.86) ** 2) / 2.4) *
      (0.65 + 0.35 * Math.cos(ang - 0.7))
  }

  const footT = smoothstepJS(19.0, 56.0, r)
  const foothill =
    footT *
    (1.3 +
      2.5 * fbm2(x * 0.032 + 4.1, z * 0.032 - 2.3, 4) +
      2.4 * ridged2(x * 0.05, z * 0.05, 4))
  h += foothill

  const mtnBlend = smoothstepJS(26.0, 54.0, r)
  if (mtnBlend > 0.001) {
    const warpAmt = 6.0
    const mwx = x + (fbm2(x * 0.024 + 3.1, z * 0.024 - 2.4, 3) - 0.5) * warpAmt
    const mwz = z + (fbm2(x * 0.024 - 5.7, z * 0.024 + 7.2, 3) - 0.5) * warpAmt

    let base = 0
    for (let i = 0; i < MASSIFS.length; i++) {
      const m = MASSIFS[i]
      const d = Math.hypot(mwx - m.x, mwz - m.z) / m.r
      if (d < 1) {
        const env = Math.pow(1 - d, 1.7) * m.h
        if (env > base) base = env
      }
    }

    const ridgeVal = ridged2(mwx * 0.055, mwz * 0.055, 5)
    const ridgeDetail = ridged2(mwx * 0.12 + 4.2, mwz * 0.12 - 3.1, 4)
    const gullies = ridged2(mwx * 0.085 + 9.4, mwz * 0.085 + 3.7, 4)

    let mtnH =
      base * (0.62 + 0.48 * ridgeVal) +
      (ridgeVal - 0.35) * 6.4 * (0.18 + 0.82 * THREE.MathUtils.clamp(base / 16, 0, 1)) +
      (ridgeDetail - 0.35) * 2.1 * THREE.MathUtils.clamp(base / 10, 0, 1)

    mtnH -= Math.pow(gullies, 1.6) * (1.6 + base * 0.16)
    h += Math.max(0, mtnH) * mtnBlend
  }

  h += smoothstepJS(88, 138, r) * 12.0
  return h
}

/* ---------------- Шейдеры ---------------- */

const terrainVertexShader = `
  varying vec3 vWorldPos;
  varying float vHeight;
  varying vec3 vNormalWorld;

  void main() {
    vHeight = position.y;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const terrainFragmentShader = `
  varying vec3 vWorldPos;
  varying float vHeight;
  varying vec3 vNormalWorld;

  uniform float uTime;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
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
      p = m * p * 2.03 + vec2(13.7, 7.9);
      a *= 0.5;
    }
    return v;
  }

  float ridged(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      float n = 1.0 - abs(noise(p) * 2.0 - 1.0);
      v += a * n * n;
      p = m * p * 2.05 + vec2(9.2, 4.7);
      a *= 0.5;
    }
    return v;
  }

  float windSnowHeight(vec2 p) {
    vec2 windDir = normalize(vec2(0.78, 0.62));
    float along = dot(p, windDir);
    float across = dot(p, vec2(-windDir.y, windDir.x));

    float meander = fbm(p * 0.16 + vec2(1.4, -2.2)) * 2.4;
    float ripplePhase = across * 1.85 + sin(along * 0.32 + meander) * 1.35;
    float ripples = sin(ripplePhase) * 0.5 + 0.5;

    float dunes = fbm(p * 0.085 + vec2(-3.1, 4.2));
    float swells = fbm(p * 0.26 + vec2(2.5, -1.7));

    return dunes * 0.58 + swells * 0.22 + ripples * 0.2;
  }

  void main() {
    vec2 xz = vWorldPos.xz;
    float rDist = length(xz);
    float distCam = length(cameraPosition - vWorldPos);

    vec3 Ngeo = normalize(vNormalWorld);
    float slope = clamp(Ngeo.y, 0.0, 1.0);
    float altNorm = clamp(vHeight / 32.0, 0.0, 1.0);

    float eps = 0.6;
    float b0 = windSnowHeight(xz);
    float bx = windSnowHeight(xz + vec2(eps, 0.0));
    float bz = windSnowHeight(xz + vec2(0.0, eps));

    float nearDetail = 1.0 - smoothstep(16.0, 56.0, distCam);
    vec3 bumpVec = vec3(-(bx - b0) / eps, 0.0, -(bz - b0) / eps);
    float bumpStrength = (0.4 * nearDetail + 0.08) * smoothstep(0.3, 0.78, slope);

    vec3 Nsnow = normalize(Ngeo + bumpVec * bumpStrength);

    float macroNoise = fbm(xz * 0.042 + vec2(1.3, -2.1));
    float snowPatch = fbm(xz * 0.125 + vec2(-4.7, 3.2) + vHeight * 0.035);
    float rockDetail = ridged(xz * 0.22 + vec2(vHeight * 0.06, 5.1));

    vec2 diagCoord = vec2(xz.x * 0.55 + xz.y * 0.35, -xz.x * 0.25 + xz.y * 0.7);
    float couloir = ridged(diagCoord * 0.16 + vec2(vHeight * 0.09, macroNoise * 2.0));
    float strata = sin(vHeight * 1.65 + macroNoise * 5.2 + xz.x * 0.08) * 0.5 + 0.5;

    float lowSnowLock = 1.0 - smoothstep(1.5, 10.5, vHeight + macroNoise * 2.2);
    float rockScore =
      (1.0 - slope) * 1.48 +
      (rockDetail - 0.52) * 0.5 +
      smoothstep(8.0, 24.0, vHeight) * 0.38 +
      (snowPatch - 0.5) * 0.22 -
      couloir * 0.18;

    float rockMask = smoothstep(0.64, 0.84, rockScore) * (1.0 - lowSnowLock * 0.95);
    float snowMask = 1.0 - rockMask;

    // Приглушённая холодная палитра снега — без клиппинга в белый
    vec3 snowDeepShadow = vec3(0.20, 0.30, 0.52);
    vec3 snowShadow     = vec3(0.34, 0.46, 0.68);
    vec3 snowMid        = vec3(0.49, 0.60, 0.77);
    vec3 snowCrest      = vec3(0.62, 0.71, 0.84);

    vec3 rockDark  = vec3(0.075, 0.10, 0.14);
    vec3 rockMid   = vec3(0.16, 0.21, 0.27);
    vec3 rockGreen = vec3(0.14, 0.20, 0.20);
    vec3 iceVein   = vec3(0.44, 0.56, 0.70);

    vec3 rockCol = mix(rockDark, rockMid, clamp(rockDetail * 0.85 + strata * 0.25, 0.0, 1.0));
    rockCol = mix(rockCol, rockGreen, smoothstep(0.45, 0.85, macroNoise) * 0.35);
    rockCol = mix(rockCol, iceVein, smoothstep(0.62, 0.95, couloir) * 0.45);

    vec3 Lmoon = normalize(vec3(8.0, 13.0, 9.0));
    vec3 Laurora = normalize(vec3(-10.0, 8.0, -12.0));

    float wrapMoon = clamp((dot(Nsnow, Lmoon) + 0.5) / 1.5, 0.0, 1.0);
    float wrapAurora = clamp((dot(Nsnow, Laurora) + 0.4) / 1.4, 0.0, 1.0);
    float hemiSnow = 0.5 + 0.5 * Nsnow.y;

    float reliefT = clamp(
      wrapMoon * 0.46 +
      hemiSnow * 0.34 +
      (b0 - 0.48) * 0.68 +
      0.04,
      0.0,
      1.0
    );

    vec3 snowCol = mix(snowDeepShadow, snowShadow, smoothstep(0.05, 0.38, reliefT));
    snowCol = mix(snowCol, snowMid, smoothstep(0.34, 0.68, reliefT));
    snowCol = mix(snowCol, snowCrest, smoothstep(0.64, 0.96, reliefT));

    float diff1Rock = max(dot(Ngeo, Lmoon), 0.0);
    float diff2Rock = max(dot(Ngeo, Laurora), 0.0);
    float hemiRock = 0.5 + 0.5 * Ngeo.y;

    // Контролируемая яркость: пик снега ~0.76, не попадает в Bloom
    vec3 snowLight =
      vec3(0.84, 0.83, 0.81) * (0.22 + 0.56 * wrapMoon) +
      vec3(0.22, 0.36, 0.56) * (0.26 * wrapAurora) +
      vec3(0.10, 0.14, 0.22) * hemiSnow;

    vec3 rockLightCol =
      vec3(0.84, 0.82, 0.78) * (0.20 + 0.56 * diff1Rock) +
      vec3(0.20, 0.30, 0.46) * (0.26 * diff2Rock) +
      mix(vec3(0.09, 0.12, 0.17), vec3(0.18, 0.23, 0.32), hemiRock);

    vec3 colSnow = snowCol * snowLight;
    vec3 colRock = rockCol * rockLightCol;

    float highMtnLow = (1.0 - smoothstep(2.8, 11.0, vHeight)) * smoothstep(28.0, 52.0, rDist);
    colRock = mix(colRock, vec3(0.045, 0.075, 0.11), highMtnLow * 0.58);
    colSnow = mix(colSnow, vec3(0.34, 0.45, 0.64), highMtnLow * 0.18);

    vec3 col = mix(colRock, colSnow, snowMask);

    // Мягкий блик на гребнях
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(Lmoon + V);
    float sheen = pow(max(dot(Nsnow, H), 0.0), 10.0);
    float crestBoost = smoothstep(0.55, 0.88, reliefT);
    col += vec3(0.68, 0.78, 0.92) * sheen * snowMask * (0.09 + 0.07 * crestBoost) * (0.4 + 0.6 * nearDetail);

    // Умеренный тёплый свет от 3 домиков и ёлки
    float warm = 0.0;
    vec2 d1 = xz - vec2(-7.2, -4.0);
    warm += exp(-dot(d1, d1) / 13.0) * 1.0;
    vec2 d2 = xz - vec2(-14.2, -11.2);
    warm += exp(-dot(d2, d2) / 10.0) * 0.85;
    vec2 d3 = xz - vec2(9.2, -6.0);
    warm += exp(-dot(d3, d3) / 11.0) * 0.9;
    vec2 dt = xz - vec2(0.0, 0.0);
    warm += exp(-dot(dt, dt) / 14.0) * 0.3;

    col += vec3(0.82, 0.50, 0.20) * warm * snowMask * 0.15;

    // Контактные тени (AO)
    float ao = 1.0;
    ao *= 1.0 - 0.55 * exp(-dot(xz, xz) / 6.5);

    vec2 g1 = xz - vec2(-3.05, 2.95);
    vec2 g2 = xz - vec2(2.9, 3.05);
    vec2 g3 = xz - vec2(0.2, 3.9);
    ao *= 1.0 - 0.46 * (
      exp(-dot(g1, g1) / 1.35) +
      exp(-dot(g2, g2) / 1.35) +
      exp(-dot(g3, g3) / 1.15)
    );

    vec2 c1 = vec2((xz.x + 7.2) / 1.95, (xz.y + 5.2) / 1.7);
    vec2 c2 = vec2((xz.x + 14.2) / 1.75, (xz.y + 12.5) / 1.55);
    vec2 c3 = vec2((xz.x - 9.2) / 1.85, (xz.y + 7.2) / 1.6);
    ao *= 1.0 - 0.56 * (
      exp(-dot(c1, c1) / 2.0) +
      exp(-dot(c2, c2) / 1.8) +
      exp(-dot(c3, c3) / 1.9)
    );

    ao = clamp(ao, 0.34, 1.0);
    float aoFade = (1.0 - smoothstep(15.0, 34.0, rDist)) * snowMask;
    col *= mix(1.0, ao, aoFade);

    // Дымка у подножия гор
    float footMist =
      smoothstep(20.0, 38.0, rDist) *
      (1.0 - smoothstep(54.0, 86.0, rDist)) *
      (1.0 - smoothstep(3.0, 11.0, vHeight)) *
      (0.75 + 0.25 * fbm(xz * 0.04 + uTime * 0.02));
    col = mix(col, vec3(0.36, 0.46, 0.64), footMist * 0.2);

    float auroraRim = smoothstep(0.75, 1.0, altNorm) * 0.12;
    col += vec3(0.05, 0.24, 0.22) * auroraRim;

    float fogF = smoothstep(uFogNear, uFogFar, distCam);
    col = mix(col, uFogColor, fogF);

    gl_FragColor = vec4(col, 1.0);
  }
`

/* ---------------- 3D-сугробы ---------------- */

const DRIFTS = [
  { x: -2.6, z: -2.5, sx: 2.3, sy: 0.75, sz: 1.8, rot: 0.4 },
  { x: 2.8, z: -2.2, sx: 2.4, sy: 0.8, sz: 1.9, rot: -0.5 },
  { x: -3.9, z: 2.2, sx: 1.8, sy: 0.52, sz: 1.4, rot: 0.2 },
  { x: 3.7, z: 2.4, sx: 1.9, sy: 0.54, sz: 1.4, rot: -0.3 },
  { x: 0.1, z: 4.7, sx: 2.0, sy: 0.45, sz: 1.3, rot: 0.1 },
  { x: -1.6, z: 4.4, sx: 1.4, sy: 0.4, sz: 1.1, rot: 0.7 },
  { x: 1.9, z: 4.2, sx: 1.4, sy: 0.42, sz: 1.1, rot: -0.6 },
  { x: -5.3, z: -3.6, sx: 2.0, sy: 0.72, sz: 1.6, rot: 0.6 },
  { x: -9.1, z: -6.4, sx: 2.2, sy: 0.8, sz: 1.7, rot: 1.1 },
  { x: -6.4, z: -7.6, sx: 1.9, sy: 0.65, sz: 1.5, rot: -0.2 },
  { x: -12.0, z: -10.8, sx: 2.3, sy: 0.78, sz: 1.8, rot: 0.9 },
  { x: -16.4, z: -13.8, sx: 2.4, sy: 0.82, sz: 1.9, rot: 0.3 },
  { x: 7.2, z: -5.6, sx: 2.2, sy: 0.75, sz: 1.7, rot: -0.4 },
  { x: 11.3, z: -8.6, sx: 2.3, sy: 0.8, sz: 1.8, rot: -1.0 },
  { x: 8.1, z: -9.6, sx: 1.9, sy: 0.65, sz: 1.5, rot: 0.2 },
  { x: -7.2, z: 3.6, sx: 3.0, sy: 0.95, sz: 2.1, rot: 0.3 },
  { x: 7.4, z: 3.9, sx: 3.1, sy: 0.98, sz: 2.2, rot: -0.35 },
  { x: -12.5, z: 1.2, sx: 3.3, sy: 1.0, sz: 2.3, rot: 0.8 },
  { x: 12.8, z: 0.8, sx: 3.3, sy: 1.02, sz: 2.3, rot: -0.7 },
]

function SnowDrift({ x, z, sx, sy, sz, rot }) {
  const geometry = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 22, 14)
    const pos = g.attributes.position
    const colors = new Float32Array(pos.count * 3)

    // Приглушённые цвета под стать шейдеру снега
    const cBottom = new THREE.Color('#23375e')
    const cMid = new THREE.Color('#415a87')
    const cTop = new THREE.Color('#6179a3')

    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i)
      let py = pos.getY(i)
      let pz = pos.getZ(i)

      if (py < 0) {
        py *= 0.18
        const flare = 1 + Math.abs(py) * 0.55
        px *= flare
        pz *= flare
      } else {
        const ang = Math.atan2(pz, px)
        const lump = 0.9 + 0.14 * Math.sin(ang * 3 + py * 2.5) + 0.08 * Math.cos(ang * 5 - py)
        py = Math.pow(py, 0.85) * 0.85 * lump
      }

      pos.setXYZ(i, px, py, pz)

      const t = THREE.MathUtils.clamp((py + 0.1) / 0.95, 0, 1)
      const c = new THREE.Color()
      if (t < 0.5) {
        c.copy(cBottom).lerp(cMid, t * 2)
      } else {
        c.copy(cMid).lerp(cTop, (t - 0.5) * 2)
      }
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }, [])

  const baseY = GROUND_Y + getTerrainHeight(x, z) - 0.08

  return (
    <mesh
      geometry={geometry}
      position={[x, baseY, z]}
      rotation={[0, rot, 0]}
      scale={[sx, sy, sz]}
      raycast={() => null}
    >
      <meshStandardMaterial
        vertexColors
        roughness={0.92}
        metalness={0.02}
      />
    </mesh>
  )
}

export default function SnowGround() {
  const matRef = useRef()

  const geometry = useMemo(() => {
    const SIZE = 270
    const SEG = 190
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG)
    geo.rotateX(-Math.PI / 2)

    const pos = geo.attributes.position
    const half = SIZE / 2
    const warpPower = 1.42

    for (let i = 0; i < pos.count; i++) {
      const x0 = pos.getX(i)
      const z0 = pos.getZ(i)
      const u = x0 / half
      const v = z0 / half

      const wx = Math.sign(u) * Math.pow(Math.abs(u), warpPower) * half
      const wz = Math.sign(v) * Math.pow(Math.abs(v), warpPower) * half
      const wy = getTerrainHeight(wx, wz)
      pos.setXYZ(i, wx, wy, wz)
    }

    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }, [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color('#080c18') },
      uFogNear: { value: 54 },
      uFogFar: { value: 134 },
    }),
    []
  )

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    }
  })

  return (
    <group position={[0, GROUND_Y, 0]}>
      <mesh geometry={geometry} raycast={() => null}>
        <shaderMaterial
          ref={matRef}
          uniforms={uniforms}
          vertexShader={terrainVertexShader}
          fragmentShader={terrainFragmentShader}
        />
      </mesh>

      {DRIFTS.map((d, i) => (
        <SnowDrift key={i} {...d} />
      ))}
    </group>
  )
}