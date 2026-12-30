"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { GoogleAuthLink } from "@/components/auth/GoogleAuthLink";
import { SideHem, SnapHand, Sparkle, Swoosh } from "@/components/snap/art";
import { CostumePhoto } from "@/components/snap/CostumePhoto";
import { SnapLogo } from "@/components/snap/SnapHeader";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { resolvePostLoginPath } from "@/lib/authRedirects";
import { listCostumes, type Costume } from "@/lib/costumes";
import { rememberedForGoogle } from "@/lib/googleReturn";
import { mainPhoto, photoLook } from "@/lib/photo";
import { cn } from "@/lib/utils";

const COPY = {
  login: { heading: "Who are you this time?", submit: "Log in" },
  register: { heading: "Be someone else by Saturday.", submit: "Join SnapCos" }
} as const;

function friendlyError(error: unknown, joining: boolean) {
  const message = error instanceof ApiError ? error.message : "";
  if (/invalid credentials/i.test(message)) {
    return "That email and password don't match. If you joined with Google, use the Google button.";
  }
  if (joining && /already/i.test(message)) return "That email already has an account. Log in instead.";
  return message || "That didn't go through. Check your connection and try again.";
}

/** Two real costumes from the rack behind the greeting. */
function usePosters() {
  const [posters, setPosters] = useState<Costume[]>([]);
  useEffect(() => {
    let cancelled = false;
    listCostumes({ pageSize: 12 })
      .then(({ data }) => {
        if (cancelled) return;
        const framed = data.filter((costume) => photoLook(mainPhoto(costume) ?? {}).fit === "cover");
        setPosters((framed.length >= 2 ? framed : data).slice(0, 2));
      })
      .catch(() => {
        // The empty frames still read as photos.
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return posters;
}

export function SignInPage({ mode }: { mode: "login" | "register" }) {
  const joining = mode === "register";
  const router = useRouter();
  const params = useSearchParams();
  const { login, register, user, isLoading } = useAuth();
  const posters = usePosters();
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = params.get("next");
  const oauthError = params.get("oauthError");
  const nextQuery = next ? `?next=${encodeURIComponent(next)}` : "";
  const message = error ?? oauthError;

  useEffect(() => {
    if (!isLoading && user) router.replace(resolvePostLoginPath(user, next));
  }, [isLoading, user, router, next]);

  // Google only sends back the problem, so pick up where they were going from this tab.
  useEffect(() => {
    if (!oauthError || next) return;
    const waiting = rememberedForGoogle();
    if (waiting) router.replace(`/${mode}?${new URLSearchParams({ next: waiting, oauthError })}`);
  }, [oauthError, next, mode, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "");
    setBusy(true);
    setError(null);
    try {
      const email = read("email").trim();
      if (joining) await register(email, read("password"), read("name").trim() || undefined);
      else await login(email, read("password"));
      // The effect above moves on once the account is known.
    } catch (failure: unknown) {
      setError(friendlyError(failure, joining));
      setBusy(false);
    }
  }

  const tab = (label: string, href: string, on: boolean) => (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={cn("font-display pt-2 text-[25px] no-underline", on ? "text-ink" : "text-muted-foreground hover:text-ink")}
    >
      {label}
      <Swoosh className={on ? undefined : "invisible"} />
    </Link>
  );

  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-white lg:grid-cols-[minmax(0,1.38fr)_minmax(0,1fr)] lg:grid-rows-1">
      <header className="relative overflow-hidden bg-coral px-4 pb-6 pt-2 lg:overflow-visible lg:px-10 lg:pb-0 lg:pt-3">
        <SnapLogo />
        <h1
          aria-live="polite"
          className="m-0 mt-4 max-w-[7.4em] text-[clamp(44px,6.6vw,84px)] leading-[.94] max-lg:max-w-[5.6em] lg:mt-9"
        >
          {COPY[mode].heading}
        </h1>
        <SnapHand className="absolute -bottom-10 right-2 h-[230px] sm:right-16 lg:hidden" />
        <Sparkle className="absolute right-[118px] top-4 size-10 text-gold sm:right-[200px] lg:hidden" />
        <div aria-hidden="true" className="relative mt-11 hidden h-[443px] lg:block">
          <div className="absolute left-1.5 top-[34px] w-[250px] -rotate-[7deg] rounded-[14px] bg-white p-[9px]">
            <CostumePhoto photo={mainPhoto(posters[1])} alt="" eager className="rounded-md" />
          </div>
          <div className="absolute left-[212px] top-0 w-[272px] rotate-3 rounded-[14px] bg-white p-2.5">
            <CostumePhoto photo={mainPhoto(posters[0])} alt="" eager className="rounded-md" />
          </div>
          <SnapHand className="absolute left-[436px] top-24 h-[347px]" />
          <Sparkle className="absolute left-[500px] top-5 size-[62px] text-gold" />
        </div>
        <SideHem className="absolute -right-[67px] top-0 hidden h-full w-[70px] lg:block" />
      </header>
      <main className="px-4 pb-12 pt-6 sm:px-10 lg:pb-10 lg:pl-[126px] lg:pr-14 lg:pt-[104px]">
        <div className="mx-auto grid max-w-[420px] gap-[18px] lg:mx-0">
          <nav aria-label="Log in or join" className="flex gap-[30px]">
            {tab("Log in", `/login${nextQuery}`, !joining)}
            {tab("Join", `/register${nextQuery}`, joining)}
          </nav>
          <form onSubmit={submit} className="grid gap-[18px]">
            {joining ? (
              <Field label="What should shops call you?" htmlFor="name">
                <Input id="name" name="name" autoComplete="name" placeholder="Your name, if you like" />
              </Field>
            ) : null}
            <Field label="Email" htmlFor="email">
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                data-testid={joining ? "register-email" : "login-email"}
              />
            </Field>
            <Field label="Password" htmlFor="password" hint={joining ? "At least 8 characters." : undefined}>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={joining ? "new-password" : "current-password"}
                  required
                  minLength={joining ? 8 : undefined}
                  className="pr-[84px]"
                  data-testid={joining ? "register-password" : "login-password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="text-link absolute right-3 top-1.5 min-w-11 justify-center rounded-md outline-offset-0"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </Field>
            {message ? (
              <p role="alert" className="m-0 font-bold text-danger">
                {message}
              </p>
            ) : null}
            <Button
              type="submit"
              size="lg"
              disabled={busy}
              data-testid={joining ? "register-submit" : "login-submit"}
            >
              {busy ? "One second" : COPY[mode].submit}
            </Button>
          </form>
          <GoogleAuthLink intent={mode} label="Continue with Google" next={next} />
        </div>
      </main>
    </div>
  );
}
