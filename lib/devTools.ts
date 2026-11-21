/**
 * Dev-only pages (the component gallery, architecture §8) are available in
 * `next dev` and tests, and 404 in production builds. No env flag or
 * DATA_SOURCE needed. Read at call time so tests can stub NODE_ENV.
 */
export const devToolsEnabled = (): boolean => process.env.NODE_ENV !== 'production';

export const GALLERY_PATH = '/dev/gallery';
