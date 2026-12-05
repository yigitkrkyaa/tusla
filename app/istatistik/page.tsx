import type { Metadata } from "next";
import { StatsView } from "@/components/StatsView";

export const metadata: Metadata = {
  title: "İstatistikler",
  description: "Kişisel rekorların, WPM gelişimin ve en çok hata yaptığın harfler.",
  alternates: { canonical: "/istatistik" },
};

export default function StatsPage() {
  return <StatsView />;
}
