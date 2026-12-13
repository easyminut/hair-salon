import { HomeClient } from "@/components/HomeClient";

export default async function ProPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HomeClient proId={id} />;
}
