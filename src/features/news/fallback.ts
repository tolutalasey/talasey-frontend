import fallbackJson from './fallback-posts.json';
import { newsPostSchema, type NewsPost } from './schemas';

// The current site's news, until each post is saved in /content.
export const fallbackPosts: NewsPost[] = newsPostSchema.array().parse(fallbackJson);
