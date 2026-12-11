import './ui/globals.css';
import { roboto } from './ui/fonts';
import { SessionProvider } from 'next-auth/react';


export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={roboto.className}>
        <SessionProvider
        >
          {children}

        </SessionProvider>
      </body>
    </html>
  );
}
