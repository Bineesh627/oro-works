"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { EmptyState, FormMessage } from "@/components/admin/ui";
import {
  deleteEnquiry,
  updateEnquiryStatus,
} from "@/features/enquiries/actions";
import { ENQUIRY_STATUSES } from "@/lib/validations/enquiry";
import type { AdminEnquiry } from "@/features/admin/queries";

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function StatusSelect({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span>
      <label htmlFor={`status-${id}`} className="sr-only">
        Status
      </label>
      <select
        id={`status-${id}`}
        value={status}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            setError(null);
            const r = await updateEnquiryStatus(id, e.target.value);
            if (!r.ok) return setError(r.error);
            router.refresh();
          })
        }
        className="border-line bg-midnight min-h-9 rounded-full border px-3 text-xs capitalize"
      >
        {ENQUIRY_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <FormMessage error={error} />
    </span>
  );
}

export function EnquiryList({ enquiries }: { enquiries: AdminEnquiry[] }) {
  if (enquiries.length === 0) {
    return (
      <EmptyState>
        No enquiries yet. Submissions from the contact form will appear here.
      </EmptyState>
    );
  }
  return (
    <ul className="space-y-4">
      {enquiries.map((e) => (
        <li key={e.id} className="border-line bg-card rounded-2xl border p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-medium">
                {e.name}{" "}
                <span className="text-ink-soft font-normal">
                  · {e.businessName}
                </span>
              </p>
              <p className="text-ink-soft text-xs">
                {dateFmt.format(new Date(e.createdAt))} (IST)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusSelect id={e.id} status={e.status} />
              <ActionButton
                danger
                confirmTitle="Delete enquiry?"
                confirm={`Delete the enquiry from ${e.name}?`}
                action={() => deleteEnquiry(e.id)}
              >
                Delete
              </ActionButton>
            </div>
          </div>
          <dl className="text-ink-soft mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div>
              <dt className="inline">Email: </dt>
              <dd className="inline">
                <a className="text-cyan" href={`mailto:${e.email}`}>
                  {e.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="inline">Phone: </dt>
              <dd className="inline">
                <a
                  className="text-cyan"
                  href={`tel:${e.phone.replace(/[^\d+]/g, "")}`}
                >
                  {e.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="inline">Service: </dt>
              <dd className="inline">{e.service}</dd>
            </div>
            {e.budgetRange && (
              <div>
                <dt className="inline">Budget: </dt>
                <dd className="inline">{e.budgetRange}</dd>
              </div>
            )}
          </dl>
          <p className="mt-3 text-sm whitespace-pre-wrap">{e.message}</p>
        </li>
      ))}
    </ul>
  );
}
