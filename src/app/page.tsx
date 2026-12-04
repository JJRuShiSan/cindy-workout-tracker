import Link from "next/link";
import { RoundPlan } from "@/components/round-plan";
import { buttonClasses } from "@/components/ui/button";
import { ROUND_REPS, TIME_CAP_SECONDS } from "@/lib/cindy";

export default function LandingPage() {
  const minutes = TIME_CAP_SECONDS / 60;
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-6 pb-10 pt-12">
      <p className="text-sm font-bold uppercase tracking-widest text-brand">CindyTracker</p>
      <h1 className="mt-3 text-5xl font-black leading-[1.05] tracking-tight">
        {minutes} minutes.
        <br />
        One tap per set.
      </h1>
      <p className="mt-4 text-lg text-neutral-300">
        Cindy is a {minutes}-minute AMRAP. Do as many rounds as possible of:
      </p>

      <RoundPlan className="mt-6" />

      <p className="mt-6 text-neutral-400">
        One round is {ROUND_REPS} reps. Your score is completed rounds + extra reps, like{" "}
        <span className="font-mono font-bold text-neutral-100">14+12</span>. Start the clock, tap the
        big button after every set, and CindyTracker does the counting.
      </p>

      <div className="mt-auto space-y-3 pt-10">
        <Link href="/start" className={buttonClasses({ size: "xl", className: "w-full" })}>
          Start Cindy
        </Link>
        <Link
          href="/login"
          className={buttonClasses({ variant: "ghost", size: "lg", className: "w-full" })}
        >
          I have an account
        </Link>
      </div>
    </main>
  );
}
