import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'DiDi Store - Tượng, Đất Nặn, Nước Uống, Nước Hoa & Đồ Ăn Vặt';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '60px 80px',
          backgroundColor: '#0f172a',
          backgroundImage:
            'radial-gradient(circle at 85% 25%, rgba(249, 115, 22, 0.28) 0%, transparent 45%), radial-gradient(circle at 15% 85%, rgba(245, 158, 11, 0.2) 0%, transparent 45%)',
          fontFamily: 'sans-serif',
          color: '#ffffff',
          boxSizing: 'border-box',
        }}
      >
        {/* Left Content Column */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            maxWidth: '680px',
          }}
        >
          {/* Top Pill Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'rgba(234, 88, 12, 0.2)',
              border: '1.5px solid rgba(249, 115, 22, 0.5)',
              borderRadius: '999px',
              padding: '8px 20px',
              marginBottom: '24px',
              width: 'fit-content',
            }}
          >
            <span
              style={{
                color: '#fb923c',
                fontSize: '15px',
                fontWeight: 800,
                letterSpacing: '1px',
                textTransform: 'uppercase',
              }}
            >
              ✨ Menu Gọi Món Trực Tiếp Tại Quầy & Tại Chỗ
            </span>
          </div>

          {/* Brand Heading */}
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              marginBottom: '16px',
            }}
          >
            <span
              style={{
                fontSize: '68px',
                fontWeight: 900,
                color: '#ffffff',
                letterSpacing: '-2px',
              }}
            >
              DiDi
            </span>
            <span
              style={{
                fontSize: '68px',
                fontWeight: 900,
                color: '#f97316',
                letterSpacing: '-2px',
                marginLeft: '4px',
              }}
            >
              Store
            </span>
          </div>

          {/* Description */}
          <p
            style={{
              fontSize: '22px',
              lineHeight: 1.45,
              color: '#cbd5e1',
              margin: '0 0 28px 0',
              fontWeight: 500,
            }}
          >
            Cửa hàng tượng thạch cao tô màu, đất sét nặn tự khô, trà sữa nước uống, nước hoa tinh dầu và đồ ăn vặt thơm ngon.
          </p>

          {/* Feature Highlights */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '32px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '10px 16px',
                fontSize: '15px',
                fontWeight: 700,
                color: '#f8fafc',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              🎨 Tượng & Đất Sét Nặn
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '10px 16px',
                fontSize: '15px',
                fontWeight: 700,
                color: '#f8fafc',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              🧋 Nước Uống & Ăn Vặt
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '10px 16px',
                fontSize: '15px',
                fontWeight: 700,
                color: '#f8fafc',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              ⚡ Không Cần Đăng Nhập
            </div>
          </div>

          {/* Footer domain link */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              color: '#f97316',
              fontSize: '18px',
              fontWeight: 800,
            }}
          >
            🔗 didistore.rongcon.net
          </div>
        </div>

        {/* Right Graphic Badge Column */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '280px',
              height: '280px',
              borderRadius: '70px',
              background: 'linear-gradient(135deg, #ea580c 0%, #f97316 50%, #f59e0b 100%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 25px 50px -12px rgba(234, 88, 12, 0.5)',
              border: '4px solid rgba(255, 255, 255, 0.25)',
            }}
          >
            <div
              style={{
                fontSize: '92px',
                fontWeight: 900,
                color: '#ffffff',
                letterSpacing: '-4px',
                lineHeight: 1,
              }}
            >
              DiDi
            </div>
            <div
              style={{
                backgroundColor: '#ffffff',
                color: '#ea580c',
                fontSize: '18px',
                fontWeight: 900,
                padding: '6px 24px',
                borderRadius: '24px',
                marginTop: '12px',
                letterSpacing: '4px',
              }}
            >
              STORE
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
