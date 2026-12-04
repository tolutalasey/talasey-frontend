import { SelectField } from '@/ui/SelectField/SelectField';
import { TextField } from '@/ui/TextField/TextField';
import { ImageIcon, staffStyles as styles, TrashIcon } from '@/features/staff';
import type { AdminProduct } from '../types';
import gallery from './ProductPhotos.module.css';

const SHOWN_AT_FIRST = 12;

interface Props {
  images: AdminProduct['images'];
  showsChoices: { value: string; label: string }[];
  showsValue: (shows: AdminProduct['images'][number]['shows']) => string;
}

type Photo = AdminProduct['images'][number];

const tagsOf = (photo: Photo) =>
  [photo.size, photo.colour ?? photo.finish].filter(Boolean).join(' · ');

function PhotoCard({
  photo,
  index,
  showsChoices,
  showsValue,
}: Omit<Props, 'images'> & {
  photo: Photo;
  index: number;
}) {
  const tags = tagsOf(photo);
  return (
    <div className={gallery.card} data-lead={index === 0 || undefined}>
      <div className={gallery.frame}>
        {/* eslint-disable-next-line @next/next/no-img-element -- staff thumbnails, never on the shop */}
        <img src={photo.url} alt="" loading={index < SHOWN_AT_FIRST ? 'eager' : 'lazy'} />
        {index === 0 && <span className={gallery.leadTag}>Main photo</span>}
        {tags && <span className={gallery.tag}>{tags}</span>}
        <span className={gallery.removing} aria-hidden="true">
          Will be removed when you save
        </span>
        <label className={gallery.remove}>
          <input type="checkbox" name={`image.${index}.remove`} />
          <TrashIcon />
          <span className={gallery.removeText}>Remove photo</span>
          <span className={gallery.undoText}>Undo</span>
        </label>
      </div>
      <div className={gallery.fields}>
        <TextField label="What it shows" name={`image.${index}.alt`} defaultValue={photo.alt} />
        {showsChoices.length > 0 && (
          <SelectField
            label="Shows"
            name={`image.${index}.shows`}
            options={showsChoices}
            defaultValue={showsValue(photo.shows)}
            emptyLabel="Every option"
          />
        )}
      </div>
    </div>
  );
}

// The product's photos, main one large, then the rest; a long set folds after the first dozen.
export function ProductPhotos({ images, showsChoices, showsValue }: Props) {
  const first = images.slice(0, SHOWN_AT_FIRST);
  const rest = images.slice(SHOWN_AT_FIRST);
  const card = (photo: Photo, index: number) => (
    <PhotoCard
      key={photo.url}
      photo={photo}
      index={index}
      showsChoices={showsChoices}
      showsValue={showsValue}
    />
  );
  return (
    <section className={`${styles.panel} ${gallery.panel}`} aria-labelledby="photos">
      <div className={gallery.head}>
        <div>
          <h2 id="photos">Photos</h2>
          <p>
            The main photo leads on the shop. Photos tagged with a size, finish or colour show when
            a customer picks those.
          </p>
        </div>
        <span className={gallery.count}>
          {images.length} {images.length === 1 ? 'photo' : 'photos'}
        </span>
      </div>
      <div className={gallery.grid}>
        {first.map(card)}
        <label className={gallery.add} htmlFor="newPhoto">
          <ImageIcon />
          <strong>Add a photo</strong>
          <span>JPEG, PNG or WebP, up to 10 MB. Made smaller for the web when you save.</span>
          <input
            id="newPhoto"
            name="newPhoto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </label>
      </div>
      {rest.length > 0 && (
        <details className={gallery.more}>
          <summary>Show {rest.length} more photos</summary>
          <div className={gallery.grid}>
            {rest.map((photo, index) => card(photo, index + SHOWN_AT_FIRST))}
          </div>
        </details>
      )}
      <div className={gallery.newFields}>
        <TextField label="New photo: what it shows" name="newPhotoAlt" />
        {showsChoices.length > 0 && (
          <SelectField
            label="New photo shows"
            name="newPhotoShows"
            options={showsChoices}
            emptyLabel="Every option"
          />
        )}
      </div>
    </section>
  );
}
