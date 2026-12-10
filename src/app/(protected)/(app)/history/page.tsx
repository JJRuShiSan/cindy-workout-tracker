import { redirect } from "next/navigation";

/** History now lives on Home. Old links and bookmarks land there. */
export default function HistoryPage() {
  redirect("/dashboard");
}
