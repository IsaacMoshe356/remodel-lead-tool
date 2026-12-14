import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import activeClient from "@/lib/activeClient";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata = {
  title: `${activeClient.businessName} — Project Inquiry`,
  description: "Tell us about your remodeling project.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={plusJakarta.variable}>{children}</body>
    </html>
  );
}
