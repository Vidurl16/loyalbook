import { redirect } from "next/navigation";

// Visits now live on the Secret Shopper page alongside the entries.
export default function LegacyMysteryShoppersPage() {
  redirect("/dashboard/mystery-shopper");
}
