/** Blob pathname of a bag photo; the user id in the path keeps accounts apart. */
export const photoPath = (userId: string, id: string) => `photos/${userId}/${id}.jpg`
