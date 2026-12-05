import { Suspense } from "react";
import type { Metadata } from "next";

import BankProvider from "@/bank/provider/bank-provider";
import PrintView from "@/bank/components/bank-interface/print/print-view";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ folder?: string; answers?: string; print?: string }>;
};

export const metadata: Metadata = {
  title: "Print bank",
  robots: { index: false, follow: false },
};

async function PrintBankPageContent({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;

  return (
    <BankProvider bankId={id} isEdit={false} isPreview>
      <PrintView
        id={id}
        folderId={query.folder}
        answers={query.answers !== "0"}
        autoPrint={query.print === "1"}
      />
    </BankProvider>
  );
}

export default function PrintBankPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Preparing document…</p>}>
      <PrintBankPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
