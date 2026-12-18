"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ExclamationTriangleIcon,
  EyeClosedIcon as EyeOff,
  EyeOpenIcon as Eye,
  UpdateIcon as Loader,
} from "@radix-ui/react-icons";

import { GoogleAuthLink } from "@/components/auth/GoogleAuthLink";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Sparkle } from "@/components/brand/Sparkle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { resolvePostLoginPath } from "../../lib/authRedirects";
import { ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth";

const BACKSTAGE_PERKS = [
  { label: "Saved costumes", detail: "Wishlist and favorites, synced across devices" },
  { label: "Pay by house", detail: "Upcoming rentals, receipts, and delivery details" },
  { label: "Vendor tools", detail: "List looks and manage your house from the same account" },
] as const;

export default function LoginPage() {
  const { login, user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const [next, setNext] = useState("/");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNext(params.get("next") || "/");

    const error = params.get("oauthError");
    if (!error) return;

    setOauthError(error);
    params.delete("oauthError");
    const query = params.toString();
    router.replace(query ? `/login?${query}` : "/login");
  }, [router]);

  useEffect(() => {
    if (isAuthLoading || !user) return;
    const params = new URLSearchParams(window.location.search);
    router.replace(resolvePostLoginPath(user, params.get("next")));
  }, [isAuthLoading, router, user]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const authUser = await login(email.trim(), password);
      toast.success("Welcome back.");
      await new Promise((resolve) => setTimeout(resolve, 400));
      router.replace(resolvePostLoginPath(authUser, next));
    } catch (e: unknown) {
      const message = e instanceof ApiError ? e.message : "Login failed";
      setFormError(
        /invalid credentials/i.test(message)
          ? "That email and password did not match. Check both, or continue with Google if this address uses Google."
          : message
      );
      setIsSubmitting(false);
    }
  }

  if (isAuthLoading || user) {
    return (
      <p role="status" className="px-6 py-16 font-display text-2xl text-foreground">
        Opening your house
      </p>
    );
  }

  return (
    <div className="login-stage-shell flex flex-1 flex-col overflow-hidden">
      <div className="hero-curtain hero-curtain-left opacity-50" aria-hidden="true" />
      <div className="hero-curtain hero-curtain-right opacity-50" aria-hidden="true" />
      <div className="login-stage-spotlight" aria-hidden="true" />
      <div className="hero-spotlight-sweep opacity-20" aria-hidden="true" />

      <div className="relative z-10 flex flex-1 flex-col lg:flex-row">
        <aside className="login-backstage" aria-label="Welcome">
          <div className="login-backstage-curtain login-backstage-curtain--left" aria-hidden="true" />

          <div className="login-backstage-content">
            <h2 className="font-display text-[clamp(2.25rem,4vw,3.25rem)] font-semibold leading-[1.05] tracking-tight text-foreground">
              Snap into
              <br />
              <span className="hero-character-word inline-block text-primary">character.</span>
            </h2>

            <div className="mt-10 flex items-center gap-3" aria-hidden="true">
              <div className="h-px flex-1 bg-accent/50" />
              <Sparkle size="sm" className="text-accent" animated={false} />
              <div className="h-px flex-1 bg-accent/50" />
            </div>

            <ul className="mt-6 space-y-4">
              {BACKSTAGE_PERKS.map((perk) => (
                <li key={perk.label}>
                  <p className="text-sm font-semibold text-foreground">{perk.label}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{perk.detail}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="login-backstage-footer">
            <BrandLogo size="sm" href="/" />
            <span>© {new Date().getFullYear()} SnapCos</span>
          </div>
        </aside>

        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 lg:py-14">
          <div className="w-full max-w-[26rem]">
            <div className="login-ticket-panel animate-fade-up">
              <div
                className="costume-ticket-notch costume-ticket-notch--left hidden sm:block"
                aria-hidden="true"
              />
              <div
                className="costume-ticket-notch costume-ticket-notch--right hidden sm:block"
                aria-hidden="true"
              />

              <div className="space-y-2 text-center lg:text-left">
                <BrandLogo size="sm" href="/" className="mx-auto lg:mx-0" />
                <p className="costume-act-label mt-5">BACKSTAGE</p>
                <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
                  Log in
                </h1>
                <p className="text-sm text-muted-foreground">
                  One account for renting and listing.
                </p>
              </div>

              {oauthError ? (
                <Alert variant="destructive" className="mt-6 border-destructive/40">
                  <ExclamationTriangleIcon />
                  <AlertTitle>Google sign-in failed</AlertTitle>
                  <AlertDescription>{oauthError}</AlertDescription>
                </Alert>
              ) : null}

              <form onSubmit={onSubmit} className={cn("flex flex-col gap-5", oauthError ? "mt-4" : "mt-6 lg:mt-8")}>
                <div className="space-y-2">
                  <Label
                    htmlFor="login-email"
                    className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground"
                  >
                    Email
                  </Label>
                  <Input
                    id="login-email"
                    data-testid="login-email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFormError(null);
                    }}
                    aria-invalid={formError ? true : undefined}
                    aria-describedby={formError ? "login-form-error" : undefined}
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                    className="login-field text-base text-foreground placeholder:text-muted-foreground/50"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <Label
                      htmlFor="login-password"
                      className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground"
                    >
                      Password
                    </Label>
                    <p className="max-w-[22ch] text-right text-xs leading-snug text-muted-foreground">
                      No reset yet. Use Google below if this email is a Google account.
                    </p>
                  </div>
                  <div className="relative">
                    <Input
                      id="login-password"
                      data-testid="login-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setFormError(null);
                      }}
                      aria-invalid={formError ? true : undefined}
                      aria-describedby={formError ? "login-form-error" : undefined}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      placeholder="········"
                      className="login-field pr-14 text-base text-foreground placeholder:text-muted-foreground/50"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {formError ? (
                    <Alert id="login-form-error" variant="destructive" className="border-destructive/40">
                      <ExclamationTriangleIcon />
                      <AlertTitle>Could not log in</AlertTitle>
                      <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                  ) : null}
                </div>

                <Button
                  id="login-submit-btn"
                  data-testid="login-submit"
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 h-12 w-full rounded-xl text-xs font-semibold uppercase tracking-[0.18em] shadow-coral shadow-coral-hover hover-snap"
                >
                  {isSubmitting ? (
                    <>
                      <Loader className="size-3.5 animate-spin" />
                      Entering...
                    </>
                  ) : (
                    "Enter the house"
                  )}
                </Button>
              </form>

              <div className="relative my-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  or
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <GoogleAuthLink
                id="google-login-btn"
                intent="login"
                label="Continue with Google"
                className="login-google-btn"
              />

              <p className="mt-7 text-center text-xs text-muted-foreground">
                <Link
                  href="/register"
                  className="font-semibold text-primary underline underline-offset-4 transition-opacity hover:opacity-70"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </main>
      </div>

      <div className="hero-stage-line" aria-hidden="true" />
      <div className="hero-stage-glow opacity-60" aria-hidden="true" />
    </div>
  );
}
