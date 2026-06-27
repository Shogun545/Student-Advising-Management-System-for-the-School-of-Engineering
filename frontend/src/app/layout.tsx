// src/app/layout.tsx
import "./globals.css";
import type { Metadata } from "next";
import { Kanit } from "next/font/google";
import { AuthProvider } from "../contexts/AuthContext";
import { App as AntdApp, ConfigProvider } from "antd"; // เพิ่ม ConfigProvider

const fontKanit = Kanit({
  subsets: ["thai", "latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-kanit",
});

export const metadata: Metadata = {
  title: "ENGI Advisory",
  description: "SUT Advisory Appointment System",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className={fontKanit.variable}>
      {/* 1. เพิ่ม fontKanit.className ที่ body เพื่อให้ข้อความทั่วไปเปลี่ยนฟอนต์ */}
      <body className={`${fontKanit.className} antialiased h-screen w-screen`}>
        {/* 2. ใช้ ConfigProvider เพื่อบังคับให้ Component ของ Ant Design ใช้ฟอนต์ Kanit */}
        <ConfigProvider
          theme={{
            token: {
              fontFamily: `var(--font-kanit), sans-serif`,
              colorPrimary: "#F26522", // ตั้งค่าสีส้มหลักที่นี่ที่เดียวจบ
            },
          }}
        >
          <AntdApp>
            <div className="h-full w-full">
              <AuthProvider>
                {children}
              </AuthProvider>
            </div>
          </AntdApp>
        </ConfigProvider>
      </body>
    </html>
  );
}