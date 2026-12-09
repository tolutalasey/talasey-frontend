import type { Video } from '../schemas';
import { VideoPlayer } from '@/ui/VideoPlayer/VideoPlayer';
import styles from './KnowledgeHub.module.css';
import { VideoCard } from './VideoCard';

// The Knowledge Hub videos linked to a product. The first plays on the page; any others are cards.
// Its linked documents sit in the product's Downloads tab instead.
export function ProductVideos({ videos }: { videos: Video[] }) {
  const [featured, ...more] = videos;
  if (!featured) return null;
  return (
    <section className={styles.panel} aria-labelledby="videos-title">
      <h2 id="videos-title">{videos.length > 1 ? 'Videos' : 'Video'}</h2>
      <VideoPlayer youtube={featured.youtube} title={featured.title} />
      {more.length > 0 && (
        <ul className={styles.documents}>
          {more.map((entry) => (
            <VideoCard key={entry.slug} video={entry} />
          ))}
        </ul>
      )}
    </section>
  );
}
