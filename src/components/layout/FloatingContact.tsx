"use client";

import { Mail, Phone } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { contactDetails, telHref, WHATSAPP_GREETING, whatsappHref } from "@/config/site";
import { cn } from "@/lib/utils";

interface ContactAction {
  key: string;
  /** Visible label (desktop tooltip) and accessible name. */
  label: string;
  href: string;
  icon: ReactNode;
  external?: boolean;
}

/**
 * Floating direct-contact buttons — WhatsApp, Call, Email — fixed to the
 * bottom-right corner on every page, built from `contactDetails`
 * (src/config/site.ts). Each button appears only when its detail is set.
 *
 * Steps aside when it would clash:
 * - while the footer is on screen (it lists the same contact links);
 * - inside the experience film on screens below 1024 px, where the frame
 *   spans the width and the buttons would cover the product (the navbar hides
 *   there for the same reason).
 *
 * Desktop: hovering or focusing a button slides out its label. One
 * rAF-throttled scroll/resize check; no React updates unless visibility flips.
 */
export function FloatingContact() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const small = window.matchMedia("(max-width: 1023px)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      // Visited pages stay in the DOM (hidden), so only consider visible elements.
      const footer = [...document.querySelectorAll("footer")].find((el) => el.offsetParent !== null);
      const footerInView = Boolean(footer && footer.getBoundingClientRect().top < vh - 24);
      const zone = [...document.querySelectorAll<HTMLElement>("[data-nav-immersive]")].find((el) => el.offsetParent !== null);
      const rect = zone?.getBoundingClientRect();
      const inFilm = Boolean(small.matches && rect && rect.top < vh * 0.5 && rect.bottom > vh * 0.5);
      setHidden(footerInView || inFilm);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  const { phone, mobile, whatsapp, email } = contactDetails;
  const actions: ContactAction[] = [];
  if (whatsapp) {
    actions.push({
      key: "whatsapp",
      label: mobile ? `WhatsApp ${mobile}` : "WhatsApp us",
      href: whatsappHref(whatsapp, WHATSAPP_GREETING),
      icon: <WhatsAppIcon className="size-[1.35rem]" />,
      external: true,
    });
  }
  if (phone) {
    actions.push({ key: "call", label: `Call ${phone}`, href: telHref(phone), icon: <Phone aria-hidden className="size-5" strokeWidth={1.75} /> });
  }
  if (email) {
    actions.push({ key: "email", label: `Email ${email}`, href: `mailto:${email}`, icon: <Mail aria-hidden className="size-5" strokeWidth={1.75} /> });
  }
  if (!actions.length) return null;

  return (
    <div
      inert={hidden}
      className={cn(
        "floating-contact-enter fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-30 transition-[opacity,translate] duration-500 ease-out sm:bottom-6 sm:right-6 lg:bottom-8 lg:right-8 motion-reduce:transition-none",
        hidden && "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <ul aria-label="Contact Shots Laundry" className="flex flex-col items-end gap-3">
        {actions.map((action) => (
          <li key={action.key}>
            <a
              href={action.href}
              aria-label={`${action.label}${action.external ? " (opens WhatsApp)" : ""}`}
              {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group relative flex size-12 items-center justify-center rounded-full border border-brand-white/20 bg-brand-navy text-brand-yellow shadow-[0_12px_30px_rgb(0_0_0/0.35)] transition-colors duration-300 hover:border-brand-yellow hover:bg-brand-yellow hover:text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-yellow motion-reduce:transition-none lg:size-14"
            >
              {action.icon}
              {/* Label (pointer devices): slides out to the left on hover / focus. */}
              <span
                aria-hidden
                className="pointer-events-none absolute right-full mr-3 hidden translate-x-2 whitespace-nowrap rounded-full bg-brand-navy px-4 py-2 text-[0.66rem] font-semibold uppercase tracking-[0.2em] text-brand-white opacity-0 shadow-[0_12px_30px_rgb(0_0_0/0.3)] ring-1 ring-brand-white/15 transition-[opacity,translate] duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none [@media(hover:hover)]:block"
              >
                {action.label}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
