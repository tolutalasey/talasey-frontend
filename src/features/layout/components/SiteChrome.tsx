import { SkipLink } from '@/ui/SkipLink/SkipLink';
import type { ReactNode } from 'react';
import { ConsentManager, consentDefaultsScript, consentPromptScript } from '@/features/consent';
import { SiteFooter, SiteHeader } from '@/features/layout';
import { PalettePreview } from '@/features/palette-preview';
import { env } from '@/lib/env';
import { JsonLd } from '@/lib/JsonLd';
import { Section } from '@/lib/problems/Section';
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo';

// `bag` is the header's bag link; the app passes it in because it reads the basket.
export function SiteChrome({ children, bag }: { children: ReactNode; bag: ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: consentDefaultsScript + consentPromptScript }} />
      <SkipLink />
      <SiteHeader bag={bag} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />
      <Section area="shop" label="Cookie choices" hideWhenFailed>
        <ConsentManager secureCookie={env.APP_ENV !== 'development'} />
      </Section>
      <Section area="shop" label="Palette preview" hideWhenFailed>
        <PalettePreview />
      </Section>
    </>
  );
}
