/** Server-side data access for pages. Pages import from here, never from the API directly. */
export { getSettings, chatAnswer } from "./settings";
export { getHeroSlides } from "./hero";
export { getExhibitions, getExhibitionBySlug } from "./exhibitions";
export { getCollections } from "./collections";
export { getLearning } from "./learning";
export { getNews, getNewsBySlug } from "./news";
export { getValues } from "./values";
export { searchSite } from "./search";
