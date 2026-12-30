'use client'

import { motion, AnimatePresence } from 'framer-motion'

export default function WishUI({ activeWish, onClose, opened, onOpenStar }) {
  const allOpened = opened.length >= 5

  return (
    <>
      <div
        style={{
          position: 'absolute',
          top: 'max(18px, env(safe-area-inset-top))',
          left: 0,
          right: 0,
          textAlign: 'center',
          padding: '0 16px',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <motion.h1
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1 }}
          style={{
            fontSize: 'clamp(1.35rem, 5vw, 2.3rem)',
            fontWeight: 700,
            background:
              'linear-gradient(135deg, #ffd166 0%, #fff2c2 50%, #ff9ecf 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 0 18px rgba(255, 209, 102, 0.45))',
          }}
        >
          С Новым годом, мамуля ✨
        </motion.h1>

        <p
          style={{
            marginTop: '6px',
            fontSize: 'clamp(0.75rem, 2.6vw, 0.95rem)',
            color: 'rgba(255, 255, 255, 0.7)',
            letterSpacing: '0.08em',
          }}
        >
          Нажми на шарики на ёлке — внутри спрятаны пожелания ({opened.length}/5)
        </p>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 'max(20px, calc(env(safe-area-inset-bottom) + 14px))',
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px',
          padding: '0 16px',
          zIndex: 10,
        }}
      >
        <motion.button
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.6 }}
          whileTap={{ scale: 0.95 }}
          onClick={onOpenStar}
          style={{
            pointerEvents: 'auto',
            padding: '12px 24px',
            borderRadius: '999px',
            border: allOpened
              ? '1px solid rgba(255, 209, 102, 0.85)'
              : '1px solid rgba(255, 158, 210, 0.45)',
            background: allOpened
              ? 'linear-gradient(135deg, rgba(255, 209, 102, 0.35), rgba(255, 95, 162, 0.35))'
              : 'rgba(255, 158, 210, 0.14)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            color: '#fff',
            fontSize: 'clamp(0.82rem, 2.8vw, 0.95rem)',
            letterSpacing: '0.06em',
            cursor: 'pointer',
            boxShadow: allOpened
              ? '0 0 28px rgba(255, 209, 102, 0.45)'
              : '0 0 20px rgba(255, 95, 162, 0.2)',
          }}
        >
          {allOpened
            ? 'Заглянуть в главное чудо на звёздочке ⭐'
            : 'Открыть главное поздравление ⭐'}
        </motion.button>
      </div>

      <AnimatePresence>
        {activeWish && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 30,
              background: 'rgba(6, 3, 14, 0.68)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '18px',
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.96 }}
              transition={{ duration: 0.32 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '430px',
                width: '100%',
                maxHeight: '82dvh',
                overflowY: 'auto',
                borderRadius: '24px',
                padding: '28px 24px',
                background: activeWish.isMain
                  ? 'linear-gradient(145deg, rgba(52, 32, 18, 0.9), rgba(24, 12, 28, 0.92))'
                  : 'linear-gradient(145deg, rgba(33, 18, 48, 0.88), rgba(16, 9, 28, 0.92))',
                border: activeWish.isMain
                  ? '1px solid rgba(255, 209, 102, 0.55)'
                  : '1px solid rgba(255, 158, 210, 0.4)',
                boxShadow:
                  '0 20px 60px rgba(0, 0, 0, 0.6), 0 0 36px rgba(255, 180, 120, 0.22)',
                color: '#fff',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontSize: '0.78rem',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: activeWish.isMain ? '#ffd166' : '#ff9ecf',
                  marginBottom: '12px',
                }}
              >
                {activeWish.isMain ? 'Главное чудо ✨' : 'Пожелание для мамули ❤️'}
              </div>

              <h2
                style={{
                  fontSize: 'clamp(1.25rem, 4.5vw, 1.6rem)',
                  lineHeight: 1.3,
                  marginBottom: '14px',
                }}
              >
                {activeWish.title}
              </h2>

              <p
                style={{
                  fontSize: 'clamp(0.92rem, 3.2vw, 1.02rem)',
                  lineHeight: 1.7,
                  color: 'rgba(255, 255, 255, 0.86)',
                  marginBottom: '22px',
                }}
              >
                {activeWish.text}
              </p>

              <button
                onClick={onClose}
                style={{
                  width: '100%',
                  padding: '12px 18px',
                  borderRadius: '999px',
                  border: 'none',
                  background: activeWish.isMain
                    ? 'linear-gradient(135deg, #ffd166, #ff8fab)'
                    : 'linear-gradient(135deg, #ff6b9d, #b86bff)',
                  color: '#1a0b18',
                  fontSize: '0.93rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {activeWish.isMain ? 'Обнять тебя, мамуля 🤍' : 'Закрыть'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}