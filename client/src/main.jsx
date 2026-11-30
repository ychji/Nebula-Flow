import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { BrowserRouter } from 'react-router-dom'
import { ClerkProvider } from '@clerk/clerk-react'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      {PUBLISHABLE_KEY ? (
        <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
          <App />
        </ClerkProvider>
      ) : (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#ff3b30', background: '#ffe6e6', margin: '2rem', borderRadius: '12px' }}>
          <h2 style={{ marginBottom: '1rem' }}>⚠️ Clerk 인증 오류</h2>
          <p>프로젝트 최상위 디렉토리에 <b>client/.env</b> 파일을 만들고<br/><code>VITE_CLERK_PUBLISHABLE_KEY=당신의_Clerk_키</code> 를 입력해주세요!</p>
        </div>
      )}
    </BrowserRouter>
  </React.StrictMode>,
)
