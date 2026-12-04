"use client";

import { useFormStatus } from "react-dom";

export function RecoverySubmit({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-[#a94720] px-6 py-3 font-semibold text-white transition hover:bg-[#b94f22] disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}
