import "./globals.css";
import Providers from "./providers";

export const metadata = {
  title: { default: "IntelliView", template: "%s | IntelliView" },
  description:
    "Practice real-world coding interviews with live editors, structured problems and AI-powered feedback.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
