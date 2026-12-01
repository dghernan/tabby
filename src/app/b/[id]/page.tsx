import type { Metadata } from "next";
import { Suspense } from "react";
import { BillApp } from "./BillApp";

export const metadata: Metadata = {
  title: "tabby",
  // Bill links are private-ish: keep them out of search engines.
  robots: { index: false, follow: false },
};

// The shell prerenders; the bill id (a runtime param) streams in under Suspense.
export default function BillPage({ params }: PageProps<"/b/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="page">
          <p className="sub">loading…</p>
        </main>
      }
    >
      <Bill params={params} />
    </Suspense>
  );
}

async function Bill({ params }: { params: PageProps<"/b/[id]">["params"] }) {
  const { id } = await params;
  return <BillApp id={id} />;
}
