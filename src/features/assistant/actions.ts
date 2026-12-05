'use server';

import { shopAction } from '@/lib/problems/shop.server';
import { addVariantToBag } from '@/features/checkout';

export const addToBagFromChat = shopAction(
  'Add to bag from chat',
  async (variantId: string, quantity: number) => {
    const result = await addVariantToBag(variantId, quantity);
    return { added: Boolean(result.added), message: result.message ?? null };
  },
);
