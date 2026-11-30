import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Users, Heart, Eye } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { UserButton, SignedIn, SignedOut, useUser } from '@clerk/clerk-react'

const services = [
  { id: 'followers', title: 'TikTok 팔로워', icon: Users, color: '#FF2C55', description: '계정의 영향력을 높이세요' },
  { id: 'likes', title: 'TikTok 좋아요', icon: Heart, color: '#25F4EE', description: '인기 동영상이 되어보세요' },
  { id: 'views', title: 'TikTok 조회수', icon: Eye, color: '#000000', description: '더 많은 사람들에게 도달하세요' },
]

function Home() {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768)
  const [isSmallMobile, setIsSmallMobile] = useState(window.innerWidth <= 480)
  const { user } = useAuth()
  const { user: clerkUser } = useUser()
  
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768)
      setIsSmallMobile(window.innerWidth <= 480)
    }
    handleResize() // 초기 실행
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])
  
  return (
    <div>
      {/* Header section with Auth controls */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: isMobile ? '0.5rem 1rem' : '1rem 2rem', alignItems: 'center', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.2)' }}>
        <SignedIn>
          <div style={{ fontSize: isMobile ? '0.8rem' : '0.9rem', color: '#1d1d1f', display: 'flex', alignItems: 'center', gap: '0.8rem', background: 'rgba(255,255,255,0.3)', padding: '0.4rem 0.8rem', borderRadius: '25px' }}>
            <span style={{ fontWeight: 500 }}>
              {clerkUser?.primaryEmailAddress?.emailAddress?.split('@')?.[0]}님
            </span>
            <span style={{ fontWeight: 600, color: '#0071e3' }}>
              {user ? `(예치금: ₩${Number(user.deposit || 0).toLocaleString()})` : '(예치금 조회중...)'}
            </span>
            <UserButton afterSignOutUrl="/" />
          </div>
        </SignedIn>
        <SignedOut>
          <Link to="/login" style={{ textDecoration: 'none' }}>
            <button style={{ padding: '0.5rem 1.2rem', fontSize: '0.85rem', background: '#0071e3', color: 'white', border: 'none', borderRadius: '20px', cursor: 'pointer', fontWeight: 500 }}>
              로그인 / 회원가입
            </button>
          </Link>
        </SignedOut>
      </div>

      <h1 style={{ marginTop: isMobile ? '1rem' : '2rem' }}>TikTok 주문 센터</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: isMobile ? (isSmallMobile ? '0.5rem' : '0.75rem') : '2rem', padding: isMobile ? (isSmallMobile ? '0.25rem' : '0.5rem') : '1rem' }}>
        {services.map((service, index) => (
          <motion.div
            key={service.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Link to={`/order/${service.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="glass-panel card-hover" style={{ padding: isMobile ? (isSmallMobile ? '0.75rem' : '1rem') : '2rem', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ background: 'rgba(255,255,255,0.5)', padding: isMobile ? (isSmallMobile ? '0.5rem' : '0.7rem') : '1.5rem', borderRadius: '50%', marginBottom: isMobile ? (isSmallMobile ? '0.5rem' : '0.7rem') : '1.5rem' }}>
                  <service.icon size={isMobile ? (isSmallMobile ? 24 : 28) : 48} color={service.color} />
                </div>
                <h2 style={{ fontSize: isMobile ? (isSmallMobile ? '0.85rem' : '0.95rem') : '1.5rem', marginBottom: isMobile ? '0.4rem' : '0.5rem', lineHeight: 1.2 }}>{service.title}</h2>
                <p style={{ color: '#6e6e73', marginBottom: isMobile ? (isSmallMobile ? '0.6rem' : '0.8rem') : '2rem', fontSize: isMobile ? (isSmallMobile ? '0.7rem' : '0.75rem') : '1rem', lineHeight: 1.3, textAlign: 'center' }}>{service.description}</p>
                <button style={{ width: '100%', padding: isMobile ? '0.6em 1em' : '0.8em 2em', fontSize: isMobile ? (isSmallMobile ? '0.75rem' : '0.8rem') : '1em' }}>주문하기</button>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
      <footer style={{marginTop: isMobile ? '2.5rem' : '4rem', textAlign: 'center', color: '#86868b', fontSize: isMobile ? '0.85rem' : '0.95rem', padding: isMobile ? '0 1rem' : '0'}}>
        © 2026 TikTok Order service — All Rights Reserved
      </footer>
    </div>
  )
}

export default Home
