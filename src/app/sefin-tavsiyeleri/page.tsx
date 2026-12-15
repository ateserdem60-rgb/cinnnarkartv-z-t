import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { ChefPage } from "@/components/site/Chef";
import { getPublished } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#0c1712" };

export async function generateMetadata(): Promise<Metadata> {
  const c = await getPublished();
  return {
    title: `${c.chef.title} — ${c.general.brandName}`,
    description: c.chef.intro || `${c.general.brandName} şefinin önerdiği lezzetler.`,
  };
}

export default async function SefinTavsiyeleri() {
  const content = await getPublished();
  if (!content.chef.enabled || content.chef.items.every((i) => i.hidden)) notFound();
  return <ChefPage content={content} />;
}
