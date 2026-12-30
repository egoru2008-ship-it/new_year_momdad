'use client'

import { useRef, useMemo, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GROUND_Y, getTerrainHeight } from './SnowGround'

/* ---------------- Текстуры ---------------- */

function createCloudTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  for (let i = 0; i < 10; i++) {
    const cx = size * (0.25 + Math.random() * 0.5)
    const cy = size * (0.36 + Math.random() * 0.28)
    const rad = size * (0.18 + Math.random() * 0.22)
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
    g.addColorStop(0, 'rgba(220, 232, 248, 0.42)')
    g.addColorStop(0.5, 'rgba(180, 202, 232, 0.18)')
    g.addColorStop(1, 'rgba(170, 192, 225, 0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }

  return new THREE.CanvasTexture(canvas)
}

function createWoodTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#3c2213'
  ctx.fillRect(0, 0, 256, 256)

  const planks = 10
  const plankH = 256 / planks
  for (let i = 0; i < planks; i++) {
    const y = i * plankH
    const shade = 36 + (i % 3) * 10 + Math.floor(Math.random() * 12)
    ctx.fillStyle = `rgb(${shade + 26}, ${shade + 7}, ${Math.max(10, shade - 14)})`
    ctx.fillRect(0, y + 1, 256, plankH - 2)

    ctx.fillStyle = 'rgba(10, 5, 2, 0.78)'
    ctx.fillRect(0, y, 256, 2.5)

    for (let k = 0; k < 12; k++) {
      ctx.fillStyle = `rgba(18, 9, 4, ${0.08 + Math.random() * 0.1})`
      const fy = y + 4 + Math.random() * (plankH - 8)
      ctx.fillRect(Math.random() * 170, fy, 45 + Math.random() * 75, 1.2)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

/* ---------------- Слияние геометрий ---------------- */

function mergeNonIndexed(geos) {
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g))
  let total = 0
  nonIndexed.forEach((g) => {
    total += g.attributes.position.count
  })

  const positions = new Float32Array(total * 3)
  const normals = new Float32Array(total * 3)

  let offset = 0
  nonIndexed.forEach((g) => {
    const pos = g.attributes.position
    const nor = g.attributes.normal
    positions.set(pos.array, offset * 3)
    if (nor) normals.set(nor.array, offset * 3)
    offset += pos.count
  })

  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  merged.computeBoundingSphere()
  return merged
}

/* ---------------- Пышная ель: 6 ярусов + снег по контуру, БЕЗ шара на макушке ---------------- */

function createLushFirParts() {
  const foliageParts = []
  const snowParts = []
  const TIERS = 6

  for (let t = 0; t < TIERS; t++) {
    const p = t / (TIERS - 1) // 0 — низ, 1 — верх
    const tierRadius = 0.92 * Math.pow(1 - p * 0.8, 1.05) + 0.09
    const tierHeight = 0.78 - p * 0.16
    const tierY = 0.72 + p * 2.6

    // --- Хвойный ярус ---
    const cone = new THREE.ConeGeometry(tierRadius, tierHeight, 14, 3, false)
    const pos = cone.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const r = Math.hypot(x, z)

      if (r > 0.015) {
        const ang = Math.atan2(z, x)
        const normY = (y + tierHeight / 2) / tierHeight

        const lobes =
          0.82 +
          0.18 * Math.cos(ang * 6 + t * 1.1) +
          0.06 * Math.sin(ang * 3 - t * 0.9)

        const droop = -0.26 * Math.pow(1 - normY, 1.4) * (0.75 + 0.25 * Math.cos(ang * 6 + t * 1.1))

        pos.setX(i, x * lobes)
        pos.setZ(i, z * lobes)
        pos.setY(i, y + droop)
      }
    }
    cone.translate(0, tierY, 0)
    cone.computeVertexNormals()
    foliageParts.push(cone)

    // --- Снежная шапка на ярусе ---
    const snowCone = new THREE.ConeGeometry(tierRadius * 0.88, tierHeight * 0.62, 14, 2, false)
    const sPos = snowCone.attributes.position
    for (let i = 0; i < sPos.count; i++) {
      const x = sPos.getX(i)
      const y = sPos.getY(i)
      const z = sPos.getZ(i)
      const r = Math.hypot(x, z)

      if (r > 0.015) {
        const ang = Math.atan2(z, x)
        const normY = (y + (tierHeight * 0.62) / 2) / (tierHeight * 0.62)

        const lobes =
          0.8 +
          0.18 * Math.cos(ang * 6 + t * 1.1) +
          0.06 * Math.sin(ang * 3 - t * 0.9)

        const edgeThicken = 0.9 + 0.15 * (1 - normY)
        const droop = -0.14 * Math.pow(1 - normY, 1.3)

        sPos.setX(i, x * lobes * edgeThicken)
        sPos.setZ(i, z * lobes * edgeThicken)
        sPos.setY(i, y + droop)
      }
    }
    snowCone.translate(0, tierY + tierHeight * 0.14, 0)
    snowCone.computeVertexNormals()
    snowParts.push(snowCone)
  }

  // Никакого шара topSnow сверху! Верхний ярус сам аккуратно сужается в острие.

  return {
    foliageGeo: mergeNonIndexed(foliageParts),
    snowGeo: mergeNonIndexed(snowParts),
  }
}

