'use client';

import { PhotosPicker } from '@/features/staff/client';
import { SelectField } from '@/ui/SelectField/SelectField';
import { TextField } from '@/ui/TextField/TextField';

interface Props {
  showsChoices: { value: string; label: string }[];
}

// Photos added to a product, each with its own description and the option it shows.
export function NewPhotos({ showsChoices }: Props) {
  return (
    <PhotosPicker
      name="newPhotos"
      label="Add photos"
      maxMegabytes={80}
      hint="Made smaller for the web when you save."
      listInto="new-photos"
      describe={(index) => (
        <>
          <TextField
            label="What it shows"
            name={`newPhoto.${index}.alt`}
            description="Left empty, the product's name is used"
          />
          {showsChoices.length > 0 && (
            <SelectField
              label="Shows"
              name={`newPhoto.${index}.shows`}
              options={showsChoices}
              emptyLabel="Every option"
            />
          )}
        </>
      )}
    />
  );
}
