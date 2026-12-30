'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'
import WishUI from '@/components/WishUI'
import { MAIN_WISH } from '@/components/wishes'

const TreeScene = dynamic(() => import('@/components/TreeScene'), { ssr: false })

export default function Home() {
  const [activeWish, setActiveWish] = useState(null)
  const [opened, setOpened] = useState([])

  const handleSelectWish = (wish) => {
    setActiveWish(wish)
    if (wish && wish.id !== 'main' && !opened.includes(wish.id)) {
      setOpened((prev) => [...prev, wish.id])
    }
  }

  return (
    <main
      style={{
        width: '100vw',
        height: '100dvh',
        position: 'relative',
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 35%, #1c1030 0%, #07040e 75%)',
      }}
    >
      <TreeScene onSelectWish={handleSelectWish} opened={opened} />
      <WishUI
        activeWish={activeWish}
        onClose={() => setActiveWish(null)}
        opened={opened}
        onOpenStar={() => handleSelectWish(MAIN_WISH)}
      />
    </main>
  )
}