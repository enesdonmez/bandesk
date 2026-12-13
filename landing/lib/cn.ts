/**
 * Boş import / sınıf birleştirme yardımcisi: tek argümanlarla çağrıldığında
 * ekstra bir sınıf kütüphanesine gerek kalmadan bağımlılığı azaltan küçük `cn`.
 */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}
