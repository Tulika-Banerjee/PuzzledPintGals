export function validateCalendarPhotos(layout) {
  const { order, crops } = layout ?? {};
  const isDay = value => Number.isInteger(value) && value >= 1 && value <= 24;
  if (!Array.isArray(order) || order.length !== 24 || new Set(order).size !== 24 || !order.every(isDay)) return false;
  return crops && typeof crops === 'object' && !Array.isArray(crops)
    && Object.entries(crops).every(([day, crop]) => {
      if (!/^(?:[1-9]|1\d|2[0-4])$/.test(day) || !crop) return false;
      const { x, y, zoom } = crop;
      return [x, y, zoom].every(Number.isFinite) && x >= 0 && x <= 1 && y >= 0 && y <= 1 && zoom >= 1 && zoom <= 3;
    });
}
