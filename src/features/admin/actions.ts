'use server';

import { revalidatePath, updateTag } from 'next/cache';
import {
  done,
  failed,
  type FormResult,
  lines,
  pence,
  refused,
  saved,
  staffAction,
  staffApi,
  staffStep,
  text,
  whole,
} from '@/features/staff';
import { cacheTags } from '@/lib/cache-tags';
import { newProductFromForm, newProductProblems } from './product-form';
import { savedText, storeProduct } from './product-store.server';
import { promotionFromForm } from './promotion-form';

const messageOf = (error: unknown) =>
  (error as { message?: unknown } | undefined)?.message instanceof Array
    ? (error as { message: string[] }).message.join('\n')
    : String(
        (error as { message?: unknown } | undefined)?.message ?? 'That did not work. Try again.',
      );

const id = (form: FormData) => text(form, 'id') ?? '';

// Made to measure (2) is set by the pricing page when the price formula is saved, so a new
// product chosen as one goes there next.
export const createProduct = staffAction(
  'Create product',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const problems = newProductProblems(form);
    if (problems.length > 0) return refused(problems);
    const api = await staffApi();
    const { data, error } = await api.POST('/admin/products', {
      body: { title: text(form, 'title') ?? '' },
    });
    if (!data) return refused(messageOf(error), { title: messageOf(error) });
    const path = { params: { path: { id: data.id } } };
    const madeToMeasure = text(form, 'pageType') === '2';
    const { input } = newProductFromForm(data, form);
    const filled = await api.PUT('/admin/products/{id}', {
      ...path,
      body: madeToMeasure ? { ...input, pageType: null } : input,
    });
    if (filled.error) {
      await api.DELETE('/admin/products/{id}', path);
      return refused(messageOf(filled.error));
    }
    const page = `/admin/products/${data.id}/`;
    return madeToMeasure
      ? saved(
          'Product created. Set its sizes and price formula to make it Made to measure.',
          ['/admin/products/'],
          `${page}pricing/`,
        )
      : saved('Product created. It stays hidden until you show it.', ['/admin/products/'], page);
  },
);

export const saveProduct = staffAction(
  'Save product',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const stored = await storeProduct(form);
    return stored.ok ? saved(savedText(stored.input)) : refused(stored.problems, stored.fields);
  },
);

export const deleteProduct = staffAction(
  'Delete product',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const productId = id(form);
    if (form.get('confirm') !== 'on') return refused('Confirm the delete first');
    const api = await staffApi();
    const { error } = await api.DELETE('/admin/products/{id}', {
      params: { path: { id: productId } },
    });
    if (error) return refused(messageOf(error));
    return saved(
      'Product deleted. You can bring it back from the change log.',
      ['/admin/products/'],
      '/admin/products/',
    );
  },
);

// The products list's delete, which goes back to the list with what happened.
export const deleteProductRow = staffStep('Delete product row', async (form: FormData) => {
  const result = await deleteProduct(null, form);
  if (result.ok) done('/admin/products/', result.message);
  failed('/admin/products/', result.problems.join('\n'));
});

const coloursFrom = (form: FormData) =>
  lines(text(form, 'colours')).map((line) => {
    const [name = '', hex = ''] = line.split(',').map((part) => part.trim());
    const existing = text(form, `colourId:${name.toLowerCase()}`);
    return { name, hex, photoUrl: null, ...(existing && { id: existing }) };
  });

export const saveColourSet = staffStep('Save colour set', async (form: FormData) => {
  const setId = text(form, 'id');
  const body = { name: text(form, 'name') ?? '', colours: coloursFrom(form) };
  const api = await staffApi();
  const result = setId
    ? await api.PUT('/admin/colour-sets/{id}', { params: { path: { id: setId } }, body })
    : await api.POST('/admin/colour-sets', { body });
  const page = setId ? `/admin/colour-sets/${setId}/` : '/admin/colour-sets/';
  if (!result.data) failed(page, messageOf(result.error));
  done(`/admin/colour-sets/${result.data.id}/`, 'Colour set saved.');
});

export const addColourSet = staffAction(
  'Add colour set',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const name = text(form, 'name') ?? '';
    const { data, error } = await (
      await staffApi()
    ).POST('/admin/colour-sets', { body: { name, colours: coloursFrom(form) } });
    if (!data) return refused(messageOf(error));
    return saved(`${name} added.`, ['/admin/colour-sets/'], `/admin/colour-sets/${data.id}/`);
  },
);

export const deleteColourSet = staffStep('Delete colour set', async (form: FormData) => {
  const api = await staffApi();
  const { error } = await api.DELETE('/admin/colour-sets/{id}', {
    params: { path: { id: id(form) } },
  });
  if (error) failed(`/admin/colour-sets/${id(form)}/`, messageOf(error));
  done('/admin/colour-sets/', 'Colour set deleted.');
});

