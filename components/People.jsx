'use client'

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GROUND_Y, getTerrainHeight } from './SnowGround'

const mat = (color, roughness = 0.85, metalness = 0.02) => (
  <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
)

/* ---------------- Процедурные текстуры меха для медведя и тигра ---------------- */

function createPolarBearTexture() {
  if (typeof document === 'undefined') return null
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Кремово-белая основа
  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0, '#f8fbff')
  grad.addColorStop(0.5, '#eef4fb')
  grad.addColorStop(1, '#dfe9f5')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Тонкие волоски меха и мягкие тени
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const len = 8 + Math.random() * 18
    const angle = Math.PI / 2 + (Math.random() - 0.5) * 0.25
    ctx.strokeStyle =
      Math.random() > 0.4
        ? `rgba(255,255,255,${0.25 + Math.random() * 0.35})`
        : `rgba(165,188,214,${0.12 + Math.random() * 0.18})`
    ctx.lineWidth = 1 + Math.random() * 1.4
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createWhiteTigerTexture() {
  if (typeof document === 'undefined') return null
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Белая шерсть с лёгким кремово-серебристым оттенком
  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.5, '#f3f6fb')
  grad.addColorStop(1, '#e3eaf4')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Полосы (горизонтальные линии на UV обернутся вертикальными кольцами вокруг туловища)
  const stripeRows = 11
  for (let i = 0; i < stripeRows; i++) {
    const baseY = ((i + 0.5) / stripeRows) * size + (Math.random() - 0.5) * 14
    const stripeCount = 3 + (i % 2)
    for (let s = 0; s < stripeCount; s++) {
      const startX = (s / stripeCount) * size + Math.random() * 40
      const width = 55 + Math.random() * 65
      const thickness = 10 + Math.random() * 13

      ctx.save()
      ctx.strokeStyle = `rgba(24, 22, 21, ${0.86 + Math.random() * 0.1})`
      ctx.lineCap = 'round'
      ctx.lineWidth = thickness

      ctx.beginPath()
      for (let x = 0; x <= width; x += 6) {
        const px = startX + x
        const py = baseY + Math.sin((x / width) * Math.PI) * (Math.random() * 5 - 2.5)
        if (x === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()

      // Раздвоение/ответвление полосы
      if (Math.random() > 0.35) {
        ctx.lineWidth = thickness * 0.58
        ctx.beginPath()
        const forkX = startX + width * (0.4 + Math.random() * 0.3)
        ctx.moveTo(forkX, baseY)
        ctx.quadraticCurveTo(
          forkX + 22,
          baseY + (Math.random() > 0.5 ? 20 : -20),
          forkX + 44,
          baseY + (Math.random() > 0.5 ? 34 : -34)
        )
        ctx.stroke()
      }
      ctx.restore()
    }
  }

  // Мягкие шерстинки поверх
  for (let i = 0; i < 2500; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    ctx.strokeStyle = `rgba(255,255,255,${0.1 + Math.random() * 0.16})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y + 8 + Math.random() * 8)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* ---------------- 1. Дедушка в ушанке, колющий дрова ---------------- */

function GrandpaChoppingWood() {
  const x = -5.6
  const z = -1.5
  const baseY = GROUND_Y + getTerrainHeight(x, z) - 0.02
  const axePivotRef = useRef()

  useFrame((state) => {
    if (!axePivotRef.current) return
    const t = state.clock.elapsedTime
    const cycle = (t * 0.85) % 1
    let angle
    if (cycle < 0.65) {
      const p = cycle / 0.65
      angle = -0.85 - Math.sin(p * Math.PI * 0.5) * 0.95
    } else if (cycle < 0.76) {
      const p = (cycle - 0.65) / 0.11
      angle = -1.8 + p * 1.4
    } else {
      angle = -0.35
    }
    axePivotRef.current.rotation.x = angle
  })

  return (
    <group position={[x, baseY, z]} rotation={[0, 0.22, 0]} scale={1.12}>
      {/* Пень */}
      <group position={[0.78, 0.24, 0]}>
        <mesh raycast={() => null}>
          <cylinderGeometry args={[0.32, 0.38, 0.48, 12]} />
          {mat('#5c3b22', 0.92)}
        </mesh>
        <mesh position={[0, -0.16, 0]} scale={[1.25, 0.32, 1.25]} raycast={() => null}>
          <sphereGeometry args={[0.38, 12, 8]} />
          {mat('#b9cce6', 0.92)}
        </mesh>
        <mesh position={[0, 0.32, 0]} rotation={[0, 0.4, Math.PI / 2]} raycast={() => null}>
          <cylinderGeometry args={[0.11, 0.11, 0.58, 8]} />
          {mat('#7c5230', 0.9)}
        </mesh>
      </group>

      {/* Расколотые поленья */}
      <group position={[1.28, 0.08, 0.32]}>
        <mesh rotation={[0.2, 0.5, Math.PI / 2]} raycast={() => null}>
          <cylinderGeometry args={[0.09, 0.09, 0.46, 7]} />
          {mat('#6e4728', 0.92)}
        </mesh>
        <mesh position={[0.12, 0.02, 0.18]} rotation={[1.2, 0.2, 0.4]} raycast={() => null}>
          <cylinderGeometry args={[0.08, 0.08, 0.42, 7]} />
          {mat('#7a5030', 0.92)}
        </mesh>
      </group>

      {/* Валенки */}
      <mesh position={[-0.14, 0.11, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.085, 0.095, 0.22, 8]} />
        {mat('#4f4a48', 0.92)}
      </mesh>
      <mesh position={[0.14, 0.11, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.085, 0.095, 0.22, 8]} />
        {mat('#4f4a48', 0.92)}
      </mesh>

      {/* Полушубок */}
      <mesh position={[0, 0.56, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.25, 0.31, 0.72, 10]} />
        {mat('#4a3b2c', 0.88)}
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <torusGeometry args={[0.2, 0.055, 8, 14]} />
        {mat('#d4d9e2', 0.92)}
      </mesh>
      <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <torusGeometry args={[0.29, 0.045, 8, 14]} />
        {mat('#d4d9e2', 0.92)}
      </mesh>

      {/* Голова, борода, нос */}
      <mesh position={[0, 1.12, 0.02]} raycast={() => null}>
        <sphereGeometry args={[0.18, 14, 12]} />
        {mat('#e8b896', 0.82)}
      </mesh>
      <mesh position={[0, 1.02, 0.13]} scale={[1.05, 1.15, 0.75]} raycast={() => null}>
        <coneGeometry args={[0.14, 0.28, 10]} />
        {mat('#f0f3f8', 0.9)}
      </mesh>
      <mesh position={[0, 1.09, 0.17]} scale={[1.2, 0.45, 0.6]} raycast={() => null}>
        <sphereGeometry args={[0.09, 10, 8]} />
        {mat('#f0f3f8', 0.9)}
      </mesh>
      <mesh position={[0, 1.13, 0.18]} raycast={() => null}>
        <sphereGeometry args={[0.035, 8, 8]} />
        {mat('#d99b78', 0.85)}
      </mesh>
      <mesh position={[-0.065, 1.16, 0.16]} raycast={() => null}>
        <sphereGeometry args={[0.018, 6, 6]} />
        {mat('#1d1a18', 0.5)}
      </mesh>
      <mesh position={[0.065, 1.16, 0.16]} raycast={() => null}>
        <sphereGeometry args={[0.018, 6, 6]} />
        {mat('#1d1a18', 0.5)}
      </mesh>

      {/* Ушанка */}
      <group position={[0, 1.26, 0]}>
        <mesh raycast={() => null}>
          <sphereGeometry args={[0.19, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          {mat('#5c4a3a', 0.9)}
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[0.185, 0.045, 8, 14]} />
          {mat('#d9dfe8', 0.92)}
        </mesh>
        <mesh position={[-0.19, -0.1, -0.02]} rotation={[0, 0, 0.12]} raycast={() => null}>
          <boxGeometry args={[0.055, 0.2, 0.11]} />
          {mat('#d9dfe8', 0.92)}
        </mesh>
        <mesh position={[0.19, -0.1, -0.02]} rotation={[0, 0, -0.12]} raycast={() => null}>
          <boxGeometry args={[0.055, 0.2, 0.11]} />
          {mat('#d9dfe8', 0.92)}
        </mesh>
        <mesh position={[0, -0.09, -0.17]} raycast={() => null}>
          <boxGeometry args={[0.22, 0.16, 0.055]} />
          {mat('#d9dfe8', 0.92)}
        </mesh>
        <mesh position={[0, 0.08, 0.185]} raycast={() => null}>
          <cylinderGeometry args={[0.025, 0.025, 0.015, 8]} />
          {mat('#ffd166', 0.35, 0.6)}
        </mesh>
      </group>

      {/* Левая рука */}
      <group position={[-0.26, 0.78, 0.08]} rotation={[-0.55, 0, -0.15]}>
        <mesh raycast={() => null}>
          <capsuleGeometry args={[0.07, 0.28, 6, 10]} />
          {mat('#4a3b2c', 0.88)}
        </mesh>
      </group>

      {/* Правая рука + топор */}
      <group position={[0.26, 0.82, 0.06]}>
        <group ref={axePivotRef}>
          <mesh position={[0, -0.16, 0.12]} rotation={[-0.6, 0, 0.15]} raycast={() => null}>
            <capsuleGeometry args={[0.07, 0.26, 6, 10]} />
            {mat('#4a3b2c', 0.88)}
          </mesh>
          <mesh position={[0, -0.28, 0.24]} raycast={() => null}>
            <sphereGeometry args={[0.075, 8, 8]} />
            {mat('#7a5c43', 0.9)}
          </mesh>
          <mesh position={[0, -0.32, 0.44]} rotation={[1.15, 0, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.032, 0.038, 0.76, 7]} />
            {mat('#a86c36', 0.82)}
          </mesh>
          <mesh position={[0, -0.54, 0.7]} rotation={[1.15, 0, 0]} raycast={() => null}>
            <boxGeometry args={[0.045, 0.24, 0.2]} />
            {mat('#c3cedb', 0.28, 0.8)}
          </mesh>
        </group>
      </group>
    </group>
  )
}

/* ---------------- 2. Женщина с подарком ---------------- */

function WomanWithGift() {
  const x = -10.0
  const z = -2.0
  const baseY = GROUND_Y + getTerrainHeight(x, z) - 0.02
  const bobRef = useRef()

  useFrame((state) => {
    if (!bobRef.current) return
    const t = state.clock.elapsedTime
    bobRef.current.position.y = Math.abs(Math.sin(t * 2.2)) * 0.025
    bobRef.current.rotation.z = Math.sin(t * 1.1) * 0.015
  })

  return (
    <group position={[x, baseY, z]} rotation={[0, 0.65, 0]} scale={1.12}>
      <group ref={bobRef}>
        <mesh position={[-0.11, 0.12, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.075, 0.08, 0.24, 8]} />
          {mat('#3b2a22', 0.85)}
        </mesh>
        <mesh position={[0.11, 0.12, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.075, 0.08, 0.24, 8]} />
          {mat('#3b2a22', 0.85)}
        </mesh>

        <mesh position={[0, 0.68, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.22, 0.34, 0.92, 12]} />
          {mat('#8f2d3b', 0.85)}
        </mesh>
        <mesh position={[0, 1.06, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[0.18, 0.065, 8, 14]} />
          {mat('#efe3cf', 0.9)}
        </mesh>
        <mesh position={[0.14, 0.88, 0.18]} rotation={[0.15, 0, -0.1]} raycast={() => null}>
          <boxGeometry args={[0.1, 0.36, 0.04]} />
          {mat('#efe3cf', 0.9)}
        </mesh>

        <mesh position={[0, 1.26, 0]} raycast={() => null}>
          <sphereGeometry args={[0.155, 14, 12]} />
          {mat('#eec1a2', 0.82)}
        </mesh>
        <mesh position={[-0.085, 1.22, 0.11]} raycast={() => null}>
          <sphereGeometry args={[0.032, 8, 8]} />
          {mat('#e58f8f', 0.9)}
        </mesh>
        <mesh position={[0.085, 1.22, 0.11]} raycast={() => null}>
          <sphereGeometry args={[0.032, 8, 8]} />
          {mat('#e58f8f', 0.9)}
        </mesh>
        <mesh position={[-0.055, 1.29, 0.135]} raycast={() => null}>
          <sphereGeometry args={[0.016, 6, 6]} />
          {mat('#1d1a18', 0.5)}
        </mesh>
        <mesh position={[0.055, 1.29, 0.135]} raycast={() => null}>
          <sphereGeometry args={[0.016, 6, 6]} />
          {mat('#1d1a18', 0.5)}
        </mesh>
        <mesh position={[0, 1.24, -0.06]} scale={[1.05, 1.0, 0.9]} raycast={() => null}>
          <sphereGeometry args={[0.165, 12, 10]} />
          {mat('#5c3d2e', 0.9)}
        </mesh>
        <mesh position={[0, 1.35, -0.01]} rotation={[0.12, 0, 0]} scale={[1.05, 0.85, 1.05]} raycast={() => null}>
          <sphereGeometry args={[0.175, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.7]} />
          {mat('#c94c5b', 0.88)}
        </mesh>

        {/* Подарок */}
        <group position={[0, 0.74, 0.24]}>
          <mesh raycast={() => null}>
            <boxGeometry args={[0.32, 0.26, 0.26]} />
            {mat('#2a7f62', 0.55)}
          </mesh>
          <mesh raycast={() => null}>
            <boxGeometry args={[0.33, 0.27, 0.06]} />
            {mat('#ffd166', 0.4, 0.4)}
          </mesh>
          <mesh raycast={() => null}>
            <boxGeometry args={[0.06, 0.27, 0.27]} />
            {mat('#ffd166', 0.4, 0.4)}
          </mesh>
          <mesh position={[0, 0.16, 0]} raycast={() => null}>
            <sphereGeometry args={[0.055, 8, 8]} />
            {mat('#ffd166', 0.4, 0.4)}
          </mesh>
          <mesh position={[-0.18, 0, 0]} raycast={() => null}>
            <sphereGeometry args={[0.06, 8, 8]} />
            {mat('#efe3cf', 0.9)}
          </mesh>
          <mesh position={[0.18, 0, 0]} raycast={() => null}>
            <sphereGeometry args={[0.06, 8, 8]} />
            {mat('#efe3cf', 0.9)}
          </mesh>
        </group>
      </group>
    </group>
  )
}

/* ---------------- 3. Девочка у ёлки с бенгальским огоньком ---------------- */

function GirlAtTree() {
  const x = 3.8
  const z = 4.4
  const baseY = GROUND_Y + getTerrainHeight(x, z) - 0.02
  const sparkRef = useRef()
  const wandRef = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (sparkRef.current) {
      sparkRef.current.scale.setScalar(0.085 + Math.sin(t * 14) * 0.025)
      sparkRef.current.material.opacity = 0.75 + Math.sin(t * 19) * 0.25
    }
    if (wandRef.current) {
      wandRef.current.rotation.z = 0.35 + Math.sin(t * 1.8) * 0.12
    }
  })

  return (
    <group position={[x, baseY, z]} rotation={[0, -2.2, 0]} scale={1.1}>
      <mesh position={[-0.09, 0.09, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.065, 0.07, 0.18, 8]} />
        {mat('#3a3f4a', 0.88)}
      </mesh>
      <mesh position={[0.09, 0.09, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.065, 0.07, 0.18, 8]} />
        {mat('#3a3f4a', 0.88)}
      </mesh>

      <mesh position={[0, 0.46, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.19, 0.24, 0.62, 10]} />
        {mat('#1f6b5c', 0.84)}
      </mesh>
      <mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <torusGeometry args={[0.215, 0.02, 6, 14]} />
        {mat('#154a40', 0.85)}
      </mesh>

      <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <torusGeometry args={[0.14, 0.045, 8, 14]} />
        {mat('#f4c95d', 0.88)}
      </mesh>
      <mesh position={[-0.12, 0.62, 0.15]} rotation={[0.1, 0, 0.18]} raycast={() => null}>
        <boxGeometry args={[0.085, 0.26, 0.035]} />
        {mat('#f4c95d', 0.88)}
      </mesh>

      <group position={[0, 0.94, 0.02]} rotation={[-0.22, 0, 0]}>
        <mesh raycast={() => null}>
          <sphereGeometry args={[0.145, 14, 12]} />
          {mat('#f0c4a4', 0.82)}
        </mesh>
        <mesh position={[-0.08, -0.02, 0.1]} raycast={() => null}>
          <sphereGeometry args={[0.028, 8, 8]} />
          {mat('#e88b8b', 0.9)}
        </mesh>
        <mesh position={[0.08, -0.02, 0.1]} raycast={() => null}>
          <sphereGeometry args={[0.028, 8, 8]} />
          {mat('#e88b8b', 0.9)}
        </mesh>
        <mesh position={[-0.05, 0.025, 0.125]} raycast={() => null}>
          <sphereGeometry args={[0.016, 6, 6]} />
          {mat('#1d1a18', 0.5)}
        </mesh>
        <mesh position={[0.05, 0.025, 0.125]} raycast={() => null}>
          <sphereGeometry args={[0.016, 6, 6]} />
          {mat('#1d1a18', 0.5)}
        </mesh>
        <mesh position={[0, 0.06, 0]} raycast={() => null}>
          <sphereGeometry args={[0.155, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          {mat('#f4f6fa', 0.9)}
        </mesh>
        <mesh position={[0, 0.22, 0]} raycast={() => null}>
          <sphereGeometry args={[0.055, 8, 8]} />
          {mat('#c9384a', 0.88)}
        </mesh>
      </group>

      <mesh position={[-0.23, 0.5, 0.02]} rotation={[0, 0, 0.2]} raycast={() => null}>
        <capsuleGeometry args={[0.055, 0.24, 6, 8]} />
        {mat('#1f6b5c', 0.84)}
      </mesh>

      <group position={[0.23, 0.62, 0.12]} ref={wandRef}>
        <mesh rotation={[0.2, 0, -0.35]} raycast={() => null}>
          <capsuleGeometry args={[0.055, 0.22, 6, 8]} />
          {mat('#1f6b5c', 0.84)}
        </mesh>
        <mesh position={[0.09, 0.15, 0.06]} rotation={[0, 0, -0.5]} raycast={() => null}>
          <cylinderGeometry args={[0.012, 0.014, 0.3, 5]} />
          {mat('#a39280', 0.8)}
        </mesh>
        <mesh ref={sparkRef} position={[0.18, 0.3, 0.07]} raycast={() => null}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial
            color="#fff3b0"
            transparent
            opacity={0.95}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <pointLight
          position={[0.18, 0.3, 0.07]}
          color="#ffcf66"
          intensity={1.4}
          distance={5}
        />
      </group>
    </group>
  )
}

/* ---------------- 4. Мальчик с санками ---------------- */

function BoyWithSled() {
  const x = -0.8
  const z = 7.4
  const baseY = GROUND_Y + getTerrainHeight(x, z) - 0.02
  const boyRef = useRef()

  useFrame((state) => {
    if (!boyRef.current) return
    const t = state.clock.elapsedTime
    boyRef.current.position.y = Math.abs(Math.sin(t * 2.6)) * 0.02
  })

  return (
    <group position={[x, baseY, z]} rotation={[0, Math.PI - 0.2, 0]} scale={1.12}>
      <group ref={boyRef} position={[-0.24, 0, 0]}>
        <mesh position={[-0.08, 0.09, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.06, 0.065, 0.18, 8]} />
          {mat('#4a3f38', 0.9)}
        </mesh>
        <mesh position={[0.08, 0.09, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.06, 0.065, 0.18, 8]} />
          {mat('#4a3f38', 0.9)}
        </mesh>

        <mesh position={[0, 0.42, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.17, 0.21, 0.52, 10]} />
          {mat('#2b5b84', 0.84)}
        </mesh>

        <mesh position={[0, 0.69, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[0.13, 0.04, 8, 14]} />
          {mat('#c9384a', 0.88)}
        </mesh>
        <mesh position={[0.12, 0.55, 0.12]} rotation={[0.1, 0, -0.15]} raycast={() => null}>
          <boxGeometry args={[0.075, 0.24, 0.03]} />
          {mat('#c9384a', 0.88)}
        </mesh>

        <mesh position={[0, 0.84, 0]} raycast={() => null}>
          <sphereGeometry args={[0.135, 14, 12]} />
          {mat('#eec0a0', 0.82)}
        </mesh>
        <mesh position={[-0.05, 0.86, 0.115]} raycast={() => null}>
          <sphereGeometry args={[0.015, 6, 6]} />
          {mat('#1d1a18', 0.5)}
        </mesh>
        <mesh position={[0.05, 0.86, 0.115]} raycast={() => null}>
          <sphereGeometry args={[0.015, 6, 6]} />
          {mat('#1d1a18', 0.5)}
        </mesh>

        <mesh position={[0, 0.9, 0]} raycast={() => null}>
          <sphereGeometry args={[0.145, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          {mat('#c9384a', 0.88)}
        </mesh>
        <mesh position={[0, 1.05, 0]} raycast={() => null}>
          <sphereGeometry args={[0.05, 8, 8]} />
          {mat('#f4f6fa', 0.9)}
        </mesh>

        <mesh position={[-0.2, 0.45, 0]} rotation={[0, 0, 0.22]} raycast={() => null}>
          <capsuleGeometry args={[0.05, 0.22, 6, 8]} />
          {mat('#2b5b84', 0.84)}
        </mesh>
        <mesh position={[0.2, 0.44, 0.05]} rotation={[0.3, 0, -0.25]} raycast={() => null}>
          <capsuleGeometry args={[0.05, 0.22, 6, 8]} />
          {mat('#2b5b84', 0.84)}
        </mesh>
      </group>

      {/* Санки */}
      <group position={[0.48, 0.08, 0]} rotation={[0, 0.12, 0]}>
        <mesh position={[-0.14, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.022, 0.022, 0.72, 6]} />
          {mat('#6b4423', 0.85)}
        </mesh>
        <mesh position={[0.14, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.022, 0.022, 0.72, 6]} />
          {mat('#6b4423', 0.85)}
        </mesh>
        {[-0.22, 0, 0.22].map((pz, i) => (
          <group key={i}>
            <mesh position={[-0.14, 0.1, pz]} raycast={() => null}>
              <boxGeometry args={[0.03, 0.14, 0.03]} />
              {mat('#5c3a1e', 0.85)}
            </mesh>
            <mesh position={[0.14, 0.1, pz]} raycast={() => null}>
              <boxGeometry args={[0.03, 0.14, 0.03]} />
              {mat('#5c3a1e', 0.85)}
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.17, 0]} raycast={() => null}>
          <boxGeometry args={[0.32, 0.035, 0.62]} />
          {mat('#7c4f2a', 0.85)}
        </mesh>
        <mesh position={[-0.16, 0.28, -0.35]} rotation={[0.5, 0, -0.3]} raycast={() => null}>
          <cylinderGeometry args={[0.008, 0.008, 0.62, 4]} />
          {mat('#c8b08a', 0.9)}
        </mesh>
        <mesh position={[0, 0.3, 0.06]} raycast={() => null}>
          <boxGeometry args={[0.22, 0.18, 0.22]} />
          {mat('#7a4cc2', 0.55)}
        </mesh>
        <mesh position={[0, 0.3, 0.06]} raycast={() => null}>
          <boxGeometry args={[0.23, 0.185, 0.05]} />
          {mat('#ffd166', 0.4, 0.4)}
        </mesh>
      </group>
    </group>
  )
}

/* ---------------- 5. Девушка с фонариком ---------------- */

function WomanWithLantern() {
  const x = 7.2
  const z = -4.2
  const baseY = GROUND_Y + getTerrainHeight(x, z) - 0.02
  const lanternRef = useRef()
  const lightRef = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (lanternRef.current) {
      lanternRef.current.rotation.z = Math.sin(t * 1.6) * 0.08
    }
    if (lightRef.current) {
      lightRef.current.intensity = 1.6 + Math.sin(t * 3.4) * 0.16
    }
  })

  return (
    <group position={[x, baseY, z]} rotation={[0, -0.95, 0]} scale={1.12}>
      <mesh position={[-0.1, 0.11, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.07, 0.075, 0.22, 8]} />
        {mat('#3b2a22', 0.86)}
      </mesh>
      <mesh position={[0.1, 0.11, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.07, 0.075, 0.22, 8]} />
        {mat('#3b2a22', 0.86)}
      </mesh>

      <mesh position={[0, 0.62, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.2, 0.3, 0.82, 12]} />
        {mat('#5c3b78', 0.85)}
      </mesh>
      <mesh position={[0, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <torusGeometry args={[0.16, 0.05, 8, 14]} />
        {mat('#d8dee8', 0.92)}
      </mesh>
      <mesh position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <torusGeometry args={[0.28, 0.04, 8, 14]} />
        {mat('#d8dee8', 0.92)}
      </mesh>

      <mesh position={[0, 1.16, 0]} raycast={() => null}>
        <sphereGeometry args={[0.15, 14, 12]} />
        {mat('#eec1a2', 0.82)}
      </mesh>
      <mesh position={[-0.055, 1.19, 0.13]} raycast={() => null}>
        <sphereGeometry args={[0.016, 6, 6]} />
        {mat('#1d1a18', 0.5)}
      </mesh>
      <mesh position={[0.055, 1.19, 0.13]} raycast={() => null}>
        <sphereGeometry args={[0.016, 6, 6]} />
        {mat('#1d1a18', 0.5)}
      </mesh>
      <mesh position={[-0.08, 1.13, 0.105]} raycast={() => null}>
        <sphereGeometry args={[0.028, 8, 8]} />
        {mat('#e58f8f', 0.9)}
      </mesh>
      <mesh position={[0.08, 1.13, 0.105]} raycast={() => null}>
        <sphereGeometry args={[0.028, 8, 8]} />
        {mat('#e58f8f', 0.9)}
      </mesh>
      <mesh position={[0, 1.08, -0.06]} scale={[1.05, 1.45, 0.85]} raycast={() => null}>
        <sphereGeometry args={[0.155, 12, 10]} />
        {mat('#4a2f20', 0.9)}
      </mesh>
      <mesh position={[0, 1.25, 0]} raycast={() => null}>
        <sphereGeometry args={[0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        {mat('#d8dee8', 0.9)}
      </mesh>
      <mesh position={[0, 1.41, 0]} raycast={() => null}>
        <sphereGeometry args={[0.05, 8, 8]} />
        {mat('#5c3b78', 0.88)}
      </mesh>

      <mesh position={[-0.22, 0.62, 0.02]} rotation={[0, 0, 0.18]} raycast={() => null}>
        <capsuleGeometry args={[0.055, 0.26, 6, 8]} />
        {mat('#5c3b78', 0.85)}
      </mesh>

      <group position={[0.24, 0.78, 0.1]}>
        <mesh position={[0, -0.18, 0.06]} rotation={[-0.4, 0, -0.2]} raycast={() => null}>
          <capsuleGeometry args={[0.055, 0.24, 6, 8]} />
          {mat('#5c3b78', 0.85)}
        </mesh>
        <group ref={lanternRef} position={[0.05, -0.34, 0.22]}>
          <mesh position={[0, 0.1, 0]} raycast={() => null}>
            <torusGeometry args={[0.055, 0.01, 6, 12]} />
            {mat('#3a3532', 0.5, 0.6)}
          </mesh>
          <mesh raycast={() => null}>
            <cylinderGeometry args={[0.06, 0.07, 0.14, 8]} />
            {mat('#3a3532', 0.5, 0.6)}
          </mesh>
          <mesh raycast={() => null}>
            <cylinderGeometry args={[0.05, 0.05, 0.09, 8]} />
            <meshStandardMaterial
              color="#ffe8a3"
              emissive="#ffb84d"
              emissiveIntensity={2.4}
            />
          </mesh>
          <pointLight
            ref={lightRef}
            color="#ffc66b"
            intensity={1.6}
            distance={7}
          />
        </group>
      </group>
    </group>
  )
}

/* ---------------- 6. Реалистичный белый медведь в шарфике ---------------- */

function PolarBear() {
  const x = 9.6
  const z = 2.6
  const baseY = GROUND_Y + getTerrainHeight(x, z) - 0.02
  const rotY = Math.atan2(-x, -z)
  const bodyRef = useRef()
  const headRef = useRef()
  const furTex = useMemo(() => createPolarBearTexture(), [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (bodyRef.current) {
      bodyRef.current.scale.y = 1 + Math.sin(t * 1.3) * 0.012
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.7) * 0.06
      headRef.current.rotation.x = Math.sin(t * 1.1) * 0.025
    }
  })

  const fur = (rough = 0.92) => (
    <meshStandardMaterial map={furTex} color="#ffffff" roughness={rough} metalness={0.01} />
  )

  return (
    <group position={[x, baseY, z]} rotation={[0, rotY, 0]} scale={1.15}>
      <group ref={bodyRef}>
        {/* Мощное туловище (бочка) */}
        <mesh position={[0, 0.86, -0.08]} scale={[0.78, 0.84, 1.38]} raycast={() => null}>
          <sphereGeometry args={[0.66, 32, 24]} />
          {fur()}
        </mesh>

        {/* Горб плеч / глубокая грудь */}
        <mesh position={[0, 0.94, 0.34]} scale={[0.74, 0.8, 0.88]} raycast={() => null}>
          <sphereGeometry args={[0.62, 28, 20]} />
          {fur()}
        </mesh>

        {/* Зад / таз */}
        <mesh position={[0, 0.78, -0.58]} scale={[0.72, 0.76, 0.82]} raycast={() => null}>
          <sphereGeometry args={[0.6, 26, 20]} />
          {fur()}
        </mesh>

        {/* Провисшее брюхо */}
        <mesh position={[0, 0.64, -0.08]} scale={[0.68, 0.56, 1.15]} raycast={() => null}>
          <sphereGeometry args={[0.58, 24, 18]} />
          {fur(0.95)}
        </mesh>

        {/* Задние лапы: массивные ляжки + голени + ступни */}
        {[-0.34, 0.34].map((lx, i) => (
          <group key={`hl-${i}`} position={[lx, 0, -0.52]}>
            <mesh position={[0, 0.52, 0.04]} scale={[1.0, 1.15, 1.08]} raycast={() => null}>
              <sphereGeometry args={[0.28, 20, 16]} />
              {fur()}
            </mesh>
            <mesh position={[0, 0.28, -0.02]} raycast={() => null}>
              <cylinderGeometry args={[0.18, 0.17, 0.5, 16]} />
              {fur()}
            </mesh>
            {/* Лапа */}
            <mesh position={[0, 0.08, 0.06]} scale={[1.08, 0.55, 1.32]} raycast={() => null}>
              <sphereGeometry args={[0.2, 16, 12]} />
              {fur()}
            </mesh>
            {/* Пальцы и когти */}
            {[-0.11, -0.04, 0.04, 0.11].map((tx, ti) => (
              <group key={ti} position={[tx, 0.05, 0.28]}>
                <mesh scale={[0.9, 0.7, 1.1]} raycast={() => null}>
                  <sphereGeometry args={[0.055, 10, 8]} />
                  {fur()}
                </mesh>
                <mesh position={[0, -0.02, 0.06]} rotation={[0.5, 0, 0]} raycast={() => null}>
                  <coneGeometry args={[0.016, 0.075, 6]} />
                  {mat('#23272e', 0.45, 0.15)}
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Передние лапы */}
        {[-0.36, 0.36].map((lx, i) => (
          <group key={`fl-${i}`} position={[lx, 0, 0.42]}>
            <mesh position={[0, 0.52, 0.02]} scale={[1.02, 1.12, 1.05]} raycast={() => null}>
              <sphereGeometry args={[0.26, 20, 16]} />
              {fur()}
            </mesh>
            <mesh position={[0, 0.28, 0.02]} raycast={() => null}>
              <cylinderGeometry args={[0.165, 0.16, 0.5, 16]} />
              {fur()}
            </mesh>
            <mesh position={[0, 0.08, 0.08]} scale={[1.1, 0.55, 1.32]} raycast={() => null}>
              <sphereGeometry args={[0.2, 16, 12]} />
              {fur()}
            </mesh>
            {[-0.11, -0.04, 0.04, 0.11].map((tx, ti) => (
              <group key={ti} position={[tx, 0.05, 0.3]}>
                <mesh scale={[0.9, 0.7, 1.1]} raycast={() => null}>
                  <sphereGeometry args={[0.055, 10, 8]} />
                  {fur()}
                </mesh>
                <mesh position={[0, -0.02, 0.06]} rotation={[0.5, 0, 0]} raycast={() => null}>
                  <coneGeometry args={[0.016, 0.075, 6]} />
                  {mat('#23272e', 0.45, 0.15)}
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Шея */}
        <mesh position={[0, 1.1, 0.68]} rotation={[0.55, 0, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.26, 0.34, 0.46, 18]} />
          {fur()}
        </mesh>

        {/* Красный шарфик с висящими концами */}
        <mesh position={[0, 1.1, 0.66]} rotation={[Math.PI / 2 - 0.45, 0, 0]} raycast={() => null}>
          <torusGeometry args={[0.34, 0.075, 12, 22]} />
          {mat('#c43242', 0.86)}
        </mesh>
        <mesh position={[0.26, 0.9, 0.72]} rotation={[0.18, 0, -0.2]} raycast={() => null}>
          <boxGeometry args={[0.14, 0.42, 0.055]} />
          {mat('#c43242', 0.86)}
        </mesh>
        <mesh position={[-0.18, 0.94, 0.68]} rotation={[0.12, 0, 0.15]} raycast={() => null}>
          <boxGeometry args={[0.13, 0.3, 0.05]} />
          {mat('#b32a39', 0.86)}
        </mesh>

        {/* Голова */}
        <group ref={headRef} position={[0, 1.26, 0.96]}>
          {/* Череп */}
          <mesh scale={[0.84, 0.78, 1.05]} raycast={() => null}>
            <sphereGeometry args={[0.31, 24, 20]} />
            {fur()}
          </mesh>
          {/* Щёки/скулы */}
          <mesh position={[-0.14, -0.04, 0.14]} scale={[0.85, 0.78, 0.85]} raycast={() => null}>
            <sphereGeometry args={[0.2, 16, 14]} />
            {fur()}
          </mesh>
          <mesh position={[0.14, -0.04, 0.14]} scale={[0.85, 0.78, 0.85]} raycast={() => null}>
            <sphereGeometry args={[0.2, 16, 14]} />
            {fur()}
          </mesh>
          {/* Вытянутая морда */}
          <mesh position={[0, -0.04, 0.28]} scale={[0.78, 0.64, 1.25]} raycast={() => null}>
            <sphereGeometry args={[0.18, 18, 14]} />
            {fur(0.95)}
          </mesh>
          {/* Нижняя челюсть */}
          <mesh position={[0, -0.13, 0.24]} scale={[0.66, 0.45, 1.0]} raycast={() => null}>
            <sphereGeometry args={[0.14, 14, 12]} />
            {fur(0.95)}
          </mesh>
          {/* Чёрный нос */}
          <mesh position={[0, -0.01, 0.49]} scale={[1.22, 0.86, 0.88]} raycast={() => null}>
            <sphereGeometry args={[0.068, 14, 12]} />
            {mat('#16181c', 0.35, 0.1)}
          </mesh>
          {/* Глаза */}
          <mesh position={[-0.14, 0.09, 0.27]} raycast={() => null}>
            <sphereGeometry args={[0.032, 10, 10]} />
            {mat('#14161a', 0.25)}
          </mesh>
          <mesh position={[0.14, 0.09, 0.27]} raycast={() => null}>
            <sphereGeometry args={[0.032, 10, 10]} />
            {mat('#14161a', 0.25)}
          </mesh>
          {/* Уши (небольшие, округлые, с тёмной серединой) */}
          {[-0.23, 0.23].map((ex, i) => (
            <group key={i} position={[ex, 0.22, -0.04]}>
              <mesh scale={[0.85, 1.0, 0.6]} raycast={() => null}>
                <sphereGeometry args={[0.085, 12, 10]} />
                {fur()}
              </mesh>
              <mesh position={[0, 0, 0.04]} scale={[0.6, 0.72, 0.45]} raycast={() => null}>
                <sphereGeometry args={[0.065, 10, 8]} />
                {mat('#c7d5e6', 0.9)}
              </mesh>
            </group>
          ))}
        </group>

        {/* Маленький хвост */}
        <mesh position={[0, 0.88, -0.98]} scale={[1.0, 0.9, 0.85]} raycast={() => null}>
          <sphereGeometry args={[0.13, 12, 10]} />
          {fur()}
        </mesh>
      </group>
    </group>
  )
}

/* ---------------- 7. Реалистичный белый амурский тигр ---------------- */

function AmurTiger() {
  const x = -7.8
  const z = 5.8
  const baseY = GROUND_Y + getTerrainHeight(x, z) - 0.02
  const rotY = Math.atan2(-x, -z)
  const bodyRef = useRef()
  const headRef = useRef()
  const tailRef = useRef()
  const furTex = useMemo(() => createWhiteTigerTexture(), [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (bodyRef.current) {
      bodyRef.current.scale.y = 1 + Math.sin(t * 1.5) * 0.012
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.65) * 0.07
      headRef.current.rotation.z = Math.sin(t * 1.0) * 0.025
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 1.9) * 0.22
      tailRef.current.rotation.x = -0.45 + Math.sin(t * 1.3) * 0.1
    }
  })

  // Материал белой шкуры с полосами (UV-обёртка)
  const striped = (repeatX = 1, repeatY = 1, rough = 0.88) => (
    <meshStandardMaterial
      map={furTex}
      color="#ffffff"
      roughness={rough}
      metalness={0.01}
    />
  )

  const whiteMat = mat('#f4f7fc', 0.9)
  const darkMat = mat('#1b1918', 0.75)
  const noseMat = mat('#2b2024', 0.4, 0.1)
  const eyeMat = mat('#b8d8e8', 0.2, 0.1)
  const pupilMat = mat('#0d0d0f', 0.15)

  return (
    <group position={[x, baseY, z]} rotation={[0, rotY, 0]} scale={1.04}>
      <group ref={bodyRef}>
        {/* Глубокая грудная клетка */}
        <mesh position={[0, 0.82, 0.16]} scale={[0.56, 0.68, 1.02]} raycast={() => null}>
          <sphereGeometry args={[0.56, 32, 24]} />
          {striped()}
        </mesh>

        {/* Подтянутая талия */}
        <mesh position={[0, 0.78, -0.26]} scale={[0.46, 0.5, 0.78]} raycast={() => null}>
          <sphereGeometry args={[0.52, 28, 20]} />
          {striped()}
        </mesh>

        {/* Мощные бёдра / круп */}
        <mesh position={[0, 0.78, -0.62]} scale={[0.54, 0.62, 0.82]} raycast={() => null}>
          <sphereGeometry args={[0.52, 28, 22]} />
          {striped()}
        </mesh>

        {/* Белое брюхо */}
        <mesh position={[0, 0.6, -0.1]} scale={[0.42, 0.34, 0.95]} raycast={() => null}>
          <sphereGeometry args={[0.48, 22, 16]} />
          {whiteMat}
        </mesh>

        {/* Задние лапы (с кошачьим изгибом) */}
        {[-0.27, 0.27].map((lx, i) => (
          <group key={`hl-${i}`} position={[lx, 0, -0.56]}>
            {/* Бедро */}
            <mesh position={[0, 0.52, 0.04]} scale={[0.85, 1.1, 1.05]} raycast={() => null}>
              <sphereGeometry args={[0.24, 18, 14]} />
              {striped()}
            </mesh>
            {/* Голень с наклоном назад */}
            <mesh position={[0, 0.28, -0.06]} rotation={[-0.25, 0, 0]} raycast={() => null}>
              <cylinderGeometry args={[0.125, 0.1, 0.44, 14]} />
              {striped()}
            </mesh>
            {/* Плюсна / лапа */}
            <mesh position={[0, 0.07, 0.04]} scale={[1.0, 0.52, 1.25]} raycast={() => null}>
              <sphereGeometry args={[0.135, 14, 12]} />
              {whiteMat}
            </mesh>
            {/* Пальцы */}
            {[-0.075, -0.025, 0.025, 0.075].map((tx, ti) => (
              <group key={ti} position={[tx, 0.045, 0.2]}>
                <mesh scale={[0.85, 0.68, 1.1]} raycast={() => null}>
                  <sphereGeometry args={[0.045, 8, 8]} />
                  {whiteMat}
                </mesh>
                <mesh position={[0, -0.015, 0.04]} rotation={[0.6, 0, 0]} raycast={() => null}>
                  <coneGeometry args={[0.012, 0.055, 5]} />
                  {noseMat}
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Передние лапы */}
        {[-0.27, 0.27].map((lx, i) => (
          <group key={`fl-${i}`} position={[lx, 0, 0.38]}>
            {/* Плечо */}
            <mesh position={[0, 0.56, 0.02]} scale={[0.88, 1.08, 1.02]} raycast={() => null}>
              <sphereGeometry args={[0.23, 18, 14]} />
              {striped()}
            </mesh>
            {/* Предплечье */}
            <mesh position={[0, 0.27, 0.03]} raycast={() => null}>
              <cylinderGeometry args={[0.12, 0.105, 0.46, 14]} />
              {striped()}
            </mesh>
            {/* Лапа */}
            <mesh position={[0, 0.065, 0.07]} scale={[1.02, 0.52, 1.25]} raycast={() => null}>
              <sphereGeometry args={[0.14, 14, 12]} />
              {whiteMat}
            </mesh>
            {/* Пальцы и когти */}
            {[-0.078, -0.026, 0.026, 0.078].map((tx, ti) => (
              <group key={ti} position={[tx, 0.042, 0.22]}>
                <mesh scale={[0.85, 0.68, 1.1]} raycast={() => null}>
                  <sphereGeometry args={[0.046, 8, 8]} />
                  {whiteMat}
                </mesh>
                <mesh position={[0, -0.015, 0.04]} rotation={[0.6, 0, 0]} raycast={() => null}>
                  <coneGeometry args={[0.012, 0.055, 5]} />
                  {noseMat}
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Шея */}
        <mesh position={[0, 1.02, 0.56]} rotation={[0.72, 0, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.22, 0.28, 0.4, 16]} />
          {striped()}
        </mesh>

        {/* Голова белого тигра */}
        <group ref={headRef} position={[0, 1.12, 0.86]}>
          {/* Череп */}
          <mesh scale={[1.12, 0.94, 1.04]} raycast={() => null}>
            <sphereGeometry args={[0.26, 24, 20]} />
            {striped()}
          </mesh>

          {/* Широкие белые «брыли»/щеки */}
          <mesh position={[-0.18, -0.05, 0.06]} scale={[1.05, 0.86, 0.82]} raycast={() => null}>
            <sphereGeometry args={[0.16, 16, 14]} />
            {whiteMat}
          </mesh>
          <mesh position={[0.18, -0.05, 0.06]} scale={[1.05, 0.86, 0.82]} raycast={() => null}>
            <sphereGeometry args={[0.16, 16, 14]} />
            {whiteMat}
          </mesh>

          {/* Переносица */}
          <mesh position={[0, 0.02, 0.2]} scale={[0.55, 0.5, 1.1]} raycast={() => null}>
            <sphereGeometry args={[0.14, 14, 12]} />
            {whiteMat}
          </mesh>

          {/* Подушечки усов / морда */}
          <mesh position={[-0.065, -0.075, 0.27]} scale={[0.95, 0.72, 0.85]} raycast={() => null}>
            <sphereGeometry args={[0.095, 14, 12]} />
            {whiteMat}
          </mesh>
          <mesh position={[0.065, -0.075, 0.27]} scale={[0.95, 0.72, 0.85]} raycast={() => null}>
            <sphereGeometry args={[0.095, 14, 12]} />
            {whiteMat}
          </mesh>
          {/* Подбородок */}
          <mesh position={[0, -0.15, 0.21]} scale={[0.9, 0.65, 0.85]} raycast={() => null}>
            <sphereGeometry args={[0.1, 12, 10]} />
            {whiteMat}
          </mesh>

          {/* Нос (розовато-тёмный) */}
          <mesh position={[0, -0.035, 0.36]} scale={[1.25, 0.82, 0.8]} raycast={() => null}>
            <sphereGeometry args={[0.048, 12, 10]} />
            {mat('#3a252b', 0.35, 0.1)}
          </mesh>

          {/* Глаза миндалевидные (светло-голубые у белого тигра) */}
          {[-0.115, 0.115].map((ex, i) => (
            <group key={i} position={[ex, 0.06, 0.225]}>
              <mesh scale={[1.15, 0.75, 0.7]} raycast={() => null}>
                <sphereGeometry args={[0.032, 10, 8]} />
                {eyeMat}
              </mesh>
              <mesh position={[0, 0, 0.015]} scale={[0.55, 0.85, 0.6]} raycast={() => null}>
                <sphereGeometry args={[0.022, 8, 8]} />
                {pupilMat}
              </mesh>
              {/* Тёмная обводка глаза */}
              <mesh position={[0, 0.018, 0.01]} rotation={[0, 0, ex > 0 ? -0.25 : 0.25]} raycast={() => null}>
                <boxGeometry args={[0.085, 0.012, 0.015]} />
                {darkMat}
              </mesh>
            </group>
          ))}

          {/* Уши с чёрной окантовкой и белым пятном сзади */}
          {[-0.19, 0.19].map((ex, i) => (
            <group key={i} position={[ex, 0.2, -0.02]} rotation={[0, 0, ex > 0 ? -0.25 : 0.25]}>
              <mesh scale={[0.9, 1.05, 0.55]} raycast={() => null}>
                <sphereGeometry args={[0.08, 12, 10]} />
                {darkMat}
              </mesh>
              <mesh position={[0, -0.015, 0.035]} scale={[0.65, 0.72, 0.42]} raycast={() => null}>
                <sphereGeometry args={[0.065, 10, 8]} />
                {whiteMat}
              </mesh>
            </group>
          ))}

          {/* Тёмные полоски-отметины на лбу и щеках */}
          <mesh position={[0, 0.2, 0.14]} rotation={[0.5, 0, 0]} raycast={() => null}>
            <boxGeometry args={[0.14, 0.018, 0.06]} />
            {darkMat}
          </mesh>
          <mesh position={[0, 0.16, 0.21]} rotation={[0.7, 0, 0]} raycast={() => null}>
            <boxGeometry args={[0.02, 0.09, 0.03]} />
            {darkMat}
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * 0.23, 0.01, 0.06]} rotation={[0, 0, side * 0.35]} raycast={() => null}>
                <boxGeometry args={[0.085, 0.018, 0.05]} />
                {darkMat}
              </mesh>
              <mesh position={[side * 0.24, -0.06, 0.05]} rotation={[0, 0, -side * 0.25]} raycast={() => null}>
                <boxGeometry args={[0.075, 0.016, 0.045]} />
                {darkMat}
              </mesh>
            </group>
          ))}
        </group>

        {/* Длинный изогнутый полосатый хвост */}
        <group ref={tailRef} position={[0, 0.76, -0.88]} rotation={[-0.45, 0, 0]}>
          {Array.from({ length: 14 }).map((_, i) => {
            const p = i / 13
            const y = -p * 0.36 + Math.sin(p * Math.PI) * 0.16
            const z = -p * 1.08
            const radius = 0.095 * (1 - p * 0.35)
            const isRing = i >= 10
            return (
              <mesh
                key={i}
                position={[0, y, z]}
                raycast={() => null}
              >
                <sphereGeometry args={[radius, 12, 10]} />
                {isRing ? darkMat : striped()}
              </mesh>
            )
          })}
        </group>
      </group>
    </group>
  )
}

/* ---------------- Сборка всех персонажей ---------------- */

export default function People() {
  return (
    <group>
      <GrandpaChoppingWood />
      <WomanWithGift />
      <GirlAtTree />
      <BoyWithSled />
      <WomanWithLantern />
      <PolarBear />
      <AmurTiger />
    </group>
  )
}