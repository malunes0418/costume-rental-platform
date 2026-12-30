"use client";

import { useState } from "react";
import { toast } from "sonner";

import { TeamRow } from "@/components/admin/TeamRow";
import { Choices } from "@/components/snap/Choices";
import { NoteDialog } from "@/components/snap/NoteDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { adminCloseReport, adminCreateReport, type AdminReport, type ReportTarget } from "@/lib/admin";
import { useTeam } from "@/lib/TeamContext";
import { snapTime } from "@/lib/wearDate";

const TARGETS: { value: ReportTarget; label: string }[] = [
  { value: "COSTUME", label: "Costume" },
  { value: "USER", label: "Person" },
  { value: "REVIEW", label: "Rating" },
  { value: "OTHER", label: "Something else" }
];

type Closing = { status: "RESOLVED" | "DISMISSED"; takeDown: boolean };

export function ReportRow({ report, onDone }: { report: AdminReport; onDone: () => void }) {
  const { refresh } = useTeam();
  const [closing, setClosing] = useState<Closing | null>(null);
  const kind = TARGETS.find((target) => target.value === report.target_type)?.label ?? "Report";
  const about = report.target?.name ?? `${kind} ${report.target_id}`;
  const canTakeDown = report.target_type === "COSTUME" && report.target && report.target.status !== "HIDDEN";

  return (
    <>
      <TeamRow
        title={report.reason}
        label={{ label: "Report", tone: "act" }}
        actions={
          <>
            {canTakeDown ? (
              <Button variant="ink" onClick={() => setClosing({ status: "RESOLVED", takeDown: true })}>
                Take it down
              </Button>
            ) : null}
            <Button
              variant={canTakeDown ? "secondary" : "ink"}
              onClick={() => setClosing({ status: "RESOLVED", takeDown: false })}
            >
              It&apos;s sorted
            </Button>
            <Button variant="link" onClick={() => setClosing({ status: "DISMISSED", takeDown: false })}>
              Dismiss
            </Button>
          </>
        }
      >
        <p className="m-0">About {about}</p>
        {report.details ? <p className="m-0 whitespace-pre-line">{report.details}</p> : null}
        <p className="m-0 text-muted-foreground">
          {[report.reporter?.name, snapTime(report.created_at)].filter(Boolean).join(", ")}
        </p>
      </TeamRow>
      {closing ? (
        <NoteDialog
          title={closing.takeDown ? `Take down ${about}?` : closing.status === "RESOLVED" ? "Close this report?" : "Dismiss this report?"}
          description="Your note stays with the report, for the team."
          label="What did you find?"
          submit={closing.takeDown ? "Take it down" : closing.status === "RESOLVED" ? "Close it" : "Dismiss it"}
          optional
          onClose={() => setClosing(null)}
          onSubmit={async (note) => {
            await adminCloseReport(report.id, {
              status: closing.status,
              resolution_note: note || undefined,
              costume_status: closing.takeDown ? "HIDDEN" : undefined
            });
            toast(closing.takeDown ? `${about} is taken down.` : "Report closed.");
            refresh();
            onDone();
          }}
        />
      ) : null}
    </>
  );
}

/** For something a person told the team about in a chat or an email. */
export function NewReportDialog({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const { refresh } = useTeam();
  const [target, setTarget] = useState<ReportTarget>("COSTUME");
  const [number, setNumber] = useState("");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await adminCreateReport({
        target_type: target,
        target_id: Number(number),
        reason: reason.trim(),
        details: details.trim() || undefined
      });
      toast("Report saved.");
      refresh();
      onDone();
      onClose();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Write a report</DialogTitle>
          <DialogDescription>For something you heard about in a chat or an email.</DialogDescription>
        </DialogHeader>
        <Choices label="What about?" options={TARGETS} value={target} onChange={setTarget} />
        <Field label="Its number" htmlFor="report-number" hint="It's at the end of the page's address.">
          <Input id="report-number" inputMode="numeric" value={number} onChange={(event) => setNumber(event.target.value)} />
        </Field>
        <Field label="What's wrong?" htmlFor="report-reason">
          <Input id="report-reason" value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} />
        </Field>
        <Field label="Anything else?" htmlFor="report-details">
          <Textarea id="report-details" rows={3} value={details} onChange={(event) => setDetails(event.target.value)} />
        </Field>
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button size="lg" disabled={busy || !(Number(number) > 0) || !reason.trim()} onClick={send}>
          {busy ? "Saving" : "Save the report"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
