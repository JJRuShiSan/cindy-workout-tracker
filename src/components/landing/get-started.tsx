import { ButtonLink, TextLink } from "@/components/button";
import { PillHeading } from "@/components/pill-heading";
import { GET_STARTED } from "./content";

export function GetStarted() {
  return (
    <section id="get-started" aria-labelledby="get-started-title" className="flex min-h-[100cqh] scroll-mt-0 flex-col justify-center bg-paper py-12">
      <PillHeading as="h2" id="get-started-title" tabIndex={-1}>
        Get started
      </PillHeading>
      <div className="px-6 pt-8 text-center">
        <p className="text-[17px] text-ink">{GET_STARTED.text}</p>
        <ButtonLink href="/signup" variant="primary" on="paper" className="mx-auto mt-6 max-w-sm">
          Create account
        </ButtonLink>
        <p className="mt-2 text-[15px] font-light text-muted">
          Have an account?{" "}
          <TextLink href="/login" on="paper">
            Sign in
          </TextLink>
        </p>
      </div>
    </section>
  );
}
