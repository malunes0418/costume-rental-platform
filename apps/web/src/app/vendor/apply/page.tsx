"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  CheckIcon,
  Cross2Icon,
  ExclamationTriangleIcon,
  FileTextIcon,
  UploadIcon,
} from "@radix-ui/react-icons";
import { toast } from "sonner";

import { Sparkle } from "@/components/brand/Sparkle";
import { VendorApplicationPreview } from "@/components/VendorApplicationPreview";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { applyForVendor, getVendorProfile, type VendorProfile } from "@/lib/vendor";

const AUDITION_CUES = [
  {
    step: "01",
    title: "Human review",
    copy: "A real person reads your boutique story and identity document before any storefront goes live.",
  },
  {
    step: "02",
    title: "Drafts while you wait",
    copy: "Shape private listings during review. Renters only see pieces you publish after approval.",
  },
  {
    step: "03",
    title: "Curated house",
    copy: "We optimize for trust and a well-shaped marketplace — not volume at any cost.",
  },
] as const;

function houseInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "YH";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function VendorApply() {
  const { user, refreshUser } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [businessName, setBusinessName] = useState("");
  const [bio, setBio] = useState("");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) {
      setProfileLoading(false);
      return;
    }

    async function fetchProfile() {
      try {
        const vendorProfile = await getVendorProfile();
        setProfile(vendorProfile);
        setBusinessName(vendorProfile.profile?.business_name || "");
        setBio(vendorProfile.profile?.bio || "");
      } catch {
        setProfile(null);
      } finally {
        setProfileLoading(false);
      }
    }

    void fetchProfile();
  }, [user]);

  const documentLabel = useMemo(() => {
    if (!documentFile) return "Drop a government ID or PDF";
    return documentFile.name;
  }, [documentFile]);

  const documentSize = useMemo(() => {
    if (!documentFile) return null;
    return `${(documentFile.size / 1024 / 1024).toFixed(2)} MB`;
  }, [documentFile]);

  const previewName = businessName.trim() || "Your house";
  const previewInitials = houseInitials(businessName);
  const previewBio = bio.trim() || "Your boutique story will appear here.";
  const isRejected = profile?.vendorStatus === "REJECTED";

  if (profileLoading) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <Skeleton className="h-[32rem] w-full rounded-2xl" />
          <Skeleton className="h-[28rem] w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (profile?.vendorStatus === "PENDING" || profile?.vendorStatus === "APPROVED") {
    return (
      <ReadOnlyApplication
        profile={profile}
        isApproved={profile.vendorStatus === "APPROVED"}
      />
    );
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setDocumentFile(file);
  }

  function handleClearFile(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDocumentFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!user) {
      toast.error("Please log in first.");
      return;
    }

    if (!documentFile) {
      toast.error("Please attach an ID document.");
      return;
    }

    setLoading(true);

    try {
      await applyForVendor({
        business_name: businessName.trim(),
        bio: bio.trim() || undefined,
        id_document: documentFile,
      });
      await refreshUser();
      toast.success("Application submitted for review.");
      router.push("/vendor");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit application.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-14 pt-8 sm:px-6">
      {isRejected && profile?.profile?.review_note ? (
        <div className="mb-8 max-w-3xl animate-fade-up rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-destructive">
            <ExclamationTriangleIcon className="size-3.5" />
            Review note
          </div>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{profile.profile.review_note}</p>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="animate-fade-up apply-form-stage relative overflow-hidden rounded-2xl p-6 sm:p-8">
          <Sparkle size="sm" className="absolute right-6 top-6 opacity-90" />

          <header className="max-w-xl space-y-4 pr-8">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">
              <Sparkle size="sm" animated={false} />
              Audition
            </p>
            <h1 className="font-display text-3xl font-semibold leading-[1.05] tracking-tight text-foreground md:text-4xl">
              Open a house
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
              Share your boutique and a real identity document. Listings stay private until we approve you.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="mt-8 space-y-7">
            <div className="space-y-2">
              <Label
                htmlFor="business-name"
                className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
              >
                House name
              </Label>
              <Input
                id="business-name"
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                placeholder="Studio Closet"
                required
                className="h-12 rounded-xl border-border bg-card/60 text-base text-foreground shadow-none focus-visible:border-primary/40 focus-visible:ring-0"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="business-bio"
                className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
              >
                Bio
              </Label>
              <textarea
                id="business-bio"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                rows={5}
                placeholder="We curate elegant Filipiniana and theatrical rentals for stage, screen, and special productions."
                className="w-full resize-y rounded-xl border border-border bg-card/60 px-4 py-3 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-primary/40"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="id-document"
                className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground"
              >
                Identity document
              </Label>
              <p className="text-sm text-muted-foreground">
                Upload a clear, government-issued ID. We accept JPG, PNG, or PDF.
              </p>
              <label
                htmlFor="id-document"
                data-filled={documentFile ? "true" : "false"}
                className="apply-upload-zone flex cursor-pointer flex-col gap-4 rounded-xl border border-dashed border-border bg-card/40 px-5 py-6"
              >
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-brand-coral-soft text-primary">
                    {documentFile ? <FileTextIcon className="size-4" /> : <UploadIcon className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{documentLabel}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {documentSize ?? "Image or PDF, up to 8MB. Used only for manual review."}
                    </p>
                  </div>
                  {documentFile ? (
                    <span className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                        <CheckIcon className="size-3.5" />
                      </span>
                      <button
                        type="button"
                        onClick={handleClearFile}
                        className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Remove identity document"
                      >
                        <Cross2Icon className="size-3.5" />
                      </button>
                    </span>
                  ) : null}
                </div>
              </label>
              <input
                id="id-document"
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            <div className="space-y-3 border-t border-primary/15 pt-6">
              <button
                type="submit"
                disabled={loading || !businessName.trim() || !documentFile}
                className="hover-snap flex h-12 w-full items-center justify-center rounded-md bg-primary text-xs font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? "Submitting for review…" : "Submit for review"}
              </button>
              <Link
                href="/"
                className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-border bg-card text-xs font-semibold uppercase tracking-widest text-foreground transition-colors hover:bg-muted"
              >
                Back to marketplace
              </Link>
            </div>
          </form>
        </section>

        <aside className="animate-fade-up-delay-1 space-y-8 rounded-2xl bg-muted/40 p-6 sm:p-8 lg:sticky lg:top-6 lg:self-start">
          <div className="space-y-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-foreground">
              What happens next
            </p>
            <ol className="space-y-4">
              {AUDITION_CUES.map((cue) => (
                <li key={cue.step} className="flex gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-display text-xs font-semibold text-primary-foreground">
                    {cue.step}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="font-display text-lg font-semibold text-foreground">{cue.title}</p>
                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{cue.copy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-4 border-t border-border pt-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-foreground">
              How your house will appear
            </p>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start gap-4">
                <div className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-ink">
                  <Sparkle
                    size="sm"
                    animated={false}
                    className="absolute -right-0.5 -top-0.5 text-brand-gold"
                  />
                  <span className="font-display text-xs font-semibold tracking-[0.14em] text-primary-foreground">
                    {previewInitials}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-lg font-semibold leading-tight text-foreground">
                      {previewName}
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-brand-gold-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-brand-ink">
                      <Sparkle size="sm" animated={false} />
                      Verified pending
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{previewBio}</p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ReadOnlyApplication({
  profile,
  isApproved,
}: {
  profile: VendorProfile;
  isApproved: boolean;
}) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-14 pt-8 sm:px-6">
      <Link
        href="/vendor"
        className="mb-6 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="size-3" />
        Back to vendor house
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="animate-fade-up space-y-4 rounded-2xl border border-border bg-muted/30 p-6 lg:sticky lg:top-6 lg:self-start">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">
            <Sparkle size="sm" animated={false} />
            Audition
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground">
            {isApproved ? "You're in the cast." : "Under review."}
          </h1>
          <p className="text-sm leading-7 text-muted-foreground">
            {isApproved
              ? "This page is read-only — your vendor house is approved. Publish your strongest pieces from inventory."
              : "This page is read-only while the team reviews the submission on file. Keep shaping private drafts."}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={isApproved ? "/vendor/inventory" : "/vendor"}
              className="hover-snap inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-xs font-semibold uppercase tracking-widest text-primary-foreground shadow-coral transition-colors hover:bg-primary/90"
            >
              {isApproved ? "Manage inventory" : "Go to overview"}
            </Link>
            {!isApproved ? (
              <Link
                href="/vendor/inventory"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-6 text-xs font-semibold uppercase tracking-widest text-foreground transition-colors hover:bg-muted"
              >
                Prepare drafts
              </Link>
            ) : null}
          </div>
        </aside>

        <section className="animate-fade-up-delay-1 rounded-2xl border border-border bg-card p-6 md:p-8">
          <VendorApplicationPreview profile={profile.profile} status={profile.vendorStatus} />
        </section>
      </div>
    </div>
  );
}
