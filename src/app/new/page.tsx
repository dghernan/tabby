"use client";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { NameForm } from "@/components/NameForm";
import { Stepper } from "@/components/Stepper";
import { api, saveCreds } from "@/lib/client/session";
import type { CreateBillResponse } from "@/lib/types";

// Setup step 1 for a brand-new tabby.
export default function NewTabby() {
  const router = useRouter();
  return (
    <main className="page">
      <AppHeader />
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
