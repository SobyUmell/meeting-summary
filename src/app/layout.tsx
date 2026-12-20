import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { QueryProvider } from "./providers/query-provider";
import "@fontsource-variable/onest";
import "./globals.css";

export const metadata: Metadata = {
  title: "Сводка — итоги встречи",
  description: "Решения и задачи из расшифровки встречи.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <QueryProvider>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster theme="light" />
        </QueryProvider>
      </body>
    </html>
  );
}
