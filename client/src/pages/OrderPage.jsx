import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

// ============================================================
// 서비스 설정 (실제 운영 시 환경변수 또는 별도 config 파일로 분리)
// ============================================================

/**
 * 서비스별 가격 설정
 * - unitPrice: 100개(팔로워/좋아요) 또는 1,000개(조회수) 기준 판매가(₩)
 * - serviceId: 연동된 외부 SMM 패널 API의 서비스 식별 ID
 * - minQuantity: 최소 주문 수량
 */
const SERVICE_CONFIG = {
  followers: {
    serviceId: '[비공개: 외부 SMM 패널 API 서비스 ID]',
    unitPrice: '[비공개: 100개 기준 판매가(₩)]',
    unitCost:  '[비공개: 1000개 기준 원가($)]',
    minQuantity: 100,
    defaultQuantity: 100,
  },
  likes: {
    serviceId: '[비공개: 외부 SMM 패널 API 서비스 ID]',
    unitPrice: '[비공개: 100개 기준 판매가(₩)]',
    unitCost:  '[비공개: 1000개 기준 원가($)]',
    minQuantity: 100,
    defaultQuantity: 100,
  },
  views: {
    serviceId: '[비공개: 외부 SMM 패널 API 서비스 ID]',
    unitPrice: '[비공개: 1000개 기준 판매가(₩)]',
    unitCost:  '[비공개: 1000개 기준 원가($)]',
    minQuantity: 1000,
    defaultQuantity: 1000,
  },
};

/** 주문 수량에 추가 제공하는 서비스 버퍼 비율 (예: 1.05 = 주문량의 5% 추가 발송) */
const SERVICE_BUFFER_RATE = 1.05;

