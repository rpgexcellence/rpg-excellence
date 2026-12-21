export const BASKET_STORAGE_KEY = "rpg-publication-basket-v1";
export const REMINDER_DELAY_MS = 180_000;
export const emptyBasket = () => ({ slugs: [], changedAt: 0, reminded: false });

export function restoreBasket(raw, validSlugs, now = Date.now()) {
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value?.slugs)) return emptyBasket();
    const slugs = [...new Set(value.slugs.filter(slug => validSlugs.includes(slug)))];
    if (!slugs.length) return emptyBasket();
    return { slugs, changedAt: Number.isFinite(value.changedAt) && value.changedAt > 0 && value.changedAt <= now ? value.changedAt : now, reminded: value.reminded === true };
  } catch { return emptyBasket(); }
}
export function addBasketItem(state, slug, now = Date.now()) {
  return state.slugs.includes(slug) ? state : { slugs: [...state.slugs, slug], changedAt: now, reminded: false };
}
export function removeBasketItems(state, slugs) {
  const remaining = state.slugs.filter(slug => !slugs.includes(slug));
  return remaining.length === state.slugs.length ? state : remaining.length ? { ...state, slugs: remaining } : emptyBasket();
}
export function reminderDue(state, now = Date.now()) {
  return state.slugs.length > 0 && !state.reminded && now - state.changedAt >= REMINDER_DELAY_MS;
}
