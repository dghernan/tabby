"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NameForm } from "@/components/NameForm";
import { Stepper } from "@/components/Stepper";
import { api, saveCreds, useSavedBillIds } from "@/lib/client/session";
import type { CreateBillResponse } from "@/lib/types";

// Setup step 1 for a brand-new tabby.
export default function NewTabby() {
  const router = useRouter();
  const saved = useSavedBillIds();
  const count = saved ? saved.split(",").length : 0;
  return (
    <main className="page">
      <div className="topbar">
        <span className="wm">tabby</span>
        {count > 0 && <Link href="/tabs" className="topbar-link">your tabs ({count})</Link>}
      </div>
      <Stepper step="name" />
      <h1>New tabby</h1>
      <NameForm
        submitLabel="next: upload receipt"
        onSubmit={async (v) => {
          const res = await api<CreateBillResponse>(null, "/api/bills", { json: v });
          saveCreds(res.id, { hostToken: res.hostToken, guestToken: res.guestToken, personId: res.personId });
          router.push(`/b/${res.id}`);
        }}
      />
    </main>
  );
}
