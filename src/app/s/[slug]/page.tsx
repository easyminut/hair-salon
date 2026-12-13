import { HomeClient } from "@/components/HomeClient";

export default async function SectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <HomeClient sectionSlug={slug} />;
}