const VALLEY_TREES = [
  [-11.5, -9.5, 1.05],
  [-10.8, -15.2, 1.15],
  [-18.2, -14.2, 1.25],
  [-20.5, -10.5, 1.3],
  [-13.2, -18.8, 1.25],
  [-21.5, -17.8, 1.35],
  [-3.5, -21.5, 1.3],
  [1.5, -23.2, 1.35],
  [6.2, -21.8, 1.3],
  [13.8, -13.8, 1.2],
  [18.5, -12.8, 1.3],
  [21.5, -17.2, 1.35],
  [15.2, -19.5, 1.3],
  [23.5, -12.5, 1.4],
  [23.0, -21.8, 1.4],
  [-27.0, -23.0, 1.5],
  [28.5, -22.8, 1.5],
  [1.5, -28.0, 1.5],
]

function InstancedPineForest() {
  const trunkRef = useRef()
  const foliageRef = useRef()
  const snowRef = useRef()

  const {
    trunkGeo,
    foliageGeo,
    snowGeo,
    trunkMat,
    foliageMat,
    snowMat,
    counts,
    matrices,
    colors,
  } = useMemo(() => {
    const tGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.2, 7)
    const { foliageGeo: fGeo, snowGeo: sGeo } = createLushFirParts()

    const tMat = new THREE.MeshStandardMaterial({
      color: '#2b180e',
      roughness: 0.92,
    })
    const fMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.86,
      metalness: 0.01,
      flatShading: true,
    })
    // Снег на ветках чуть светлее и холоднее, но не пересвеченный
    const sMat = new THREE.MeshStandardMaterial({
      color: '#d6e4f7',
      roughness: 0.88,
      metalness: 0.01,
      flatShading: true,
    })

    const dummy = new THREE.Object3D()
    const trunkMatrices = []
    const foliageMatrices = []
    const snowMatrices = []
    const fColors = []

    const palette = ['#0d3526', '#114531', '#0a2a1e', '#144e38', '#0f3c2a']

    VALLEY_TREES.forEach(([x, z, scale], idx) => {
      const h = getTerrainHeight(x, z)
      if (h > 2.4) return

      const baseY = GROUND_Y + h - 0.14 * scale
      const rotY = (idx * 1.73) % (Math.PI * 2)

      dummy.position.set(x, baseY + 0.55 * scale, z)
      dummy.rotation.set(0, rotY, 0)
      dummy.scale.set(scale, scale * 1.05, scale)
      dummy.updateMatrix()
      trunkMatrices.push(dummy.matrix.clone())

      dummy.position.set(x, baseY, z)
      dummy.rotation.set(0, rotY, 0)
      dummy.scale.set(scale, scale * 1.02, scale)
      dummy.updateMatrix()
      foliageMatrices.push(dummy.matrix.clone())
      fColors.push(new THREE.Color(palette[idx % palette.length]))

      dummy.position.set(x, baseY + 0.01 * scale, z)
      dummy.rotation.set(0, rotY, 0)
      dummy.scale.set(scale, scale * 1.0, scale)
      dummy.updateMatrix()
      snowMatrices.push(dummy.matrix.clone())
    })

    return {
      trunkGeo: tGeo,
      foliageGeo: fGeo,
      snowGeo: sGeo,
      trunkMat: tMat,
      foliageMat: fMat,
      snowMat: sMat,
      counts: {
        trunks: trunkMatrices.length,
        foliage: foliageMatrices.length,
        snow: snowMatrices.length,
      },
      matrices: {
        trunks: trunkMatrices,
        foliage: foliageMatrices,
        snow: snowMatrices,
      },
      colors: fColors,
    }
  }, [])

  useLayoutEffect(() => {
    if (trunkRef.current) {
      matrices.trunks.forEach((m, i) => trunkRef.current.setMatrixAt(i, m))
      trunkRef.current.instanceMatrix.needsUpdate = true
    }

    if (foliageRef.current) {
      matrices.foliage.forEach((m, i) => {
        foliageRef.current.setMatrixAt(i, m)
        foliageRef.current.setColorAt(i, colors[i])
      })
      foliageRef.current.instanceMatrix.needsUpdate = true
      if (foliageRef.current.instanceColor) foliageRef.current.instanceColor.needsUpdate = true
    }

    if (snowRef.current) {
      matrices.snow.forEach((m, i) => snowRef.current.setMatrixAt(i, m))
      snowRef.current.instanceMatrix.needsUpdate = true
    }
  }, [matrices, colors])

  return (
    <group>
      <instancedMesh
        ref={trunkRef}
        args={[trunkGeo, trunkMat, counts.trunks]}
        raycast={() => null}
      />
      <instancedMesh
        ref={foliageRef}
        args={[foliageGeo, foliageMat, counts.foliage]}
        raycast={() => null}
      />
      <instancedMesh
        ref={snowRef}
        args={[snowGeo, snowMat, counts.snow]}
        raycast={() => null}
      />
    </group>
  )
}

