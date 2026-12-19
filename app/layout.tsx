import { basePath } from "./base-path.mjs";
import "./globals.css";
import Kohaku from "./kohaku";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <base href={`${basePath}/`} />
        <link
          rel="manifest"
          href={`${basePath}/manifest.webmanifest`}
          crossOrigin="use-credentials"
        />
      </head>
      <body>
        <Kohaku />
        {children}
      </body>
    </html>
  );
}
