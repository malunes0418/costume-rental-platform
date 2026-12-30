import { NoteDialog } from "@/components/snap/NoteDialog";

type ProblemDialogProps = {
  title: string;
  onSubmit: (message: string) => Promise<void>;
  onClose: () => void;
};

/** Starts a dispute from either side. */
export function ProblemDialog(props: ProblemDialogProps) {
  return (
    <NoteDialog
      description="SnapCos compares the photos and hears both sides. The deposit stays put until we decide."
      label="What happened?"
      placeholder="What's wrong, and when you noticed"
      submit="Tell SnapCos"
      {...props}
    />
  );
}
