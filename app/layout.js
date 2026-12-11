import "./globals.css";
import activeClient from "@/lib/activeClient";

export const metadata = {
  title: `${activeClient.businessName} — Project Inquiry`,
  description: "Tell us about your remodeling project.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
