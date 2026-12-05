// What a staff form's action sends back, so the form can stay on the page and show the result.
export type FormResult =
  | { ok: true; message: string; go?: string }
  | { ok: false; problems: string[]; fields?: Record<string, string>; reference?: string };

export type FormAction = (previous: FormResult | null, form: FormData) => Promise<FormResult>;
