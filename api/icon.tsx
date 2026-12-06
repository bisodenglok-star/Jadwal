import { ImageResponse } from '@vercel/og';

export const config = {
  runtime: 'edge',
};

export default function handler(req: Request) {
  const { searchParams } = new URL(req.url);
  const size = Number(searchParams.get('size')) || 512;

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
          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
          borderRadius: size * 0.22,
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: size * 0.62,
            height: size * 0.62,
            background: 'white',
            borderRadius: size * 0.14,
            color: '#059669',
            fontSize: size * 0.36,
            fontWeight: 900,
          }}
        >
          ✓
        </div>
      </div>
    ),
    {
      width: size,
      height: size,
    }
  );
}
