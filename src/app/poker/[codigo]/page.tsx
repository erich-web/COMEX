import { Votar } from "./votar";

export const metadata = { title: "Planning poker das metas" };
export const dynamic = "force-dynamic";

export default async function PokerPage({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  return <Votar codigo={codigo.toLowerCase()} />;
}