function OrderPage() {
  const { serviceType } = useParams()
  const navigate = useNavigate()
  const { user, apiUrl, updateDeposit } = useAuth()

  const config = SERVICE_CONFIG[serviceType] || {};

  const [link, setLink] = useState('')
  // 서비스 타입에 따른 최소 주문 수량을 기본값으로 설정
  const [quantity, setQuantity] = useState(() => config.defaultQuantity || 100);
  
  const [loading, setLoading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [error, setError] = useState('')
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768)
  const [isSmallMobile, setIsSmallMobile] = useState(window.innerWidth <= 480)

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768)
      setIsSmallMobile(window.innerWidth <= 480)
    }
    handleResize() // 초기 실행
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const getServiceTitle = () => {
    switch (serviceType) {
      case 'followers': return '팔로워 늘리기';
      case 'likes': return '좋아요 늘리기';
      case 'views': return '조회수 늘리기';
      default: return '주문하기';
    }
  }

  /**
   * 판매가 계산 함수
   * - 실제 단가는 SERVICE_CONFIG에서 가져오며, 운영 시 환경변수 등으로 관리합니다.
   */
  const getPrice = (qty) => {
    const num = Number(qty);
    const unitPrice = Number(config.unitPrice);
    if (!num || num <= 0 || isNaN(unitPrice)) return 0;
    if (serviceType === 'views') return num / 1000 * unitPrice;
    return num / 100 * unitPrice;
  };

  /**
   * 외부 패널 API 발주 원가 계산 함수
   * - 실제 원가는 SERVICE_CONFIG에서 가져오며, 운영 시 환경변수 등으로 관리합니다.
   */
  const getCost = (qty) => {
    const num = Number(qty);
    const unitCost = Number(config.unitCost);
    if (!num || num <= 0 || isNaN(unitCost)) return 0;
    return num / 1000 * unitCost;
  };

  const getServiceId = () => config.serviceId;

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!user) {
      setError('로그인이 필요합니다.')
      return
    }

    // TikTok URL 형식 검증
    if (!link.includes('tiktok.com')) {
      setError('유효한 TikTok 링크를 입력해주세요.')
      return
    }
    // 수량이 비었거나 0 이하일 경우 방지
    if (!quantity || Number(quantity) === 0) {
      setError('수량을 입력해주세요.')
      return
    }

    const minQty = config.minQuantity || 100;
    if (Number(quantity) < minQty) {
      setError(`최소 주문 수량은 ${minQty.toLocaleString()}개입니다.`)
      return
    }

    const price = getPrice(quantity);
    if (user.deposit < price) {
      setError(`예치금이 부족합니다! (현재: ₩${Number(user.deposit || 0).toLocaleString()} / 필요: ₩${price.toLocaleString()})`);
      return;
    }

    setLoading(true)
    try {
      // 실제 발주량 = 주문량 × 버퍼 비율 (서비스 보장을 위한 추가 발송)
      const serviceQuantity = Math.ceil(quantity * SERVICE_BUFFER_RATE);
      
      const token = localStorage.getItem('token');
      const response = await fetch(`${apiUrl}/api/order`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          serviceId: getServiceId(),
          cost: getCost(serviceQuantity),
          price: price,
          link,
          quantity: serviceQuantity
        })
      })

      const data = await response.json()

      if (data.success) {
        if (data.newDeposit !== undefined) {
          updateDeposit(data.newDeposit);
        }
        setShowModal(true)
      } else {
        setError(data.message || '주문 생성 중 오류가 발생했습니다.')
      }
    } catch (err) {
      setError('서버 연결 오류')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <button
        onClick={() => navigate('/')}
        style={{ background: 'transparent', color: '#0071e3', border: 'none', padding: '0.5rem 0', display: 'flex', alignItems: 'center', marginBottom: isMobile ? '1.5rem' : '2rem', fontSize: isMobile ? '0.9rem' : '1.1rem', cursor: 'pointer', minHeight: '44px' }}
      >
        <ArrowLeft size={isMobile ? 18 : 20} style={{ marginRight: '0.5rem' }} /> 메인으로 돌아가기
      </button>

      <div className="glass-panel" style={{ maxWidth: '700px', margin: '0 auto', padding: isMobile ? (isSmallMobile ? '1rem' : '1.5rem') : '3rem' }}>
        <h1 style={{ marginTop: 0 }}>{getServiceTitle()}</h1>
        <p style={{ color: '#86868b', marginBottom: isMobile ? '1.5rem' : '2rem', fontSize: isMobile ? '0.9rem' : '1rem' }}>서비스를 받으실 링크와 수량을 입력해주세요.</p>

        {!user ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: 'rgba(0,0,0,0.02)', borderRadius: '12px' }}>
            <h3 style={{ marginBottom: '1rem', color: '#1d1d1f' }}>로그인이 필요한 서비스입니다</h3>
            <p style={{ color: '#86868b', marginBottom: '2rem' }}>주문 및 예치금 결제를 위해 먼저 로그인해주세요.</p>
            <Link to="/login" style={{ textDecoration: 'none' }}>
              <button style={{ padding: '0.8rem 2rem', fontSize: '1rem' }}>로그인하러 가기</button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* 서비스별 유의사항 안내 */}
            <div style={{
              background: '#f5f7fa',
              border: '1px solid #d2dbe7',
              borderRadius: '8px',
              color: '#333',
              padding: isMobile ? '0.8rem' : '1rem',
              marginBottom: '1.5rem',
              fontSize: isMobile ? '0.85rem' : '0.98rem',
              lineHeight: 1.5,
              maxWidth: '700px',
              whiteSpace: 'pre-line'
            }}>
              {serviceType === 'followers' && (
                <>
                  ▶ 잘못된 계정이름 입력 시 환불 불가합니다.<br />
                  ▶ 계정 비공개 또는 삭제 시 작업 진행이 불가합니다.<br />
                  ▶ 같은 계정 중복 주문은 이전 주문 완료 후 재주문 해주세요.<br />
                  ▶ 서버 환경에 따라 시작까지 시간이 소요될 수 있습니다.<br />
                  ▶ 주문량 급증 시 처리 시간이 늘어날 수 있습니다.<br />
                  ▶ 계정 내 영상 및 프로필 사진이 있어야 작업 가능합니다.
                </>
              )}
              {serviceType === 'likes' && (
                <>
                  ▶ TikTok 영상 링크를 입력해주세요.<br />
                  ▶ 잘못된 링크 입력 시 환불 불가합니다.<br />
                  ▶ 계정 비공개 또는 삭제 시 작업 진행이 불가합니다.<br />
                  ▶ 같은 영상 중복 주문은 이전 주문 완료 후 재주문 해주세요.<br />
                  ▶ 서버 환경에 따라 시작까지 시간이 소요될 수 있습니다.
                </>
              )}
              {serviceType === 'views' && (
                <>
                  ▶ TikTok 영상 링크를 입력해주세요.<br />
                  ▶ 잘못된 링크 입력 시 환불 불가합니다.<br />
                  ▶ 계정 비공개 또는 삭제 시 작업 진행이 불가합니다.<br />
                  ▶ 같은 영상 중복 주문은 이전 주문 완료 후 재주문 해주세요.<br />
                  ▶ 서버 환경에 따라 시작까지 시간이 소요될 수 있습니다.
                </>
              )}
            </div>
            
            <div style={{ textAlign: 'left', marginBottom: '0.5rem' }}>
              <label style={{ display: 'block', marginBottom: isMobile ? '0.4rem' : '0.5rem', fontWeight: '500', fontSize: isMobile ? '0.95rem' : '1rem' }}>
                {serviceType === 'followers' ? 'TikTok 계정 링크' : 'TikTok 링크'}
              </label>
              <input
                type="text"
                placeholder={serviceType === 'followers' ? 'https://www.tiktok.com/@username' : 'https://www.tiktok.com/@user/video/...'}
                value={link}
                onChange={(e) => setLink(e.target.value)}
                disabled={loading}
              />
            </div>

            <div style={{ textAlign: 'left', marginBottom: isMobile ? '1.5rem' : '2rem' }}>
              <label style={{ display: 'block', marginBottom: isMobile ? '0.4rem' : '0.5rem', fontWeight: '500', fontSize: isMobile ? '0.95rem' : '1rem' }}>수량</label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuantity(val === '' ? '' : Number(val));
                }}
                disabled={loading}
              />

              <div style={{ color: '#86868b', fontSize: isMobile ? '0.85rem' : '0.9rem', marginTop: '0.5rem' }}>
                최소 {(config.minQuantity || 100).toLocaleString()}개부터 주문 가능합니다.
              </div>
            </div>

            {/* 결제 정보 영역 */}
            <div style={{ 
              background: '#f8f9fa', 
              padding: '1.5rem', 
              borderRadius: '12px', 
              marginBottom: '2rem',
              border: '1px solid #e9ecef'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem', fontSize: '1rem', color: '#495057' }}>
                <span>현재 예치금</span>
                <span style={{ fontWeight: 600 }}>₩{Number(user.deposit || 0).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1rem', color: '#495057' }}>
                <span>결제 예정 금액</span>
                <span style={{ fontWeight: 600, color: '#ff3b30' }}>- ₩{getPrice(quantity).toLocaleString()}</span>
              </div>
              <div style={{ width: '100%', height: '1px', background: '#dee2e6', marginBottom: '1rem' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 'bold', color: '#1d1d1f' }}>
                <span>결제 후 잔액</span>
                <span style={{ color: (user.deposit - getPrice(quantity)) < 0 ? '#ff3b30' : '#0071e3' }}>
                  ₩{Math.max(0, Number(user.deposit || 0) - getPrice(quantity)).toLocaleString()}
                </span>
              </div>
            </div>

            {error && <div style={{ color: '#ff3b30', marginBottom: '1rem', fontSize: isMobile ? '0.85rem' : '0.9rem', lineHeight: 1.5, padding: '0.5rem', background: 'rgba(255, 59, 48, 0.1)', borderRadius: '8px' }}>{error}</div>}

            <button type="submit" style={{ width: '100%', position: 'relative' }} disabled={loading}>
              {loading ? '처리중...' : '주문 및 결제하기'}
            </button>
          </form>
        )}
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: isMobile ? '1rem' : '0' }}>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-panel"
            style={{ padding: isMobile ? '2rem' : '3rem', background: 'white', maxWidth: '400px', width: isMobile ? '100%' : '90%' }}
          >
            <div style={{ fontSize: isMobile ? '2.5rem' : '3rem', marginBottom: '1rem' }}>🎉</div>
            <h2 style={{ fontSize: isMobile ? '1.5rem' : '2rem' }}>결제 및 주문 완료!</h2>
            <p style={{ color: '#86868b', fontSize: isMobile ? '0.9rem' : '1rem' }}>예치금이 정상적으로 차감되었습니다.<br />주문이 순차 처리 중입니다.</p>
            <button onClick={() => { setShowModal(false); navigate('/'); }} style={{ marginTop: '2rem', width: '100%' }}>확인</button>
          </motion.div>
        </div>
      )}

      {/* 사이트 최하단 카피라이트 */}
      <footer style={{ marginTop: isMobile ? '2.5rem' : '4rem', textAlign: 'center', color: '#86868b', fontSize: isMobile ? '0.85rem' : '0.95rem', padding: isMobile ? '0 1rem' : '0' }}>
        © 2026 TikTok Order service — All Rights Reserved
      </footer>
    </motion.div>
  )
}

export default OrderPage
