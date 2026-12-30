'use client'

import { useRef, useMemo, useLayoutEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { ORNAMENT_WISHES, MAIN_WISH } from '@/components/wishes'

const Y_BOTTOM = -3.05
const TREE_HEIGHT = 7.2
const BASE_RADIUS = 3.05
const GROUND_Y = -3.42

function radiusAt(y) {
  const t = THREE.MathUtils.clamp((y - Y_BOTTOM) / TREE_HEIGHT, 0, 1)
  // Более естественный силуэт с плавными ярусами
  return BASE_RADIUS * Math.pow(1 - t, 0.88)
}

function createStarGeometry() {
  const shape = new THREE.Shape()
  const spikes = 5
  const outer = 0.68
  const inner = 0.29

  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  })
  geo.center()
  return geo
}

function useGlowTexture() {
  return useMemo(() => {
    const size = 64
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
    grad.addColorStop(0.35, 'rgba(255,255,255,0.88)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
    return new THREE.CanvasTexture(canvas)
  }, [])
}

function GiftBox({ position, rotation = 0, size, color, ribbonColor }) {
  const [w, h, d] = size

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh raycast={() => null}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.52} metalness={0.06} />
      </mesh>
      <mesh raycast={() => null}>
        <boxGeometry args={[w * 0.16, h * 1.02, d * 1.02]} />
        <meshStandardMaterial color={ribbonColor} roughness={0.3} metalness={0.45} />
      </mesh>
      <mesh raycast={() => null}>
        <boxGeometry args={[w * 1.02, h * 1.02, d * 0.16]} />
        <meshStandardMaterial color={ribbonColor} roughness={0.3} metalness={0.45} />
      </mesh>

      {/* Бантик */}
      <mesh
        position={[-0.12, h / 2 + 0.09, 0]}
        rotation={[0, 0, 0.55]}
        scale={[1, 0.5, 0.65]}
        raycast={() => null}
      >
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color={ribbonColor} roughness={0.3} metalness={0.45} />
      </mesh>
      <mesh
        position={[0.12, h / 2 + 0.09, 0]}
        rotation={[0, 0, -0.55]}
        scale={[1, 0.5, 0.65]}
        raycast={() => null}
      >
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color={ribbonColor} roughness={0.3} metalness={0.45} />
      </mesh>

      {/* Аккуратная снежная шапка поверх коробки */}
      <mesh
        position={[0, h / 2 + 0.02, 0]}
        scale={[w * 0.48, 0.09, d * 0.48]}
        raycast={() => null}
      >
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#f3f8ff" roughness={0.92} />
      </mesh>
    </group>
  )
}

