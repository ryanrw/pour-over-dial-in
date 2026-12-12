/**
 * Blob pathname of a bag photo. The store is public, so the path is the only
 * thing keeping a photo unlisted: both ids are random UUIDs, and the app still
 * reads photos through /api/photos, which checks the signed-in user.
 */
export const photoPath = (userId: string, id: string) => `photos/${userId}/${id}.jpg`

export const PHOTO_ACCESS = 'public' as const
