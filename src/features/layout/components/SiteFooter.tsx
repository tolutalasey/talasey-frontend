import { cacheLife } from 'next/cache';
import Image from 'next/image';
import NextLink from 'next/link';
import { CookieSettingsButton } from '@/features/consent';
import { TrustpilotBadge } from '@/ui/TrustpilotBadge/TrustpilotBadge';
import { getNavigation, getSiteSettings } from '../loaders.server';
import { SOCIAL_NETWORKS } from '../social-networks';
import styles from './SiteChrome.module.css';

async function CurrentYear() {
  'use cache: remote';
  cacheLife('days');
  return new Date().getFullYear();
}

const networkOf = (url: string) =>
  SOCIAL_NETWORKS.find(({ host }) => url.includes(host)) ?? {
    name: new URL(url).hostname,
    path: null,
  };

const ABOUT =
  'Talasey is a leading independent supplier of ethically sourced, premium-grade landscaping solutions. As a trusted brand, we offer a comprehensive range of products and services and provide a network of reliable and dedicated supply chain partners.';

const telephone = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

// The designer's footer: aubergine across the screen, the logo, a line about Talasey and the
// social links on the left, the link columns and contact details on the right. The columns come
// from "Navigation" and the contact details from "Site settings" in /content.
export async function SiteFooter() {
  const [navigation, settings] = await Promise.all([getNavigation(), getSiteSettings()]);
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerAbout}>
          <Image
            className={styles.footerLogo}
            src="/images/brand/talasey-logo-on-dark.png"
            alt="Talasey"
            width={900}
            height={212}
          />
          <p className={styles.footerLine}>{ABOUT}</p>
          {settings.socialProfiles.length > 0 && (
            <nav aria-labelledby="follow-us">
              <h2 id="follow-us" className={styles.followHeading}>
                Follow Us On
              </h2>
              <ul className={styles.socials}>
                {settings.socialProfiles.map((url) => {
                  const network = networkOf(url);
                  return (
                    <li key={url}>
                      <a
                        href={url}
                        rel="noopener noreferrer"
                        target="_blank"
                        aria-label={network.name}
                      >
                        {network.path ? (
                          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                            <path d={network.path} fill="currentColor" />
                          </svg>
                        ) : (
                          network.name
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
          <TrustpilotBadge />
        </div>
        <div className={styles.footerColumns}>
          {navigation.footer.map((column) => (
            <nav key={column.heading} aria-label={column.heading}>
              <h2>{column.heading}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href + link.label}>
                    <NextLink href={link.href}>{link.label}</NextLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div>
            <h2>Contact Info</h2>
            {settings.address && <address>{settings.address.split('\n').join(', ')}</address>}
            <ul>
              <li>
                Phone: <a href={telephone(settings.contactPhone)}>{settings.contactPhone}</a>
              </li>
              {settings.contactEmail && (
                <li>
                  Email: <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>
                </li>
              )}
              {settings.openingHours && <li>{settings.openingHours}</li>}
            </ul>
          </div>
        </div>
      </div>
      <div className={styles.footerBase}>
        <div className={styles.footerLinks}>
          <CookieSettingsButton />
        </div>
        <p className={styles.footerSmall}>
          &copy; <CurrentYear /> Talasey Ltd. Prices include VAT.
        </p>
      </div>
    </footer>
  );
}
