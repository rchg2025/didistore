import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #ea580c 0%, #f97316 50%, #f59e0b 100%)',
          borderRadius: '44px',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            fontSize: '68px',
            fontWeight: 900,
            letterSpacing: '-2px',
            lineHeight: 1,
          }}
        >
          DiDi
        </div>
        <div
          style={{
            backgroundColor: '#ffffff',
            color: '#ea580c',
            fontSize: '14px',
            fontWeight: 900,
            padding: '3px 16px',
            borderRadius: '16px',
            marginTop: '8px',
            letterSpacing: '2px',
          }}
        >
          STORE
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
