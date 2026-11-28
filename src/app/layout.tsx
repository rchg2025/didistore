import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/context/CartContext';

export const metadata: Metadata = {
  title: 'DiDi Store - Tượng, Đất Nặn, Nước Uống, Nước Hoa & Đồ Ăn Vặt',
  description:
    'Cửa hàng đặt mua tượng thạch cao, đất sét nặn tự khô, nước uống trà sữa, nước hoa tinh dầu và đồ ăn vặt thơm ngon. Mua hàng nhanh chóng không cần đăng nhập.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-800 antialiased selection:bg-orange-500 selection:text-white">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
