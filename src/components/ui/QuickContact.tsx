import { Mail, Phone } from "lucide-react";
import type { ReactNode } from "react";

import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { contactDetails, telHref, WHATSAPP_GREETING, whatsappHref } from "@/config/site";
import { cn } from "@/lib/utils";

interface ContactAction {
  key: string;
  label: string;
  /** Accessible name, including the number / address. */
  name: string;
  href: string;
  icon: ReactNode;
  external?: boolean;
}

/**
 * Direct contact buttons — WhatsApp, Call, Email — built from
 * `contactDetails` (src/config/site.ts), so they always match the verified
 * details. Each button appears only when its detail is configured.
 * Styled for navy surfaces: outlined pills with yellow icons that fill yellow
 * on hover (the page's filled yellow button stays the primary CTA).
 */
export function QuickContact({ className }: { className?: string }) {
  const { phone, mobile, whatsapp, email } = contactDetails;
  const actions: ContactAction[] = [];
  if (whatsapp) {
    actions.push({
      key: "whatsapp",
      label: "WhatsApp",
      name: `WhatsApp Shots Laundry${mobile ? ` on ${mobile}` : ""} (opens WhatsApp)`,
      href: whatsappHref(whatsapp, WHATSAPP_GREETING),
      icon: <WhatsAppIcon />,
      external: true,
    });
  }
  if (phone) {
    actions.push({ key: "call", label: "Call", name: `Call Shots Laundry on ${phone}`, href: telHref(phone), icon: <Phone aria-hidden className="size-4" strokeWidth={1.75} /> });
  }
  if (email) {
    actions.push({ key: "email", label: "Email", name: `Email Shots Laundry at ${email}`, href: `mailto:${email}`, icon: <Mail aria-hidden className="size-4" strokeWidth={1.75} /> });
  }
  if (!actions.length) return null;

  return (
    <ul aria-label="Contact Shots Laundry" className={cn("flex flex-wrap items-center gap-2", className)}>
      {actions.map((action) => (
        <li key={action.key}>
          <a
            href={action.href}
            aria-label={action.name}
            title={action.name}
            {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="group inline-flex min-h-11 items-center gap-2.5 rounded-full border border-brand-white/25 px-4 text-[0.66rem] font-semibold uppercase tracking-[0.2em] text-brand-white transition-colors duration-300 hover:border-brand-yellow hover:bg-brand-yellow hover:text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-yellow motion-reduce:transition-none"
          >
            <span className="text-brand-yellow transition-colors duration-300 group-hover:text-brand-navy motion-reduce:transition-none">
              {action.icon}
            </span>
            {action.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