const categoryBody = (form: FormData) => ({
  name: text(form, 'name') ?? '',
  parentId: text(form, 'parentId') ?? null,
});

export const saveCategory = staffStep('Save category', async (form: FormData) => {
  const categoryId = text(form, 'id');
  const api = await staffApi();
  const result = categoryId
    ? await api.PUT('/admin/categories/{id}', {
        params: { path: { id: categoryId } },
        body: categoryBody(form),
      })
    : await api.POST('/admin/categories', { body: categoryBody(form) });
  const page = categoryId ? `/admin/categories/${categoryId}/` : '/admin/categories/';
  if (!result.data) failed(page, messageOf(result.error));
  revalidatePath('/admin/products/');
  done('/admin/categories/', categoryId ? 'Category saved.' : `${result.data.name} added.`);
});

export const addCategory = staffAction(
  'Add category',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const { data, error } = await (
      await staffApi()
    ).POST('/admin/categories', { body: categoryBody(form) });
    if (!data) return refused(messageOf(error), { name: messageOf(error) });
    return saved(`${data.name} added.`, ['/admin/categories/', '/admin/products/']);
  },
);

export const deleteCategory = staffStep('Delete category', async (form: FormData) => {
  const api = await staffApi();
  const { error } = await api.DELETE('/admin/categories/{id}', {
    params: { path: { id: id(form) } },
  });
  if (error) failed('/admin/categories/', messageOf(error));
  revalidatePath('/admin/products/');
  done('/admin/categories/', 'Category deleted.');
});

export const refundOrder = staffStep('Refund order', async (form: FormData) => {
  const orderId = id(form);
  const amountPence = pence(form, 'amount');
  const page = `/admin/orders/${orderId}/`;
  if (!amountPence || Number.isNaN(amountPence))
    failed(page, 'Enter the amount to refund, like 65.00');
  const api = await staffApi();
  const { error } = await api.POST('/admin/orders/{id}/refunds', {
    params: { path: { id: orderId } },
    body: { amountPence },
  });
  if (error) failed(page, messageOf(error));
  done(page, 'Refunded.');
});

const zoneBody = (form: FormData) => ({
  areas: (text(form, 'areas') ?? '').split(/[\s,]+/).filter(Boolean),
  rates: lines(text(form, 'rates')).map((line) => {
    const [shipment = '', maxWeight = '', price = ''] = line.split(',').map((part) => part.trim());
    return {
      shipment: shipment.toLowerCase() as 'pallet' | 'parcel',
      maxWeightKg: Number(maxWeight),
      pricePence: Math.round(Number(price.replace(/[£,]/g, '')) * 100),
    };
  }),
  palletsPerDay: whole(form, 'palletsPerDay'),
  leadTimeDays: whole(form, 'leadTimeDays'),
});

export const saveZone = staffStep('Save zone', async (form: FormData) => {
  const zone = text(form, 'zone') ?? '';
  const page = `/admin/delivery/${zone}/`;
  const { error } = await (
    await staffApi()
  ).PUT('/admin/delivery/zones/{zone}', { params: { path: { zone } }, body: zoneBody(form) });
  if (error) failed(text(form, 'existing') ? page : '/admin/delivery/', messageOf(error));
  done(page, 'Delivery zone saved. New quotes use it straight away.');
});

export const addZone = staffAction(
  'Add zone',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const zone = text(form, 'zone') ?? '';
    const { error } = await (
      await staffApi()
    ).PUT('/admin/delivery/zones/{zone}', { params: { path: { zone } }, body: zoneBody(form) });
    if (error) return refused(messageOf(error));
    return saved('Delivery zone added. New quotes use it straight away.', ['/admin/delivery/']);
  },
);

export const deleteZone = staffStep('Delete zone', async (form: FormData) => {
  const zone = text(form, 'zone') ?? '';
  const api = await staffApi();
  const { error } = await api.DELETE('/admin/delivery/zones/{zone}', {
    params: { path: { zone } },
  });
  if (error) failed(`/admin/delivery/${zone}/`, messageOf(error));
  done('/admin/delivery/', `${zone} deleted.`);
});

export const restoreChange = staffStep('Restore change', async (form: FormData) => {
  const back = text(form, 'back') ?? '/admin/log/';
  const api = await staffApi();
  const { error } = await api.POST('/admin/audit/{id}/restore', {
    params: { path: { id: id(form) } },
  });
  if (error) failed(back, messageOf(error));
  done(back, 'Put back as it was before that change.');
});

export const addStaff = staffAction(
  'Add staff',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const { error } = await (
      await staffApi()
    ).POST('/admin/users', {
      body: {
        email: text(form, 'email') ?? '',
        name: text(form, 'name') ?? '',
        role: (text(form, 'role') ?? 'contributor') as
          'owner' | 'editor' | 'contributor' | 'catalogue',
        password: text(form, 'password') ?? '',
      },
    });
    if (error) return refused(messageOf(error));
    return saved('Account created. Give them their password in person.', ['/admin/users/']);
  },
);

