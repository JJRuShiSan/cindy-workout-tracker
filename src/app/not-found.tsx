import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-4xl font-black">Not found</h1>
      <p className="text-neutral-400">That page doesn&apos;t exist.</p>
      <Link href="/" className={buttonClasses({ size: "lg" })}>
        Go home
      </Link>
    </main>
  );
}
