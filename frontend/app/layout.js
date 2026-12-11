import "./globals.css";
import AppProviders from "../components/app-providers";

export const metadata = {
  title: "NILIQ | Campus services",
  description: "Campus attendance and queue management.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
