/** Address of a file in public/. Always load through this: on the site the game runs from a subfolder, where "/file" would miss. */
export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, "");
