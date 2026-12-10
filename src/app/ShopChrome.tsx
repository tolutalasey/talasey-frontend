import { Suspense, type ReactNode } from 'react';
import { Assistant } from '@/features/assistant';
import { CurrentBag } from '@/features/checkout';
import { BagLink, SiteChrome } from '@/features/layout';
import { EditThisPage } from '@/features/live-preview';
import { Section } from '@/lib/problems/Section';
import { AppToasts } from '@/ui/Toast/app-toasts';
import { ShopErrorCatcher } from './ShopErrorCatcher';

// The shop's header and footer, with the bag count streamed in from the visitor's basket.
export function ShopChrome({ children }: { children: ReactNode }) {
  return (
    <SiteChrome
      bag={
        <Section area="shop" label="Bag count" fallback={<BagLink count={0} />}>
          <Suspense fallback={<BagLink count={0} />}>
            <CurrentBag />
          </Suspense>
        </Section>
      }
    >
      {children}
      <Section area="shop" label="Edit this page" hideWhenFailed>
        <EditThisPage />
      </Section>
      <Section area="shop" label="Site assistant" hideWhenFailed>
        <Assistant />
      </Section>
      <Section area="shop" label="Messages" hideWhenFailed>
        <AppToasts />
      </Section>
      <Section area="shop" label="Error catcher" hideWhenFailed>
        <ShopErrorCatcher />
      </Section>
    </SiteChrome>
  );
}
