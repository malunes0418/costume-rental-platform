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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { resolvePostLoginPath } from "../../lib/authRedirects";
import { ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth";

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
      toast.success("Welcome back.", { duration: 1800 });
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
      <p role="status" className="px-6 py-16 text-lg text-foreground">
        Signing you in
      </p>
    );
  }

  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-muted px-4 py-12">
      <div className="w-full max-w-[24rem] rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center space-y-2 text-center">
          <BrandLogo size="md" href="/" />
          <h1 className="pt-4 text-xl font-semibold tracking-tight text-foreground">Log in</h1>
          <p className="text-sm text-muted-foreground">Use the same account to rent or list costumes.</p>
        </div>

        {oauthError ? (
          <Alert variant="destructive" className="mt-6 border-destructive/40">
            <ExclamationTriangleIcon />
            <AlertTitle>Google sign-in failed</AlertTitle>
            <AlertDescription>{oauthError}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={onSubmit} className={cn("flex flex-col gap-4", oauthError ? "mt-4" : "mt-6")}>
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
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
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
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
                placeholder="Password"
                className="pr-12"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <p className="text-xs leading-snug text-muted-foreground">
              Password reset is not available yet. Use Google if this email is a Google account.
            </p>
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
            className="mt-1 h-10 w-full"
          >
            {isSubmitting ? (
              <>
                <Loader className="size-3.5 animate-spin" />
                Signing in...
              </>
            ) : (
              "Log in"
            )}
          </Button>
        </form>

        <div className="relative my-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">or</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <GoogleAuthLink
          id="google-login-btn"
          intent="login"
          label="Continue with Google"
          className="login-google-btn"
        />

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link href="/register" className="font-medium text-primary underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