function ClickableOrnament({ id, color, position, onSelect, opened }) {
  const meshRef = useRef()
  const [hovered, setHovered] = useState(false)
  const wish = ORNAMENT_WISHES.find((w) => w.id === id)

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.elapsedTime
    meshRef.current.position.y = Math.sin(t * 1.8 + position[0] * 2) * 0.03
    const targetScale = hovered ? 1.16 : opened ? 1.07 : 1
    meshRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      0.12
    )
    meshRef.current.rotation.y = t * 0.45
  })

  const handleClick = (e) => {
    e.stopPropagation()
    onSelect(wish)
  }
  const handleOver = (e) => {
    e.stopPropagation()
    setHovered(true)
    document.body.style.cursor = 'pointer'
  }
  const handleOut = () => {
    setHovered(false)
    document.body.style.cursor = 'auto'
  }

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <sphereGeometry args={[0.35, 24, 24]} />
        <meshStandardMaterial
          color={color}
          roughness={0.12}
          metalness={0.55}
          emissive={color}
          emissiveIntensity={opened ? 0.55 : 0.25}
        />
        <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[0.355, 0.02, 10, 28]} />
          <meshStandardMaterial color="#ffd978" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.37, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.09, 0.11, 0.13, 12]} />
          <meshStandardMaterial color="#ffd166" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.48, 0]} raycast={() => null}>
          <torusGeometry args={[0.055, 0.014, 8, 16]} />
          <meshStandardMaterial color="#ffe6a3" metalness={0.9} roughness={0.2} />
        </mesh>
      </mesh>

      {/* Увеличенная зона нажатия */}
      <mesh
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <sphereGeometry args={[0.68, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

function TopStar({ onSelect }) {
  const meshRef = useRef()
  const haloRef = useRef()
  const [hovered, setHovered] = useState(false)
  const geo = useMemo(() => createStarGeometry(), [])
  const glowTex = useGlowTexture()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (meshRef.current) {
      meshRef.current.rotation.y = t * 0.65
      const pulse = 1 + Math.sin(t * 3) * 0.05 + (hovered ? 0.13 : 0)
      meshRef.current.scale.setScalar(pulse)
    }
    if (haloRef.current) {
      const s = 2.0 + Math.sin(t * 2.2) * 0.14
      haloRef.current.scale.setScalar(s)
    }
  })

  const handleClick = (e) => {
    e.stopPropagation()
    onSelect(MAIN_WISH)
  }
  const handleOver = (e) => {
    e.stopPropagation()
    setHovered(true)
    document.body.style.cursor = 'pointer'
  }
  const handleOut = () => {
    setHovered(false)
    document.body.style.cursor = 'auto'
  }

  return (
    <group position={[0, Y_BOTTOM + TREE_HEIGHT + 0.12, 0]}>
      <mesh
        ref={meshRef}
        geometry={geo}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <meshStandardMaterial
          color="#ffe580"
          emissive="#ffcb3d"
          emissiveIntensity={1.35}
          metalness={0.65}
          roughness={0.16}
        />
      </mesh>

      <sprite ref={haloRef} position={[0, 0, -0.05]} raycast={() => null}>
        <spriteMaterial
          map={glowTex}
          color="#ffd970"
          transparent
          opacity={0.4}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      <mesh
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <sphereGeometry args={[0.8, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <pointLight color="#ffd97d" intensity={4.2} distance={11} />
    </group>
  )
}

function GoldenGarland() {
  const glowTex = useGlowTexture()
  const pointsRef = useRef()

  // Тонкая золотистая нить-спираль (вместо толстой красной трубки)
  const wireGeo = useMemo(() => {
    const pts = []
    const turns = 8.5
    const steps = 260

    for (let i = 0; i <= steps; i++) {
      const p = i / steps
      const y = Y_BOTTOM + 0.35 + p * (TREE_HEIGHT * 0.86)
      // Слегка «провисающая» спираль вокруг кроны
      const R = radiusAt(y) * 1.03 + 0.05 + Math.sin(p * 40) * 0.025
      const angle = p * Math.PI * 2 * turns
      pts.push(new THREE.Vector3(Math.cos(angle) * R, y, Math.sin(angle) * R))
    }

    const curve = new THREE.CatmullRomCurve3(pts)
    return new THREE.TubeGeometry(curve, 280, 0.014, 5, false)
  }, [])

  const { positions, colors } = useMemo(() => {
    const count = 170
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const palette = ['#fff3bf', '#ffd166', '#ffe8a3', '#ffbc6b', '#fff7db']

    for (let i = 0; i < count; i++) {
      const p = i / (count - 1)
      const y = Y_BOTTOM + 0.35 + p * (TREE_HEIGHT * 0.86)
      const R = radiusAt(y) * 1.05 + 0.09
      const angle = p * Math.PI * 2 * 8.5 + 0.12
      pos[i * 3] = Math.cos(angle) * R
      pos[i * 3 + 1] = y + Math.sin(p * 65) * 0.025
      pos[i * 3 + 2] = Math.sin(angle) * R

      const c = new THREE.Color(palette[i % palette.length])
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
    }
    return { positions: pos, colors: col }
  }, [])

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.material.opacity =
        0.85 + Math.sin(state.clock.elapsedTime * 2.8) * 0.15
    }
  })

  return (
    <group>
      <mesh geometry={wireGeo} raycast={() => null}>
        <meshStandardMaterial
          color="#ffd97a"
          emissive="#f5b83d"
          emissiveIntensity={0.85}
          roughness={0.35}
          metalness={0.6}
        />
      </mesh>

      <points ref={pointsRef} raycast={() => null}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          vertexColors
          size={0.25}
          sizeAttenuation
          transparent
          opacity={0.95}
          alphaTest={0.01}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}

