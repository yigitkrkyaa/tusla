import { InfoSection } from "@/components/InfoSection";
import { TypingTest } from "@/components/TypingTest";
import { APP_TAGLINE } from "@/lib/config";

export default function Home() {
  return (
    <>
      <h1 className="sr-only">{APP_TAGLINE}</h1>
      <TypingTest />
      <InfoSection />
    </>
  );
}
