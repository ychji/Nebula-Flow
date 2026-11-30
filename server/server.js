import express from 'express';
import cors from 'cors';
import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import fs from 'fs';
import { ClerkExpressRequireAuth } from '@clerk/clerk-sdk-node';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
// Google Spreadsheet ID는 반드시 환경변수(SPREADSHEET_ID)로 설정하세요.
// (Google Sheets URL에서 /d/ 뒤의 긴 문자열이 ID입니다)
const SPREADSHEET_ID = process.env.SPREADSHEET_ID || '여기에_구글시트_ID를_환경변수로_입력하세요';

const corsOptions = {
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json());

app.get('/', (req, res) => {
  res.send('TikTok Order Center API is running with Clerk');
});

async function getSheet(index) {
  let creds;
  if (process.env.GOOGLE_CREDENTIALS) {
    creds = JSON.parse(process.env.GOOGLE_CREDENTIALS);
  } else if (fs.existsSync('./credentials.json')) {
    creds = JSON.parse(fs.readFileSync('./credentials.json', 'utf8'));
  } else {
    throw new Error('Google credentials not found.');
  }

  const serviceAccountAuth = new JWT({
    email: creds.client_email,
    key: creds.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(SPREADSHEET_ID, serviceAccountAuth);
  await doc.loadInfo();
  if (!doc.sheetsByIndex[index]) {
    throw new Error(`Sheet at index ${index} not found. Ensure you created the "Users" tab.`);
  }
  return doc.sheetsByIndex[index];
}

// Clerk 연동 및 Google Sheet 동기화 라우트
app.post('/api/user/sync', ClerkExpressRequireAuth(), async (req, res) => {
  try {
    const { email, clerkId } = req.body;
    if (!email || !clerkId) return res.status(400).json({ success: false, message: 'Invalid data' });

    const sheet = await getSheet(1);
    const rows = await sheet.getRows();
    let userRow = rows.find(row => row.get('Userid') === clerkId || row.get('Email') === email);
    
    if (!userRow) {
      const createdAt = new Date().toLocaleString('ko-KR');
      await sheet.addRow({
        'Userid': clerkId,
        'Email': email,
        'PasswordHash': 'CLERK_SOCIAL',
        'Deposit': '0',
        'CreatedAt': createdAt
      });
      userRow = { get: (field) => {
        if (field === 'Email') return email;
        if (field === 'Deposit') return '0';
        return '';
      }};
    }

    res.json({
      success: true,
      user: {
        email: userRow.get('Email'),
        deposit: parseInt(userRow.get('Deposit') || '0', 10)
      }
    });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ success: false, message: '서버 연동 오류' });
  }
});

// 주문 처리: Clerk Auth 필요
app.post('/api/order', ClerkExpressRequireAuth(), async (req, res) => {
  try {
    const { serviceId, link, quantity, price, cost } = req.body;
    
    if (!link || !quantity) {
      return res.status(400).json({ success: false, message: '주문 링크와 수량을 확인해주세요.' });
    }

    const parsedPrice = parseInt(price || '0', 10);
    const clerkUserId = req.auth.userId;

    // 1. 유저 예치금 확인
    const usersSheet = await getSheet(1);
    const usersRows = await usersSheet.getRows();
    const userRow = usersRows.find(row => row.get('Userid') === clerkUserId);
    
    if (!userRow) {
      return res.status(404).json({ success: false, message: '계정 정보를 찾을 수 없습니다. (동기화 실패)' });
    }

    const currentDeposit = parseInt(userRow.get('Deposit') || '0', 10);
    if (currentDeposit < parsedPrice) {
      return res.status(400).json({ 
        success: false, 
        message: `예치금이 부족합니다! (현재: ₩${currentDeposit.toLocaleString()}, 필요: ₩${parsedPrice.toLocaleString()})`
      });
    }

    // 3. 주문 저장
    const ordersSheet = await getSheet(0);
    await ordersSheet.addRow({
      '날짜': new Date().toLocaleString('ko-KR'),
      '서비스': serviceId,
      '링크': link,
      '수량': quantity,
      '판매가': parsedPrice,
      '입금자명': userRow.get('Email'), // Clerk 이메일 저장
      'index': ordersSheet.rowCount + 1,
      '소비되는 금액 ($)': cost || 0,
      '주문완료': ''
    });

    // 4. 잔액 차감 저장
    const newDeposit = currentDeposit - parsedPrice;
    userRow.set('Deposit', newDeposit.toString());
    await userRow.save();

    console.log(`Order by ${userRow.get('Email')} processed.`);

    res.json({ 
      success: true, 
      message: '결제 및 주문이 성공적으로 완료되었습니다.', 
      orderId: Date.now(),
      newDeposit 
    });
  } catch (error) {
    console.error('Order error:', error);
    res.status(500).json({ success: false, message: '주문 처리 중 서버 오류가 발생했습니다.' });
  }
});

// 에러 핸들링 미들웨어
app.use((err, req, res, next) => {
  if (err.message === 'Unauthenticated') {
    return res.status(401).json({ success: false, message: '인증 토큰이 유효하지 않습니다.' });
  }
  next(err);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
