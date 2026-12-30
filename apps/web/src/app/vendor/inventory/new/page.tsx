import { ListingForm } from "@/components/shop/listing/ListingForm";
import { Stage } from "@/components/snap/Stage";
import { pageTitle } from "@/lib/pageTitle";

export const metadata = pageTitle("Add a costume", "shop");

export default function NewCostumePage() {
  return (
    <>
      <Stage
        tone="ink"
        title="Four quick snaps"
        lead="Your phone is fine. Hang it on a plain wall near a window, hold the phone upright, and get the whole costume in."
      />
      <main>
        <ListingForm />
      </main>
    </>
  );
}
