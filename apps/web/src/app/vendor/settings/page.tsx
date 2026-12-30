"use client";

import { useState } from "react";

import { ShopDeliveryPanel } from "@/components/shop/settings/DeliveryPanel";
import { PaidPanel } from "@/components/shop/settings/PaidPanel";
import { KeptPanels } from "@/components/snap/KeptPanels";
import { Stage } from "@/components/snap/Stage";
import { Tabs } from "@/components/snap/Tabs";
import { useShop } from "@/lib/ShopContext";

type Section = "paid" | "delivery";

export default function ShopSettingsPage() {
  const { profile } = useShop();
  const [section, setSection] = useState<Section>("paid");
  const noAccount = profile.blockingReasons.includes("PAYMENT_DETAILS_REQUIRED");

  return (
    <>
      <Stage
        tone="ink"
        title={noAccount ? "Where should the money go?" : "Your shop's settings"}
        lead={noAccount ? "Add an account, then you can list your costumes." : undefined}
      />
      <main className="shell shell-narrow pb-16 pt-4">
        <Tabs
          label="Settings"
          value={section}
          onChange={setSection}
          options={[
            { value: "paid", label: "Getting paid" },
            { value: "delivery", label: "Delivery" }
          ]}
        />
        <div className="pt-8">
          <KeptPanels value={section} panels={{ paid: <PaidPanel />, delivery: <ShopDeliveryPanel /> }} />
        </div>
      </main>
    </>
  );
}
