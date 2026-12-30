'use client'

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const GROUND_Y = -3.4

function useSnowTexture() {
  return useMemo(() => {
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    )
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.28, 'rgba(255,255,255,0.92)')
    grad.addColorStop(0.65, 'rgba(230,242,255,0.35)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
    return new THREE.CanvasTexture(canvas)
  }, [])
}

function SnowLayer({
  count,
  size,
  opacity,
  zMin,
  zMax,
  speedMin,
  speedMax,
  spread,
  texture,
}) {
  const pointsRef = useRef()

  const { positions, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const spd = new Float32Array(count)
    const ph = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread
      pos[i * 3 + 1] = GROUND_Y + Math.random() * (16 + GROUND_Y)
      pos[i * 3 + 2] = zMin + Math.random() * (zMax - zMin)
      spd[i] = speedMin + Math.random() * (speedMax - speedMin)
      ph[i] = Math.random() * Math.PI * 2
    }
    return { positions: pos, speeds: spd, phases: ph }
  }, [count, zMin, zMax, speedMin, speedMax, spread])

  useFrame((state, delta) => {
    if (!pointsRef.current) return
    const pos = pointsRef.current.geometry.attributes.position
    const arr = pos.array
    const t = state.clock.elapsedTime

    for (let i = 0; i < count; i++) {
      const ix = i * 3
      arr[ix + 1] -= speeds[i] * delta
      arr[ix] += Math.sin(t * 0.9 + phases[i]) * delta * 0.35
      arr[ix + 2] += Math.cos(t * 0.6 + phases[i]) * delta * 0.12

      if (arr[ix + 1] < GROUND_Y) {
        arr[ix + 1] = 13.5
        arr[ix] = (Math.random() - 0.5) * spread
        arr[ix + 2] = zMin + Math.random() * (zMax - zMin)
      }
    }
    pos.needsUpdate = true
  })

  return (
    <points ref={pointsRef} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={size}
        sizeAttenuation
        transparent
        opacity={opacity}
        alphaTest={0.01}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export default function Snowfall() {
  const tex = useSnowTexture()

  return (
    <>
      {/* Дальний мелкий снег */}
      <SnowLayer
        count={480}
        size={0.18}
        opacity={0.7}
        zMin={-14}
        zMax={-4}
        speedMin={0.45}
        speedMax={0.85}
        spread={30}
        texture={tex}
      />
      {/* Средний слой */}
      <SnowLayer
        count={320}
        size={0.32}
        opacity={0.88}
        zMin={-4}
        zMax={2.5}
        speedMin={0.75}
        speedMax={1.35}
        spread={26}
        texture={tex}
      />
      {/* Ближний крупный «боке»-снег */}
      <SnowLayer
        count={70}
        size={0.55}
        opacity={0.42}
        zMin={2.5}
        zMax={7}
        speedMin={1.1}
        speedMax={1.8}
        spread={18}
        texture={tex}
      />
    </>
  )
}