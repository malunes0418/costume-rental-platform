"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { LoadFailure } from "@/components/feedback/LoadFailure";
import { SnapHand, Sparkle } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { PhotoField } from "@/components/snap/PhotoField";
import { Stage } from "@/components/snap/Stage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { listCostumes, type Costume } from "@/lib/costumes";
import { mainPhoto } from "@/lib/photo";
import { applyForVendor, getVendorProfile, type VendorProfile } from "@/lib/vendor";

const NEXT = encodeURIComponent("/vendor/apply");

/** The shop card renters get, filled in while someone types. */
function Preview({ name, story, feeRate }: { name: string; story: string; feeRate?: number }) {
  const [samples, setSamples] = useState<Costume[]>([]);

  useEffect(() => {
    let cancelled = false;
    listCostumes({ page: 1, pageSize: 3 })
      .then((page) => {
        if (!cancelled) setSamples(page.data.slice(0, 3));
      })
      .catch(() => {
        // The card still works without photos.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <aside>
      <h2 className="m-0 mb-3.5 text-[27px]">How renters will see you</h2>
      <div className="grid gap-4 rounded-3xl bg-ink p-5 text-white">
        <div aria-hidden="true" className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((index) => (
            <CostumePhoto key={index} photo={mainPhoto(samples[index] ?? null)} alt="" className="bg-ink-soft" />
          ))}
        </div>
        <div>
          <p className="font-display m-0 break-words text-[30px] leading-[1.05]">{name.trim() || "Your shop"}</p>
          <p className="m-0 mt-2 break-words text-on-ink">{story.trim() || "What you rent out goes here."}</p>
        </div>
      </div>
      <p className="m-0 mt-3.5 text-[15px] text-muted-foreground">
        {feeRate === undefined ? "" : `SnapCos keeps ${Math.round(feeRate * 1000) / 10}% of each finished rental. `}
        Sample costumes shown.
      </p>
    </aside>
  );
}

function ApplyForm({ profile, onSent }: { profile: VendorProfile | null; onSent: () => Promise<void> }) {
  const [name, setName] = useState(profile?.profile?.business_name ?? "");
  const [story, setStory] = useState(profile?.profile?.bio ?? "");
  const [document, setDocument] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!document) {
      setError("Add a photo of your ID.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await applyForVendor({ business_name: name.trim(), bio: story.trim() || undefined, id_document: document });
      await onSent();
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "That didn't send. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
      <form onSubmit={submit} className="grid content-start gap-5">
        {profile?.profile?.review_note ? (
          <div className="rounded-3xl bg-cream px-6 py-5">
            <h2 className="m-0 text-[23px]">What to fix</h2>
            <p className="m-0 mt-1.5">{profile.profile.review_note}</p>
          </div>
        ) : null}
        <Field label="Shop name" htmlFor="shop-name">
          <Input id="shop-name" value={name} required maxLength={120} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="What do you rent out?" htmlFor="shop-story">
          <Textarea
            id="shop-story"
            value={story}
            rows={4}
            placeholder="Comic heroes, mostly. Everything is washed and checked after each rental."
            onChange={(event) => setStory(event.target.value)}
          />
        </Field>
        <div>
          <p className="m-0 mb-[7px] font-bold">A government ID</p>
          <div className="grid gap-3 rounded-[20px] bg-cream p-5">
            <div className="flex items-center gap-3.5">
              <Sparkle className="size-9 shrink-0 text-gold" />
              <p className="m-0">
                <strong className="block">Add a photo of your ID</strong>
                Only our review team sees it. JPG, PNG or PDF.
              </p>
            </div>
            <PhotoField
              file={document}
              onChange={(file) => {
                setDocument(file);
                setError(null);
              }}
              prompt="Choose a photo"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              testId="vendor-id-input"
            />
          </div>
        </div>
        {error ? (
          <p role="alert" className="m-0 font-bold text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="ink" size="lg" disabled={busy || !name.trim()}>
          {busy ? "Sending" : "Send it for review"}
        </Button>
        <p className="m-0 text-muted-foreground">A person reads every application. You can add costumes while you wait.</p>
      </form>
      <Preview name={name} story={story} feeRate={profile?.fee_rate} />
    </div>
  );
}

function Sent({ profile }: { profile: VendorProfile }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
      <div className="grid content-start gap-5">
        <h2 className="m-0 text-[32px]">What you sent us</h2>
        <dl className="m-0 grid gap-4">
          <div>
            <dt className="font-bold">Shop name</dt>
            <dd className="m-0">{profile.profile?.business_name}</dd>
          </div>
          {profile.profile?.bio ? (
            <div>
              <dt className="font-bold">What you rent out</dt>
              <dd className="m-0 max-w-[42em]">{profile.profile.bio}</dd>
            </div>
          ) : null}
          <div>
            <dt className="font-bold">A government ID</dt>
            <dd className="m-0">{profile.profile?.id_document_url ? "We have it." : "Nothing on file."}</dd>
          </div>
        </dl>
      </div>
      <Preview name={profile.profile?.business_name ?? ""} story={profile.profile?.bio ?? ""} feeRate={profile.fee_rate} />
    </div>
  );
}

const SHOP_LINK = { PENDING: "Get your costumes ready", APPROVED: "Go to your shop" } as const;

export default function OpenShopPage() {
  const { user, isLoading, refreshUser } = useAuth();
  const router = useRouter();
  const [loaded, setLoaded] = useState<{ userId: number; profile: VendorProfile | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    getVendorProfile()
      .then((profile) => {
        if (!cancelled) setLoaded({ userId, profile });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ userId, profile: null });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  const current = loaded && loaded.userId === userId ? loaded : null;
  const status = current?.profile?.vendorStatus;
  const sent = status === "PENDING" || status === "APPROVED";
  const title =
    status === "PENDING"
      ? "We're checking your shop"
      : status === "APPROVED"
        ? "Your shop is open"
        : status === "REJECTED"
          ? "Almost. One more try"
          : "Your closet has a second life";

  return (
    <>
      <Stage
        title={title}
        lead={
          sent
            ? undefined
            : status === "REJECTED"
              ? "Fix what our team asked for and send it again."
              : "Rent out the costumes you've already made or bought. You set the price, and you say yes to every booking."
        }
        aside={<SnapHand className="-mb-10 hidden h-72 text-ink sm:block" />}
      >
        {sent ? (
          <Link href={status === "PENDING" ? "/vendor/inventory" : "/vendor"} className={buttonVariants({ variant: "ink", size: "lg" })}>
            {SHOP_LINK[status]}
          </Link>
        ) : null}
        {!user && !isLoading ? (
          <>
            <Link href={`/register?next=${NEXT}`} className={buttonVariants({ variant: "ink", size: "lg" })}>
              Join and open a shop
            </Link>
            <Link href={`/login?next=${NEXT}`} className={buttonVariants({ variant: "paper", size: "lg" })}>
              Log in
            </Link>
          </>
        ) : null}
      </Stage>
      <main className="shell shell-narrow pb-16 pt-6">
        {!user && !isLoading ? (
          <div className="max-w-[400px]">
            <Preview name="" story="" />
          </div>
        ) : !current ? (
          <div aria-busy="true" className="h-96 animate-pulse rounded-3xl bg-tile" />
        ) : !current.profile ? (
          <LoadFailure
            message="We couldn't load your application."
            onRetry={() => {
              setLoaded(null);
              setAttempt((count) => count + 1);
            }}
          />
        ) : sent ? (
          <Sent profile={current.profile} />
        ) : (
          <ApplyForm
            key={userId}
            profile={current.profile}
            onSent={async () => {
              await refreshUser();
              router.push("/vendor");
            }}
          />
        )}
      </main>
    </>
  );
}
