import { SelectField } from '@/ui/SelectField/SelectField';
import { TextField } from '@/ui/TextField/TextField';
import { Appear, PhotosPicker, staffStyles as styles, TrashIcon } from '@/features/staff';
import type { AdminProduct } from '../types';
import { PhotoOrder } from './PhotoOrder';
import gallery from './ProductPhotos.module.css';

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
    <Appear id={photo.url} className={gallery.card}>
      <div className={gallery.frame}>
        {/* eslint-disable-next-line @next/next/no-img-element -- staff thumbnails, never on the shop */}
        <img src={photo.url} alt="" loading={index < 12 ? 'eager' : 'lazy'} />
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
    </Appear>
  );
}

// The product's photos, main one large, then the rest, in the order they are dragged into.
export function ProductPhotos({ images, showsChoices, showsValue }: Props) {
  return (
    <section className={`${styles.panel} ${gallery.panel}`} aria-labelledby="photos">
      <div className={gallery.head}>
        <div>
          <h2 id="photos">Photos</h2>
          <p>
            The main photo leads on the shop. Drag photos into the order you want; the first is the
            main photo. Photos tagged with a size, finish or colour show when a customer picks
            those.
          </p>
        </div>
        <span className={gallery.count}>
          {images.length} {images.length === 1 ? 'photo' : 'photos'}
        </span>
      </div>
      {/* Drawn afresh after each save, so the new order and photos show and nothing is added twice. */}
      <PhotoOrder
        key={images.map((photo) => photo.url).join('|')}
        cards={images.map((photo, index) => ({
          key: photo.url,
          card: (
            <PhotoCard
              photo={photo}
              index={index}
              showsChoices={showsChoices}
              showsValue={showsValue}
            />
          ),
        }))}
        after={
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
        }
      />
      <div id="new-photos" />
    </section>
  );
}
