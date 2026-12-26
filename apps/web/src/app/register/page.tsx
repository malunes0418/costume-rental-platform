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
import { getDefaultPostLoginPath } from "../../lib/authRedirects";
import { ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("oauthError");
    if (!error) return;

    setOauthError(error);
    params.delete("oauthError");
    const query = params.toString();
    router.replace(query ? `/register?${query}` : "/register");
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const authUser = await register(email.trim(), password, name.trim() || undefined);
      toast.success("Account created — welcome to SnapCos.");
      router.replace(getDefaultPostLoginPath(authUser));
    } catch (e: unknown) {
      const message = e instanceof ApiError ? e.message : "Registration failed";
      setFormError(
        /already/i.test(message)
          ? `${message} Use Log in if this email is already registered, or continue with Google.`
          : message
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-muted px-4 py-12">
      <div className="w-full max-w-[24rem] rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center space-y-2 text-center">
          <BrandLogo size="md" href="/" />
          <h1 className="pt-4 text-xl font-semibold tracking-tight text-foreground">Create an account</h1>
          <p className="text-sm text-muted-foreground">One account for renting and listing costumes.</p>
        </div>

        {oauthError ? (
          <Alert variant="destructive" className="mt-6 border-destructive/40">
            <ExclamationTriangleIcon />
            <AlertTitle>Google sign-in failed</AlertTitle>
            <AlertDescription>{oauthError}</AlertDescription>
          </Alert>
        ) : null}

        <GoogleAuthLink
          id="google-register-btn"
          intent="register"
          label="Continue with Google"
          className={cn("login-google-btn", oauthError ? "mt-4" : "mt-6")}
        />

        <div className="relative my-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">or email</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="space-y-2">
            <Label htmlFor="register-name">
              Full name <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="register-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              type="text"
              autoComplete="name"
              placeholder="Your name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="register-email">Email</Label>
            <Input
              id="register-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="register-password">Password</Label>
            <div className="relative">
              <Input
                id="register-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                placeholder="At least 8 characters"
                minLength={8}
                aria-invalid={formError ? true : undefined}
                aria-describedby="register-password-hint"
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
            <p id="register-password-hint" className="text-xs leading-relaxed text-muted-foreground">
              Use at least 8 characters.
            </p>
            {formError ? (
              <Alert variant="destructive" className="border-destructive/40">
                <ExclamationTriangleIcon />
                <AlertTitle>Could not create the account</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}
          </div>

          <Button
            id="register-submit-btn"
            type="submit"
            disabled={isSubmitting || !email.trim() || !password.trim()}
            className="mt-1 h-10 w-full"
          >
            {isSubmitting ? (
              <>
                <Loader className="size-3.5 animate-spin" />
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary underline underline-offset-4">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
