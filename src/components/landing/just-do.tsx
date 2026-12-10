import { JUST_DO } from "./content";

/** Second section (docs/design/landing-2-workout.png): the round, on `secondary`. */
export function JustDo() {
  return (
    <section aria-label="One round" className="flex flex-col bg-secondary px-3 pb-[91px] pt-[71px] text-primary">
      <p className="pr-[21px] text-right text-hero-sm uppercase">{JUST_DO.lead}</p>
      <ul className="mt-[82px] flex flex-col gap-[104px] whitespace-nowrap text-hero uppercase">
        {JUST_DO.moves.map((move) => (
          <li key={move}>{move}</li>
        ))}
      </ul>
      {/* "CindyScore" in accent on secondary is the design's choice (owner, 2026-12-10), though it's low contrast. */}
      <p className="ml-[5px] mt-[50px] max-w-[310px] text-body leading-[21px]">
        {JUST_DO.before}
        <span className="text-accent">{JUST_DO.brand}</span>
        {JUST_DO.after}
      </p>
    </section>
  );
}
