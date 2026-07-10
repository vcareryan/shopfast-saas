// 5 storefront layout presets. Each store picks one (Settings -> Storefront layout).
// A template tweaks copy, icons, hero style and product-grid density so the same
// data feels native to the business type.
export const TEMPLATES = {
  hotel: {
    label: "Menu",
    emoji: "🍽️",
    heroTagline: "Hot & fresh, delivered fast",
    addLabel: "Add",
    // denser food grid
    grid: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
    cardAspect: "aspect-square",
  },
  grocery: {
    label: "Shop",
    emoji: "🛒",
    heroTagline: "Daily essentials at your door",
    addLabel: "Add",
    grid: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
    cardAspect: "aspect-square",
  },
  fish: {
    label: "Fresh Catch",
    emoji: "🐟",
    heroTagline: "Today's fresh catch",
    addLabel: "Add",
    grid: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
    cardAspect: "aspect-square",
  },
  textiles: {
    label: "Collection",
    emoji: "👗",
    heroTagline: "Handpicked fashion & fabrics",
    addLabel: "Add to bag",
    // fashion looks better with taller, fewer-per-row cards
    grid: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
    cardAspect: "aspect-[3/4]",
  },
  general: {
    label: "Products",
    emoji: "🏪",
    heroTagline: "A bit of everything",
    addLabel: "Add",
    grid: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
    cardAspect: "aspect-square",
  },
};

export function getTemplate(name) {
  return TEMPLATES[name] || TEMPLATES.general;
}
