import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { CleaningReveal } from "@/components/sections/CleaningReveal";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SplitHeading } from "@/components/ui/SplitHeading";
import { formatStep } from "@/lib/utils";

const principles = [
  { title: "Care", text: "Every garment is handled as if it were our own." },
  { title: "Precision", text: "Clean lines, crisp collars and attention to the finishing details." },
  { title: "Freshness", text: "Returned clean, pressed and ready for what's next." },
] as const;

/**
 * "The SHOTS Difference": the brand's approach in editorial copy, an
 * interactive cleaning transformation (CleaningReveal: the cursor cleans a
 * stained shirt) framed by story and instruction columns, and three
 * principles. Navy with white contrast.
 */
export function BrandStorySection() {
  return (
    <section
      data-nav-tone="navy"
      aria-labelledby="difference-heading"
      className="relative overflow-hidden bg-brand-navy text-brand-white"
    >
      <ScrollReveal className="px-5 py-24 sm:px-8 lg:px-12 lg:py-36">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Eyebrow index="02" className="text-brand-soft-blue" >
              The Shots Difference
            </Eyebrow>
            <SplitHeading
              id="difference-heading"
              motion="reveal"
              lines={["Not just clean.", "Carefully crafted."]}
              lineClassNames={[undefined, "text-brand-soft-blue"]}
              className="mt-8 text-[clamp(2.6rem,9vw,7rem)] font-bold uppercase leading-[0.92] tracking-[-0.045em]"
            />
          </div>
          <div className="flex flex-col justify-end gap-6 text-base leading-relaxed text-brand-white/75 lg:col-span-4 lg:col-start-9 lg:text-lg">
            <p data-reveal>
              At Shots, laundry is a craft. Every garment is looked at, cleaned with care, finished with
              precision and returned fresh.
            </p>
            <p data-reveal data-reveal-delay="0.1">
              Because the clothes you wear every day deserve the same attention as the ones you save for
              special days.
            </p>
          </div>
        </div>

        {/* The transformation: story · interactive cleaning frame · how to interact.
            Desktop: three columns, frame centred with hairlines either side.
            Small screens: headline → frame → supporting copy and instructions. */}
        <div className="mt-20 grid gap-y-10 lg:mt-28 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-y-0">
          {/* Left — story (top) */}
          <div className="lg:col-start-1 lg:row-start-1 lg:pr-[clamp(1.5rem,3.5vw,4rem)]">
            <Eyebrow index="01" className="text-brand-soft-blue">
              The transformation
            </Eyebrow>
            <h3
              data-reveal
              className="mt-6 text-[clamp(2rem,6vw,2.75rem)] font-bold uppercase leading-[0.95] tracking-[-0.035em] lg:text-[clamp(1.75rem,2.6vw,3rem)]"
            >
              Every fibre,
              <br />
              <span className="text-brand-soft-blue">restored.</span>
            </h3>
          </div>

          {/* Centre — the interactive frame */}
          <div
            data-reveal
            className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-x lg:border-brand-white/10 lg:px-[clamp(1.5rem,3.5vw,4rem)] lg:pb-12"
          >
            <CleaningReveal className="mx-auto w-full max-w-[30rem] lg:w-[min(calc(min(76svh,50rem)*var(--frame-aspect)),36vw)] lg:max-w-none" />
          </div>

          {/* Left — supporting copy (bottom) */}
          <div className="mt-6 flex flex-col gap-8 lg:mt-0 lg:col-start-1 lg:row-start-2 lg:justify-end lg:pr-[clamp(1.5rem,3.5vw,4rem)] lg:pb-12">
            <p data-reveal className="max-w-[30ch] text-base leading-relaxed text-brand-white/75 lg:text-lg">
              Every fibre. Every detail. Care that makes a difference.
            </p>
            <p
              data-reveal
              data-reveal-delay="0.1"
              className="flex items-center gap-3 text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-brand-soft-blue"
            >
              <span aria-hidden className="h-px w-10 bg-brand-yellow" />
              Care in every thread
            </p>
          </div>

          {/* Right — the experience (top) */}
          <div className="lg:col-start-3 lg:row-start-1 lg:pl-[clamp(1.5rem,3.5vw,4rem)] lg:text-right">
            <Eyebrow index="02" className="text-brand-soft-blue lg:justify-end">
              Feel the difference
            </Eyebrow>
            <h3
              data-reveal
              data-reveal-delay="0.1"
              className="mt-6 text-[clamp(2rem,6vw,2.75rem)] font-bold uppercase leading-[0.95] tracking-[-0.035em] lg:text-[clamp(1.75rem,2.6vw,3rem)]"
            >
              From stained
              <br />
              <span className="text-brand-soft-blue">to spotless.</span>
            </h3>
            <p
              data-reveal
              data-reveal-delay="0.15"
              className="mt-6 max-w-[30ch] text-base leading-relaxed text-brand-white/75 lg:ml-auto lg:text-lg"
            >
              Experience the difference that professional care makes.
            </p>
          </div>

          {/* Right — how to interact (bottom); right padding keeps it clear of the floating contact buttons */}
          <div
            data-reveal
            data-reveal-delay="0.2"
            className="flex items-center gap-4 text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-brand-soft-blue lg:col-start-3 lg:row-start-2 lg:flex-row-reverse lg:items-end lg:self-end lg:pb-12 lg:pl-[clamp(1.5rem,3.5vw,4rem)] lg:pr-24"
          >
            <span aria-hidden className="relative block h-10 w-px overflow-hidden bg-brand-white/15">
              <span className="absolute left-0 top-0 block h-1/3 w-px bg-brand-yellow motion-safe:animate-[scroll-cue_2.2s_ease-in-out_infinite]" />
            </span>
            <span className="[@media(hover:none)]:hidden">Move to reveal</span>
            <span className="[@media(hover:hover)]:hidden">Swipe to reveal</span>
          </div>
        </div>

        {/* Principles */}
        <ol className="mt-20 grid border-t border-brand-white/10 lg:mt-28 lg:grid-cols-3">
          {principles.map((item, index) => (
            <li
              key={item.title}
              data-reveal
              data-reveal-delay={index * 0.1}
              className="border-b border-brand-white/10 py-8 lg:border-b-0 lg:border-r lg:px-8 lg:py-10 lg:first:pl-0 lg:last:border-r-0"
            >
              <p className="font-mono text-[0.66rem] tabular-nums text-brand-yellow">{formatStep(index + 1)}</p>
              <h3 className="mt-4 text-2xl font-semibold uppercase tracking-[-0.02em] lg:text-3xl">{item.title}</h3>
              <p className="mt-3 max-w-[32ch] text-sm leading-relaxed text-brand-white/65 lg:text-base">{item.text}</p>
            </li>
          ))}
        </ol>
      </ScrollReveal>
    </section>
  );
}
