import { resolveRequestAction } from "@/features/admin/orders";
import { inputCls } from "./ui";

export function RequestResolver({ requestId }: { requestId: string }) {
  return (
    <form action={resolveRequestAction} className="mt-2 flex flex-wrap items-center gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      <input name="resolutionNote" placeholder="Note to file (optional)" className={`${inputCls} min-w-40 flex-1`} aria-label="Resolution note" />
      <button name="decision" value="APPROVED" className="btn-primary min-h-10 px-3">Approve</button>
      <button name="decision" value="REJECTED" className="btn-secondary min-h-10 px-3">Reject</button>
    </form>
  );
}
