/**
 * Check images (`wound-images` bucket): short-lived signed URLs for the photo,
 * the photo with the AI outline, and the tissue map. A view without a stored
 * image is null (no AI outline, or no tissue result).
 */
import type { Check } from '@/data/types';

export interface CheckImages {
  photo: string | null;
  outline: string | null;
  tissueMap: string | null;
}

export interface StorageRepository {
  imagesFor(check: Check): Promise<CheckImages>;
}
