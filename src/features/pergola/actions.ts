'use server';

import { shopAction } from '@/lib/problems/shop.server';
import { addBuildToBasket } from '@/features/checkout';
import type { BuildPart } from './rules';

export const addPergolaToBasket = shopAction(
  'Add pergola to basket',
  async (parts: BuildPart[]) => {
    return addBuildToBasket(parts);
  },
);
