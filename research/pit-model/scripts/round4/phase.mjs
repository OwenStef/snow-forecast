// How much of a storm falls as snow at a point, from 0 (all rain) to 1 (all snow).
// Learned on 10,612 stormy days at SNOTEL stations in winters 2020-21 and 2021-22, where the snow depth showed which it was. The
// weather model's own snow share tells rain from snow better than any temperature, a station's own included, because it knows the
// warm layers higher up. Scored once on winter 2023-24: README, Modeled snow pits.
//   temp: air temperature in the storm's hours at the point's height, C
//   share: the part of the weather model's water that it has as snow, 0 to 1
//   above: how far the point is above the weather model's own ground, m
export function snowShare(temp, share, above) {
  const s = Math.min(1, Math.max(0, share)), x = -1.589 - .226 * temp + 1.018 * Math.log((s + .03) / (1.03 - s)) + 1.845 * above / 1000;
  return Math.min(1, Math.max(0, 2 / (1 + Math.exp(-x)) - .3));
}
// The same for a day of hourly weather: ta [C, at the model's own ground], p [mm of water] and snow [mm of water that fell as snow].
// The day is taken as one, as it was learned. Hours with more water count for more in its temperature. A dry day gives its mean.
export function dayShare(ta, p, snow, above) {
  let w = 0, t = 0, all = 0, white = 0;
  for (let i = 0; i < ta.length; i++) { const k = p[i] + .002; w += k; t += k * ta[i]; all += p[i]; white += snow[i]; }
  return snowShare(t / w - 6.5 * above / 1000, white / Math.max(all, .05), above);
}