/* ---------------- Уютный домик ---------------- */

function CozyCabin({
  position,
  rotationY = 0.56,
  scale = 1.12,
  seed = 0,
  lightColor = '#ffb85a',
}) {
  const smokeRefs = useRef([])
  const lightRef = useRef()

  const woodTex = useMemo(() => {
    const t = createWoodTexture()
    t.repeat.set(2.2, 1.6)
    return t
  }, [])

  const smokeParticles = useMemo(
    () =>
      Array.from({ length: 8 }).map((_, i) => ({
        offset: (i + seed * 0.13) % 1,
        x: (Math.random() - 0.5) * 0.12,
        z: (Math.random() - 0.5) * 0.12,
        speed: 0.14 + Math.random() * 0.07,
      })),
    [seed]
  )

  const eaveBulbs = useMemo(() => {
    const pts = []
    for (let i = 0; i <= 16; i++) {
      const p = i / 16
      const x = -1.36 + p * 1.36
      const y = 1.86 + p * 1.32
      const sag = Math.sin(p * Math.PI * 8) * 0.025
      pts.push([x, y - 0.08 - sag, 1.23])
    }
    for (let i = 0; i <= 16; i++) {
      const p = i / 16
      const x = p * 1.36
      const y = 3.18 - p * 1.32
      const sag = Math.sin(p * Math.PI * 8) * 0.025
      pts.push([x, y - 0.08 - sag, 1.23])
    }
    for (let i = 0; i <= 14; i++) {
      const p = i / 14
      pts.push([1.38, 1.86 + Math.sin(p * Math.PI * 7) * 0.02, 1.2 - p * 2.45])
    }
    for (let i = 0; i <= 14; i++) {
      const p = i / 14
      pts.push([-1.38, 1.86 + Math.sin(p * Math.PI * 7) * 0.02, 1.2 - p * 2.45])
    }
    return pts
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (lightRef.current) {
      lightRef.current.intensity = 1.5 + Math.sin(t * 3.1 + seed) * 0.12
    }
    smokeParticles.forEach((p, i) => {
      const mesh = smokeRefs.current[i]
      if (!mesh) return
      const prog = (t * p.speed + p.offset) % 1
      mesh.position.set(
        0.72 + p.x + Math.sin(t * 0.8 + i + seed) * prog * 0.42,
        3.5 + prog * 2.5,
        -0.42 + p.z + Math.cos(t * 0.6 + i + seed) * prog * 0.32
      )
      mesh.scale.setScalar(0.15 + prog * 0.45)
      mesh.material.opacity = (1 - prog) * 0.25 * Math.min(1, prog * 5)
    })
  })

  const gableGeometry = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-1.25, 0)
    shape.lineTo(1.25, 0)
    shape.lineTo(0, 1.26)
    shape.closePath()

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 2.1,
      bevelEnabled: false,
    })
    geo.translate(0, 0, -1.05)
    return geo
  }, [])

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <pointLight
        ref={lightRef}
        position={[0, 1.3, 1.9]}
        color={lightColor}
        intensity={1.5}
        distance={11}
      />

      <mesh position={[0, 0.24, 0]} raycast={() => null}>
        <boxGeometry args={[2.58, 0.48, 2.14]} />
        <meshStandardMaterial color="#2c303b" roughness={0.95} />
      </mesh>

      <mesh position={[0, 1.14, 0]} raycast={() => null}>
        <boxGeometry args={[2.5, 1.68, 2.08]} />
        <meshStandardMaterial map={woodTex} roughness={0.82} />
      </mesh>

      {[
        [-1.27, 1.14, 1.06],
        [1.27, 1.14, 1.06],
        [-1.27, 1.14, -1.06],
        [1.27, 1.14, -1.06],
      ].map((p, i) => (
        <mesh key={i} position={p} raycast={() => null}>
          <cylinderGeometry args={[0.09, 0.09, 1.72, 10]} />
          <meshStandardMaterial color="#2a160b" roughness={0.9} />
        </mesh>
      ))}

      <mesh geometry={gableGeometry} position={[0, 1.98, 0]} raycast={() => null}>
        <meshStandardMaterial map={woodTex} roughness={0.84} />
      </mesh>

      <group position={[-0.68, 2.52, 0]} rotation={[0, 0, 0.765]} raycast={() => null}>
        <mesh raycast={() => null}>
          <boxGeometry args={[1.9, 0.11, 2.42]} />
          <meshStandardMaterial color="#402415" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.09, 0]} raycast={() => null}>
          <boxGeometry args={[1.92, 0.09, 2.48]} />
          <meshStandardMaterial color="#b9cce6" roughness={0.92} />
        </mesh>
      </group>

      <group position={[0.68, 2.52, 0]} rotation={[0, 0, -0.765]} raycast={() => null}>
        <mesh raycast={() => null}>
          <boxGeometry args={[1.9, 0.11, 2.42]} />
          <meshStandardMaterial color="#402415" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.09, 0]} raycast={() => null}>
          <boxGeometry args={[1.92, 0.09, 2.48]} />
          <meshStandardMaterial color="#b9cce6" roughness={0.92} />
        </mesh>
      </group>

      <mesh position={[-0.69, 1.84, 1.15]} rotation={[0, 0, 0.765]} raycast={() => null}>
        <boxGeometry args={[1.94, 0.075, 0.12]} />
        <meshStandardMaterial color="#d6dce6" roughness={0.55} />
      </mesh>
      <mesh position={[0.69, 1.84, 1.15]} rotation={[0, 0, -0.765]} raycast={() => null}>
        <boxGeometry args={[1.94, 0.075, 0.12]} />
        <meshStandardMaterial color="#d6dce6" roughness={0.55} />
      </mesh>
      <mesh position={[1.27, 1.82, 0]} raycast={() => null}>
        <boxGeometry args={[0.09, 0.09, 2.34]} />
        <meshStandardMaterial color="#d6dce6" roughness={0.55} />
      </mesh>
      <mesh position={[-1.27, 1.82, 0]} raycast={() => null}>
        <boxGeometry args={[0.09, 0.09, 2.34]} />
        <meshStandardMaterial color="#d6dce6" roughness={0.55} />
      </mesh>

      <mesh position={[0.72, 3.05, -0.42]} raycast={() => null}>
        <boxGeometry args={[0.36, 1.1, 0.36]} />
        <meshStandardMaterial color="#553427" roughness={0.9} />
      </mesh>
      <mesh position={[0.72, 3.62, -0.42]} raycast={() => null}>
        <boxGeometry args={[0.44, 0.11, 0.44]} />
        <meshStandardMaterial color="#b9cce6" roughness={0.9} />
      </mesh>

      <group position={[0, 2.55, 1.06]}>
        <mesh raycast={() => null}>
          <planeGeometry args={[0.44, 0.5]} />
          <meshStandardMaterial
            color="#ffd98a"
            emissive={lightColor}
            emissiveIntensity={1.8}
          />
        </mesh>
        <mesh position={[0, 0, 0.015]} raycast={() => null}>
          <boxGeometry args={[0.52, 0.05, 0.03]} />
          <meshStandardMaterial color="#d8dde6" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.015]} raycast={() => null}>
          <boxGeometry args={[0.05, 0.54, 0.03]} />
          <meshStandardMaterial color="#d8dde6" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.26, 0.015]} raycast={() => null}>
          <boxGeometry args={[0.54, 0.055, 0.04]} />
          <meshStandardMaterial color="#d8dde6" roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.26, 0.015]} raycast={() => null}>
          <boxGeometry args={[0.54, 0.055, 0.04]} />
          <meshStandardMaterial color="#d8dde6" roughness={0.5} />
        </mesh>
      </group>

      {[-0.64, 0.64].map((wx, idx) => (
        <group key={idx} position={[wx, 1.22, 1.05]}>
          <mesh raycast={() => null}>
            <planeGeometry args={[0.5, 0.68]} />
            <meshStandardMaterial
              color="#ffda8f"
              emissive={lightColor}
              emissiveIntensity={1.9}
            />
          </mesh>
          <mesh position={[0, 0.37, 0.02]} raycast={() => null}>
            <boxGeometry args={[0.6, 0.065, 0.05]} />
            <meshStandardMaterial color="#d8dde6" roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.37, 0.02]} raycast={() => null}>
            <boxGeometry args={[0.6, 0.065, 0.05]} />
            <meshStandardMaterial color="#d8dde6" roughness={0.45} />
          </mesh>
          <mesh position={[-0.29, 0, 0.02]} raycast={() => null}>
            <boxGeometry args={[0.065, 0.78, 0.05]} />
            <meshStandardMaterial color="#d8dde6" roughness={0.45} />
          </mesh>
          <mesh position={[0.29, 0, 0.02]} raycast={() => null}>
            <boxGeometry args={[0.065, 0.78, 0.05]} />
            <meshStandardMaterial color="#d8dde6" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.025]} raycast={() => null}>
            <boxGeometry args={[0.04, 0.7, 0.035]} />
            <meshStandardMaterial color="#d8dde6" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.025]} raycast={() => null}>
            <boxGeometry args={[0.52, 0.04, 0.035]} />
            <meshStandardMaterial color="#d8dde6" roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.41, 0.06]} raycast={() => null}>
            <boxGeometry args={[0.66, 0.05, 0.11]} />
            <meshStandardMaterial color="#d8dde6" roughness={0.5} />
          </mesh>
        </group>
      ))}

      <group position={[0, 0.34, 1.36]}>
        <mesh position={[0, -0.05, 0]} raycast={() => null}>
          <boxGeometry args={[1.5, 0.12, 0.64]} />
          <meshStandardMaterial color="#4a2b19" roughness={0.86} />
        </mesh>
        <mesh position={[0, -0.25, 0.34]} raycast={() => null}>
          <boxGeometry args={[1.32, 0.11, 0.34]} />
          <meshStandardMaterial color="#3f2415" roughness={0.86} />
        </mesh>
        <mesh position={[0, -0.44, 0.6]} raycast={() => null}>
          <boxGeometry args={[1.14, 0.11, 0.32]} />
          <meshStandardMaterial color="#351d10" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.02, 0.02]} scale={[0.72, 0.055, 0.3]} raycast={() => null}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color="#b9cce6" roughness={0.92} />
        </mesh>
        {[-0.68, 0.68].map((px, i) => (
          <mesh key={i} position={[px, 0.52, 0.22]} raycast={() => null}>
            <boxGeometry args={[0.085, 1.05, 0.085]} />
            <meshStandardMaterial color="#d6dce6" roughness={0.55} />
          </mesh>
        ))}
        <mesh position={[0, 1.08, 0.2]} rotation={[0.28, 0, 0]} raycast={() => null}>
          <boxGeometry args={[1.68, 0.085, 0.78]} />
          <meshStandardMaterial color="#3c2214" roughness={0.86} />
        </mesh>
        <mesh position={[0, 1.15, 0.2]} rotation={[0.28, 0, 0]} raycast={() => null}>
          <boxGeometry args={[1.72, 0.085, 0.82]} />
          <meshStandardMaterial color="#b9cce6" roughness={0.92} />
        </mesh>
      </group>

      <group>
        {eaveBulbs.map((pt, i) => (
          <group key={i} position={pt}>
            <mesh raycast={() => null}>
              <sphereGeometry args={[0.03, 8, 8]} />
              <meshBasicMaterial color="#fff0c2" />
            </mesh>
            <mesh raycast={() => null}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshBasicMaterial
                color="#ffb84d"
                transparent
                opacity={0.3}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
        <mesh position={[-0.68, 2.52, 1.22]} rotation={[0, 0, 0.765]} raycast={() => null}>
          <boxGeometry args={[1.9, 0.012, 0.012]} />
          <meshBasicMaterial color="#ffcf75" />
        </mesh>
        <mesh position={[0.68, 2.52, 1.22]} rotation={[0, 0, -0.765]} raycast={() => null}>
          <boxGeometry args={[1.9, 0.012, 0.012]} />
          <meshBasicMaterial color="#ffcf75" />
        </mesh>
      </group>

      {smokeParticles.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => (smokeRefs.current[i] = el)}
          position={[0.72, 3.5, -0.42]}
          raycast={() => null}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial
            color="#c8d6ec"
            transparent
            opacity={0.2}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}

/* ---------------- Сборка фона ---------------- */

export default function BackgroundScene() {
  const cloudTex = useMemo(() => createCloudTexture(), [])

  const valleyClouds = useMemo(() => {
    const arr = []
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.2
      const radius = 34 + Math.random() * 26
      const x = Math.sin(angle) * radius
      const z = -Math.abs(Math.cos(angle)) * radius - 12
      const groundH = getTerrainHeight(x, z)
      const y = GROUND_Y + groundH + 2.2 + Math.random() * 4.2
      const s = 12 + Math.random() * 11
      arr.push({
        position: [x, y, z],
        scale: [s * 1.55, s * 0.55, 1],
        opacity: 0.14 + Math.random() * 0.18,
      })
    }
    return arr
  }, [])

  const cabins = useMemo(() => {
    const defs = [
      { x: -7.2, z: -5.2, rotY: 0.55, scale: 1.1, seed: 0, light: '#ffb85a' },
      { x: -14.2, z: -12.5, rotY: 0.85, scale: 0.96, seed: 1.7, light: '#ffbf6b' },
      { x: 9.2, z: -7.2, rotY: -0.58, scale: 1.02, seed: 3.1, light: '#ffb057' },
    ]
    return defs.map((d) => ({
      ...d,
      y: GROUND_Y + getTerrainHeight(d.x, d.z) + 0.02,
    }))
  }, [])

  return (
    <group>
      {valleyClouds.map((c, i) => (
        <sprite
          key={i}
          position={c.position}
          scale={c.scale}
          raycast={() => null}
        >
          <spriteMaterial
            map={cloudTex}
            transparent
            opacity={c.opacity}
            depthWrite={false}
            color="#c2d6f2"
          />
        </sprite>
      ))}

      {cabins.map((c, i) => (
        <CozyCabin
          key={i}
          position={[c.x, c.y, c.z]}
          rotationY={c.rotY}
          scale={c.scale}
          seed={c.seed}
          lightColor={c.light}
        />
      ))}

      <InstancedPineForest />
    </group>
  )
}