const ORNAMENT_SPECS = [
  { id: 'warmth', y: -1.35, angle: 0.55, offset: 0.36 },
  { id: 'care', y: -0.15, angle: -0.62, offset: 0.34 },
  { id: 'support', y: 1.05, angle: 0.45, offset: 0.32 },
  { id: 'smile', y: 2.15, angle: -0.48, offset: 0.29 },
  { id: 'dreams', y: 3.1, angle: 0.2, offset: 0.26 },
]

export default function ChristmasTree({ onSelectWish, openedIds }) {
  const boughsRef = useRef()
  const snowRef = useRef()

  // Мягкая «пушистая» лапа-подушечка (никаких острых шипов)
  const boughGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.52, 1)
    // Вытягиваем вдоль оси Z, сплющиваем сверху-снизу
    g.scale(1.05, 0.42, 1.35)
    return g
  }, [])

  const snowGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.34, 1)
    g.scale(1.15, 0.28, 1.15)
    return g
  }, [])

  const boughMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.86,
        metalness: 0.02,
        flatShading: true,
      }),
    []
  )

  const snowMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f2f8ff',
        roughness: 0.92,
        metalness: 0,
        flatShading: true,
      }),
    []
  )

  const { boughs, snowPiles } = useMemo(() => {
    const bArr = []
    const sArr = []
    const LAYERS = 20

    for (let layer = 0; layer < LAYERS; layer++) {
      const t = layer / (LAYERS - 1)
      const y = Y_BOTTOM + 0.25 + t * (TREE_HEIGHT * 0.92)
      const R = radiusAt(y)
      if (R < 0.16) continue

      const count = Math.max(7, Math.round(16 - 8 * t))
      const angleOffset = layer * 2.39996

      for (let i = 0; i < count; i++) {
        const angle =
          angleOffset +
          (i / count) * Math.PI * 2 +
          (Math.random() - 0.5) * 0.22

        // Наклон лапы: слегка вниз, но не колючкой
        const droop = 0.12 + (1 - t) * 0.2 + Math.random() * 0.06

        const radial = new THREE.Vector3(
          Math.sin(angle),
          0,
          Math.cos(angle)
        ).normalize()
        const tangent = new THREE.Vector3(
          Math.cos(angle),
          0,
          -Math.sin(angle)
        ).normalize()
        const dir = new THREE.Vector3(
          radial.x * Math.cos(droop),
          -Math.sin(droop),
          radial.z * Math.cos(droop)
        ).normalize()

        const yAxis = new THREE.Vector3()
          .crossVectors(dir, tangent)
          .normalize()
        const basis = new THREE.Matrix4().makeBasis(tangent, yAxis, dir)
        const quaternion = new THREE.Quaternion().setFromRotationMatrix(basis)

        // Внутреннее и внешнее кольцо, чтобы крона была плотной
        const startR = R * (0.18 + Math.random() * 0.1)
        const start = radial
          .clone()
          .multiplyScalar(startR)
          .setY(y + (Math.random() - 0.5) * 0.07)

        const L = R * (0.66 + Math.random() * 0.16) + 0.12
        const widthScale = 0.72 + R * 0.14 + Math.random() * 0.12
        const thicknessScale = 0.58 + R * 0.06 + Math.random() * 0.08

        const position = start.clone().addScaledVector(dir, L / 2)

        // Цвет: глубокий хвойный с небольшим разбросом и лёгким холодным оттенком к краям
        const color = new THREE.Color()
        const hue = 0.41 + Math.random() * 0.035
        const sat = 0.48 + Math.random() * 0.16
        const light = 0.14 + t * 0.045 + Math.random() * 0.055
        color.setHSL(hue, sat, light)

        bArr.push({
          position,
          quaternion,
          scale: new THREE.Vector3(widthScale, thicknessScale, L),
          color,
        })

        // Снежные шапки на части лап
        if ((i + layer) % 2 === 0 && t > 0.08) {
          const snowPos = start
            .clone()
            .addScaledVector(dir, L * 0.62)
            .add(new THREE.Vector3(0, thicknessScale * 0.32 + 0.04, 0))

          sArr.push({
            position: snowPos,
            quaternion,
            scale: new THREE.Vector3(
              widthScale * 0.68 + Math.random() * 0.14,
              0.55 + Math.random() * 0.25,
              L * 0.42
            ),
          })
        }
      }
    }
    return { boughs: bArr, snowPiles: sArr }
  }, [])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()

    if (boughsRef.current) {
      const mesh = boughsRef.current
      boughs.forEach((b, i) => {
        dummy.position.copy(b.position)
        dummy.quaternion.copy(b.quaternion)
        dummy.scale.copy(b.scale)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        mesh.setColorAt(i, b.color)
      })
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    if (snowRef.current) {
      const mesh = snowRef.current
      snowPiles.forEach((s, i) => {
        dummy.position.copy(s.position)
        dummy.quaternion.copy(s.quaternion)
        dummy.scale.copy(s.scale)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }, [boughs, snowPiles])

  return (
    <group>
      {/* Ствол */}
      <mesh position={[0, -2.85, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.42, 0.6, 1.6, 14]} />
        <meshStandardMaterial color="#4a2b19" roughness={0.86} />
      </mesh>

      {/* Внутренний плотный тёмно-зелёный объём (закрывает любые щели, цвет в тон хвое) */}
      <mesh position={[0, Y_BOTTOM + (TREE_HEIGHT * 0.9) / 2, 0]} raycast={() => null}>
        <coneGeometry args={[BASE_RADIUS * 0.62, TREE_HEIGHT * 0.9, 28]} />
        <meshStandardMaterial color="#0c3323" roughness={0.95} />
      </mesh>

      {/* Мягкие пушистые ветки */}
      <instancedMesh
        ref={boughsRef}
        args={[boughGeo, boughMat, boughs.length]}
        raycast={() => null}
      />

      {/* Снежные шапки на ветках */}
      <instancedMesh
        ref={snowRef}
        args={[snowGeo, snowMat, snowPiles.length]}
        raycast={() => null}
      />

      {/* Тонкая золотая гирлянда с огоньками */}
      <GoldenGarland />

      {/* Подарки, аккуратно стоящие на снегу (без белых дисков) */}
      <GiftBox
        position={[-3.05, GROUND_Y + 0.46, 2.95]}
        rotation={0.45}
        size={[1.05, 1.0, 1.05]}
        color="#c9384a"
        ribbonColor="#ffd166"
      />
      <GiftBox
        position={[2.9, GROUND_Y + 0.4, 3.05]}
        rotation={-0.5}
        size={[0.95, 0.88, 0.95]}
        color="#2a7f62"
        ribbonColor="#fff2f7"
      />
      <GiftBox
        position={[0.2, GROUND_Y + 0.34, 3.9]}
        rotation={0.12}
        size={[0.82, 0.74, 0.82]}
        color="#7a4cc2"
        ribbonColor="#ffd166"
      />

      {/* Шары с пожеланиями */}
      {ORNAMENT_SPECS.map((spec) => {
        const wish = ORNAMENT_WISHES.find((w) => w.id === spec.id)
        const R = radiusAt(spec.y) + spec.offset
        const pos = [
          Math.sin(spec.angle) * R,
          spec.y,
          Math.cos(spec.angle) * R,
        ]
        return (
          <ClickableOrnament
            key={spec.id}
            id={spec.id}
            color={wish.color}
            position={pos}
            onSelect={onSelectWish}
            opened={openedIds.includes(spec.id)}
          />
        )
      })}

      <TopStar onSelect={onSelectWish} />

      <Sparkles
        count={34}
        scale={[8, 7, 6]}
        position={[0, 1, 0]}
        size={2.2}
        speed={0.24}
        opacity={0.72}
        color="#ffe5a3"
      />
    </group>
  )
}