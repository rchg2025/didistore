import type { Metadata, Viewport } from 'next';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { SettingsProvider } from '@/context/SettingsContext';

export const metadata: Metadata = {
  metadataBase: new URL('https://didistore.rongcon.net'),
  title: {
    default: 'DiDi Store - Tượng, Đất Nặn, Nước Uống, Nước Hoa & Đồ Ăn Vặt',
    template: '%s | DiDi Store',
  },
  description:
    'Cửa hàng đặt mua tượng thạch cao, đất sét nặn tự khô, nước uống trà sữa, nước hoa tinh dầu và đồ ăn vặt thơm ngon. Mua hàng nhanh chóng không cần đăng nhập.',
  keywords: [
    'DiDi Store',
    'tượng tô màu',
    'đất nặn tự khô',
    'trà sữa',
    'nước hoa',
    'đồ ăn vặt',
    'menu đặt hàng tại quầy',
    'didistore.rongcon.net',
  ],
  authors: [{ name: 'DiDi Store' }],
  creator: 'DiDi Store',
  publisher: 'DiDi Store',
  alternates: {
    canonical: 'https://didistore.rongcon.net',
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.svg',
  },
  manifest: '/manifest.json',
  openGraph: {
    title: 'DiDi Store - Tượng, Đất Nặn, Nước Uống, Nước Hoa & Đồ Ăn Vặt',
    description:
      'Cửa hàng đặt mua tượng thạch cao, đất sét nặn tự khô, nước uống trà sữa, nước hoa tinh dầu và đồ ăn vặt thơm ngon. Mua hàng nhanh chóng không cần đăng nhập.',
    url: 'https://didistore.rongcon.net',
    siteName: 'DiDi Store',
    locale: 'vi_VN',
    type: 'website',
    images: [
      {
        url: 'https://didistore.rongcon.net/og-image.png',
        width: 1200,
        height: 630,
        alt: 'DiDi Store - Tượng, Đất Nặn, Nước Uống, Nước Hoa & Đồ Ăn Vặt',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DiDi Store - Tượng, Đất Nặn, Nước Uống, Nước Hoa & Đồ Ăn Vặt',
    description:
      'Cửa hàng đặt mua tượng thạch cao, đất sét nặn tự khô, nước uống trà sữa, nước hoa tinh dầu và đồ ăn vặt thơm ngon. Mua hàng nhanh chóng không cần đăng nhập.',
    images: ['https://didistore.rongcon.net/og-image.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#ea580c',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="scroll-smooth">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-800 antialiased selection:bg-orange-500 selection:text-white pb-[env(safe-area-inset-bottom)]">
        <SettingsProvider>
          <CartProvider>{children}</CartProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
