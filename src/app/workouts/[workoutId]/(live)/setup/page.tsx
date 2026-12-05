import { redirect } from "next/navigation";

/** Camera setup is part of the start screen now. */
export default function SetupPage() {
  redirect("/start");
}
