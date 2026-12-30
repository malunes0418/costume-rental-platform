"use client";

import { useState } from "react";

import { DeliveryPanel } from "@/components/account/DeliveryPanel";
import { EmailsPanel } from "@/components/account/EmailsPanel";
import { PasswordPanel } from "@/components/account/PasswordPanel";
import { YouPanel } from "@/components/account/YouPanel";
import { LoginFirst } from "@/components/shell/LoginFirst";
import { KeptPanels } from "@/components/snap/KeptPanels";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { useAuth } from "@/lib/auth";

const SECTIONS = [
  { value: "you", label: "You" },
  { value: "delivery", label: "Delivery" },
  { value: "password", label: "Password" },
  { value: "emails", label: "Emails" }
] as const;

type Section = (typeof SECTIONS)[number]["value"];

export default function AccountSettingsPage() {
  const { user, isLoading } = useAuth();
  const [section, setSection] = useState<Section>("you");

  if (!user && !isLoading) return <LoginFirst title="Log in to change your details" next="/account/settings" />;

  return (
    <>
      <Stage title="Your details" />
      <main className="shell shell-narrow pb-16 pt-4">
        <Tabs label="Your details" options={SECTIONS} value={section} onChange={setSection} />
        <div className="pt-7">
          {!user ? (
            <div aria-busy="true" className="h-56 animate-pulse rounded-3xl bg-tile" />
          ) : (
            <KeptPanels
              key={user.id}
              value={section}
              panels={{
                you: <YouPanel user={user} />,
                delivery: <DeliveryPanel />,
                password: <PasswordPanel />,
                emails: <EmailsPanel email={user.email ?? "you"} />
              }}
            />
          )}
        </div>
      </main>
    </>
  );
}
