import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Provider } from '@/src/components/ui/provider';
import { ApolloWrapper } from '@/src/lib/apollo-wrapper';

const pretendard = localFont({
  src: '../public/fonts/pretendard/PretendardVariable.woff2',
  weight: '45 920',
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: '글로우업리즈 CRM',
  description: '리드마그넷 CRM 운영 대시보드',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" suppressHydrationWarning className={pretendard.variable}>
      <body>
        <Provider>
          <ApolloWrapper>{children}</ApolloWrapper>
        </Provider>
      </body>
    </html>
  );
}
