import Image from 'next/image';
import { PHOTO_HEIGHT, PHOTO_WIDTH, type LayeredScene } from '../photo-views';
import styles from './LayeredPhoto.module.css';

interface Props {
  scene: LayeredScene;
  alt: string;
  sizes: string;
}

// The open pergola with each dressed side laid over it, and a pulsing outline on the side
// being chosen.
export function LayeredPhoto({ scene, alt, sizes }: Props) {
  return (
    <div className={styles.stack}>
      <Image
        src={scene.base}
        alt={alt}
        width={PHOTO_WIDTH}
        height={PHOTO_HEIGHT}
        sizes={sizes}
        loading="eager"
        className={styles.picture}
      />
      {scene.layers.map((layer) => (
        <Image
          key={layer.src}
          src={layer.src}
          alt=""
          width={PHOTO_WIDTH}
          height={PHOTO_HEIGHT}
          sizes={sizes}
          loading="eager"
          className={`${styles.picture} ${styles.layer}`}
        />
      ))}
      {scene.outline && (
        <svg
          className={styles.outline}
          viewBox={`0 0 ${PHOTO_WIDTH} ${PHOTO_HEIGHT}`}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <polygon key={scene.outline} points={scene.outline} />
        </svg>
      )}
    </div>
  );
}
