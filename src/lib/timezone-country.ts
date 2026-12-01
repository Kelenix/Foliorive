/**
 * Pays estimé d'après le fuseau horaire réglé sur l'appareil, sans adresse IP ni cookie.
 * Estimation : un fuseau peut couvrir plusieurs pays ; un fuseau absent de la liste compte en
 * « pays inconnu ». Liste centrée sur le public francophone, l'Europe et les Amériques.
 */
const ZONES: Record<string, string> = {
  // Europe
  "Europe/Paris": "FR", "Europe/Brussels": "BE", "Europe/Zurich": "CH", "Europe/Luxembourg": "LU",
  "Europe/Monaco": "MC", "Europe/Rome": "IT", "Europe/Berlin": "DE", "Europe/Madrid": "ES",
  "Europe/Lisbon": "PT", "Europe/London": "GB", "Europe/Dublin": "IE", "Europe/Amsterdam": "NL",
  "Europe/Vienna": "AT", "Europe/Warsaw": "PL", "Europe/Prague": "CZ", "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO", "Europe/Copenhagen": "DK", "Europe/Helsinki": "FI", "Europe/Athens": "GR",
  "Europe/Bucharest": "RO", "Europe/Budapest": "HU", "Europe/Istanbul": "TR", "Europe/Kyiv": "UA",
  "Europe/Kiev": "UA", "Europe/Moscow": "RU", "Europe/Andorra": "AD", "Atlantic/Canary": "ES",
  // Afrique
  "Africa/Casablanca": "MA", "Africa/Algiers": "DZ", "Africa/Tunis": "TN", "Africa/Dakar": "SN",
  "Africa/Abidjan": "CI", "Africa/Bamako": "ML", "Africa/Ouagadougou": "BF", "Africa/Niamey": "NE",
  "Africa/Conakry": "GN", "Africa/Lome": "TG", "Africa/Porto-Novo": "BJ", "Africa/Douala": "CM",
  "Africa/Libreville": "GA", "Africa/Brazzaville": "CG", "Africa/Kinshasa": "CD", "Africa/Lubumbashi": "CD",
  "Africa/Ndjamena": "TD", "Africa/Bangui": "CF", "Africa/Kigali": "RW", "Africa/Bujumbura": "BI",
  "Africa/Nouakchott": "MR", "Africa/Djibouti": "DJ", "Africa/Malabo": "GQ", "Africa/Nairobi": "KE",
  "Africa/Lagos": "NG", "Africa/Accra": "GH", "Africa/Cairo": "EG", "Africa/Johannesburg": "ZA",
  "Indian/Antananarivo": "MG", "Indian/Mauritius": "MU", "Indian/Reunion": "RE", "Indian/Mayotte": "YT",
  "Indian/Comoro": "KM",
  // Amériques
  "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US", "America/Los_Angeles": "US",
  "America/Phoenix": "US", "America/Anchorage": "US", "America/Detroit": "US", "Pacific/Honolulu": "US",
  "America/Toronto": "CA", "America/Montreal": "CA", "America/Vancouver": "CA", "America/Edmonton": "CA",
  "America/Halifax": "CA", "America/Winnipeg": "CA", "America/Moncton": "CA", "America/Mexico_City": "MX",
  "America/Sao_Paulo": "BR", "America/Argentina/Buenos_Aires": "AR", "America/Bogota": "CO",
  "America/Lima": "PE", "America/Santiago": "CL", "America/Port-au-Prince": "HT",
  "America/Martinique": "MQ", "America/Guadeloupe": "GP", "America/Cayenne": "GF",
  "America/Miquelon": "PM",
  // Asie et Pacifique
  "Asia/Dubai": "AE", "Asia/Beirut": "LB", "Asia/Tokyo": "JP", "Asia/Shanghai": "CN",
  "Asia/Kolkata": "IN", "Asia/Singapore": "SG", "Asia/Hong_Kong": "HK", "Pacific/Noumea": "NC",
  "Pacific/Tahiti": "PF", "Pacific/Wallis": "WF", "Australia/Sydney": "AU",
};

export function countryFromTimeZone(timeZone: string | undefined | null): string | null {
  return (timeZone && ZONES[timeZone]) || null;
}