export const updateStaff = staffStep('Update staff', async (form: FormData) => {
  const api = await staffApi();
  const password = text(form, 'password');
  const { error } = await api.PATCH('/admin/users/{id}', {
    params: { path: { id: id(form) } },
    body: {
      role: (text(form, 'role') ?? undefined) as
        'owner' | 'editor' | 'contributor' | 'catalogue' | undefined,
      active: form.get('active') === 'on',
      ...(password && { password }),
      ...(form.get('resetTwoFactor') === 'on' && { twoFactor: false as const }),
    },
  });
  if (error) failed('/admin/users/', messageOf(error));
  done('/admin/users/', 'Account updated.');
});

const SAMPLES = '/admin/samples/';

export const markSamplesSent = staffStep('Mark samples sent', async (form: FormData) => {
  const { error } = await (
    await staffApi()
  ).POST('/admin/samples/requests/{id}/dispatch', { params: { path: { id: id(form) } } });
  if (error) failed(SAMPLES, messageOf(error));
  done(SAMPLES, 'Marked as sent. The customer has an email to say they are on their way.');
});

export const addSample = staffAction(
  'Add sample',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const { error } = await (
      await staffApi()
    ).POST('/admin/samples/offers', {
      body: { productHandle: text(form, 'productHandle') ?? '', label: text(form, 'label') ?? '' },
    });
    if (error) return refused(messageOf(error));
    return saved('Sample added. The shop offers it now.', [SAMPLES]);
  },
);

export const changeSampleOffer = staffStep('Change sample offer', async (form: FormData) => {
  const api = await staffApi();
  const path = { params: { path: { id: id(form) } } };
  if (form.get('intent') === 'delete') {
    const { error } = await api.DELETE('/admin/samples/offers/{id}', path);
    if (error) failed(SAMPLES, messageOf(error));
    done(SAMPLES, 'Sample removed.');
  }
  const { error } = await api.PATCH('/admin/samples/offers/{id}', {
    ...path,
    body: { active: form.get('intent') === 'start' },
  });
  if (error) failed(SAMPLES, messageOf(error));
  done(SAMPLES, form.get('intent') === 'start' ? 'Offered again.' : 'No longer offered.');
});

const PROMOTIONS = '/admin/promotions/';

export const savePromotion = staffStep('Save promotion', async (form: FormData) => {
  const { promotion, problems } = promotionFromForm(form);
  if (problems.length > 0) failed(PROMOTIONS, problems.join('\n'));
  const api = await staffApi();
  const promotionId = id(form);
  const { error } = promotionId
    ? await api.PUT('/admin/promotions/{id}', {
        params: { path: { id: promotionId } },
        body: promotion,
      })
    : await api.POST('/admin/promotions', { body: promotion });
  if (error) failed(PROMOTIONS, messageOf(error));
  done(PROMOTIONS, promotionId ? 'Promotion saved.' : `${promotion.name} added.`);
});

export const addPromotion = staffAction(
  'Add promotion',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const { promotion, problems } = promotionFromForm(form);
    if (problems.length > 0) return refused(problems);
    const { error } = await (await staffApi()).POST('/admin/promotions', { body: promotion });
    if (error) return refused(messageOf(error));
    return saved(`${promotion.name} added.`, [PROMOTIONS]);
  },
);

export const deletePromotion = staffStep('Delete promotion', async (form: FormData) => {
  const { error } = await (
    await staffApi()
  ).DELETE('/admin/promotions/{id}', { params: { path: { id: id(form) } } });
  if (error) failed(PROMOTIONS, messageOf(error));
  done(PROMOTIONS, 'Promotion removed.');
});

export const setEnquiryStatus = staffStep('Set enquiry status', async (form: FormData) => {
  const page = `/admin/enquiries/${id(form)}/`;
  const status = text(form, 'status');
  if (status !== 'new' && status !== 'in-progress' && status !== 'done') {
    failed(page, 'Choose a status.');
  }
  const { error } = await (
    await staffApi()
  ).PATCH('/admin/enquiries/{id}', {
    params: { path: { id: id(form) } },
    body: { status },
  });
  if (error) failed(page, messageOf(error));
  revalidatePath('/admin/enquiries/');
  done(page, 'Status saved.');
});

const ASSISTANT = '/admin/assistant/';

export const switchAssistant = staffStep('Switch assistant', async (form: FormData) => {
  const on = text(form, 'on') === 'yes';
  const { error } = await (await staffApi()).PUT('/admin/assistant/switch', { body: { on } });
  if (error) failed(ASSISTANT, messageOf(error));
  updateTag(cacheTags.assistant);
  revalidatePath(ASSISTANT);
  done(
    ASSISTANT,
    on ? 'Tala is on. The chat shows on the site.' : 'Tala is off. The chat is hidden.',
  );
});
