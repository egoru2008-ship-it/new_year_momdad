'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import ChristmasTree from './ChristmasTree'
import Snowfall from './Snowfall'
import Aurora from './Aurora'
import SnowGround from './SnowGround'
import BackgroundScene from './BackgroundScene'

function CameraRig() {
  const { size } = useThree()
  const aspect = size.width / size.height
  const isPortrait = aspect < 1

  const targetZ = isPortrait
    ? Math.min(22, Math.max(16.5, 11.4 / aspect))
    : 16.4

  const targetY = isPortrait ? 0.45 : 0.3

  useFrame((state) => {
    const { camera, pointer, clock } = state
    const t = clock.elapsedTime

    const px =
      pointer.x * (isPortrait ? 0.5 : 1.05) + Math.sin(t * 0.25) * 0.15
    const py =
      pointer.y * (isPortrait ? 0.35 : 0.6) + Math.cos(t * 0.3) * 0.09

    camera.position.x += (px - camera.position.x) * 0.04
    camera.position.y += (targetY + py - camera.position.y) * 0.04
    camera.position.z += (targetZ - camera.position.z) * 0.05
    camera.lookAt(0, 0.35, 0)
  })

  return null
}

export default function TreeScene({ onSelectWish, opened }) {
  return (
    <Canvas
      camera={{ position: [0, 0.5, 16.4], fov: 48 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      dpr={[1, 1.5]}
    >
      <color attach="background" args={['#050814']} />
      <fog attach="fog" args={['#080c18', 54, 134]} />

      {/* Подняли общий свет для ели, домиков и леса; снег приглушён в шейдере */}
      <ambientLight intensity={0.68} color="#fff2e2" />
      <hemisphereLight args={['#c2dcff', '#2a1c38', 0.62]} />
      <directionalLight position={[8, 13, 9]} intensity={1.2} color="#fff1dd" />
      <directionalLight position={[-10, 8, -12]} intensity={0.48} color="#8fc2ff" />
      <pointLight position={[-5, 1.8, 5]} intensity={1.55} color="#ff8fab" />
      <pointLight position={[5, -1, 5]} intensity={1.4} color="#7ad7ff" />
      <pointLight
        position={[0, 0.3, 5.5]}
        intensity={1.25}
        color="#ffd9a8"
        distance={15}
      />

      <Aurora />
      <BackgroundScene />
      <SnowGround />
      <Snowfall />
      <ChristmasTree onSelectWish={onSelectWish} openedIds={opened} />
      <CameraRig />

      {/* Порог 0.92: светятся только звёздочка, окна и лампочки */}
      <EffectComposer multisampling={0}>
        <Bloom
          intensity={0.58}
          luminanceThreshold={0.92}
          luminanceSmoothing={0.55}
          mipmapBlur
        />
      </EffectComposer>
    </Canvas>
  )
}