import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="ru">
      <Head>
        {/* Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />


        <link rel="apple-touch-icon" sizes="180x180" href="/logo-worldarena-games.png" />
        <link rel="manifest" href="/manifest.json" />

        {/* Theme color */}
        <meta name="theme-color" content="#6366f1" />
        <meta name="msapplication-TileColor" content="#6366f1" />

        {/* Preconnect to external domains */}
        <link rel="preconnect" href="https://flagcdn.com" />
        <link rel="preconnect" href="https://restcountries.com" />

        {/* DNS prefetch */}
        <link rel="dns-prefetch" href="https://flagcdn.com" />
        <link rel="dns-prefetch" href="https://restcountries.com" />
      </Head>
      <body>
        <Main />
        <NextScript />
        <script src="/worldarena-app-banner.v1.js?v=20261107" defer />
      </body>
    </Html>
  )
}
