"use client";

import { useActionState } from "react";

import { revealNotesAction } from "./booking-actions";

/** Health notes stay hidden until staff deliberately reveal them; each reveal is audit-logged. */
export function NotesReveal({ entity, id }: { entity: "booking" | "lead"; id: string }) {
  const [state, action, pending] = useActionState(revealNotesAction, {} as { notes?: string | null });
  if (state.notes !== undefined) return <p className="whitespace-pre-wrap rounded-md bg-subtle p-3">{state.notes}</p>;
  return (
    <form action={action}>
      <input type="hidden" name="entity" value={entity} />
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className="min-h-12 font-semibold underline">
        Show notes (logged)
      </button>
    </form>
  );
}
