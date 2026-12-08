type CollectionFilters = {
  q?: string;
  element?: string;
  rarity?: string;
  page?: number;
  card?: number;
  sort?: string; 
  dir?: string; 
  listing?: string;
  ready?:boolean
};

export function filtersHref(basePath: string, filters: CollectionFilters = {}) {
  const params = new URLSearchParams();

  if (filters.q) params.set("q", filters.q);
  if (filters.element) params.set("element", filters.element);
  if (filters.rarity) params.set("rarity", filters.rarity);

  if (filters.sort && filters.sort !== "time") params.set("sort", filters.sort);
  if (filters.dir && filters.dir !== "desc") params.set("dir", filters.dir);

  if (filters.page && filters.page > 1)
    params.set("page", String(filters.page));
  if (filters.card) params.set("card", String(filters.card));
  if (filters.listing) params.set("listing", filters.listing); 
  if(filters.ready) params.set("ready","1")

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export const collectionHref = (filters?: CollectionFilters) =>
  filtersHref("/collection", filters);

export const marketHref = (filters?: CollectionFilters) =>
  filtersHref("/market", filters);
