// Product images that live on another host, such as links added by a CSV
// import. They have no storage object, so deleting them never queues cleanup
// (see migration 0009_external_product_images).
export const EXTERNAL_IMAGE_BUCKET = 'external';

export function externalImagePath(productId: string, imageId: string): string {
  return `${EXTERNAL_IMAGE_BUCKET}/${productId}/${imageId}`;
}
