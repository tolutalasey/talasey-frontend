import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { ProductCard } from '../ProductCard/ProductCard';
import { Button } from './Button';

const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#8d8a86"/></svg>',
)}`;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section style={{ display: 'grid', gap: 12 }}>
      <h3 style={{ margin: 0, fontSize: 14, fontFamily: 'var(--font-body)' }}>{label}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        {children}
      </div>
    </section>
  );
}

function Gallery() {
  return (
    <div style={{ display: 'grid', gap: 32, maxWidth: 880 }}>
      <Row label="Button component">
        <Button>Add to basket</Button>
        <Button variant="secondary">Order a sample</Button>
        <Button variant="quiet">Clear filters</Button>
        <Button variant="danger">Remove</Button>
        <Button isPending>Adding…</Button>
        <Button isDisabled>Out of stock</Button>
      </Row>
      <Row label="Links styled as buttons">
        <a className="button" href="#shop">
          Shop the range
        </a>
        <a className="button-secondary" href="#brochure">
          Get a brochure
        </a>
      </Row>
      <div
        style={{
          display: 'grid',
          gap: 32,
          padding: 32,
          background: 'var(--color-brand950)',
          color: 'var(--color-stone)',
        }}
      >
        <Row label="On aubergine panels">
          <a className="button-on-dark" href="#visit">
            Book a showroom visit
          </a>
          <a className="button-outline-on-dark" href="#installer">
            Find an installer
          </a>
        </Row>
      </div>
      <Row label="Product card actions">
        <div style={{ width: 320 }}>
          <ProductCard
            href="#dusk-grey"
            name="Dusk grey porcelain paving"
            image={{ src: photo, alt: 'Dusk grey slabs', width: 800, height: 600 }}
            price="£89.99"
            priceNote="per pack of 4"
            actions={
              <>
                <a href="#dusk-grey">View product</a>
                <button type="button">Order sample</button>
                <button type="button">Share</button>
              </>
            }
          />
        </div>
      </Row>
    </div>
  );
}

const meta = {
  title: 'Actions/Button gallery',
  component: Gallery,
  parameters: { a11y: { test: 'off' } },
} satisfies Meta<typeof Gallery>;

export default meta;

export const AllButtons: StoryObj<typeof meta> = {};
