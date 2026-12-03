import { Suspense } from "react";
import type { Metadata } from "next";

import { createClient } from "@/lib/supabase/server";
import BankInterface from "@/bank/components/bank-interface";
import BankSkeleton from "@/bank/components/bank-interface/layout/bank-skeleton";

type PageParams = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { id } = await params;

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .schema("qbase")
      .from("banks")
      .select("title")
      .eq("id", id)
      .maybeSingle();

    return { title: data?.title?.trim() || "Untitled bank" };
  } catch {
    return { title: "Untitled bank" };
  }
}

async function BankPageContent({ params }: PageParams) {
  const { id } = await params;
  return <BankInterface bankId={id} />;
}

export default function Page({ params }: PageParams) {
  return (
    <Suspense fallback={<BankSkeleton />}>
      <BankPageContent params={params} />
    </Suspense>
  );
}
