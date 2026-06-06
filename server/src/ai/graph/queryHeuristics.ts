const JUJUTSU_KEYWORDS = [
  "jujutsu",
  "ju-jutsu",
  "jujitsu",
  "jiu-jitsu",
  "jiujitsu",
  "throw",
  "throws",
  "lock",
  "locks",
  "choke",
  "chokes",
  "grapple",
  "grappling",
  "kata",
  "randori",
  "dojo",
  "sensei",
  "belt",
  "technique",
  "waza",
  "nage",
  "osoto",
  "ippon",
  "seoi",
  "kime",
  "atemi",
  "tori",
  "uke",
  "martial",
  "self-defense",
  "self defense",
  "submission",
  "joint",
  "strangle",
  "armbar",
  "sweep",
  "takedown",
  "pin",
  "hold",
  "stance",
  "kuzushi",
  "ukemi",
  "breakfall",
  "柔術",
  "柔道",
];

const OFF_TOPIC_KEYWORDS = [
  "weather",
  "stock",
  "bitcoin",
  "recipe",
  "movie",
  "python code",
  "javascript code",
  "write me a poem",
];

export function isJujutsuQueryHeuristic(query: string): boolean {
  const lower = query.toLowerCase();

  if (OFF_TOPIC_KEYWORDS.some((keyword) => lower.includes(keyword))) {
    return false;
  }

  return JUJUTSU_KEYWORDS.some((keyword) => lower.includes(keyword));
}

export function isContextRelevantHeuristic(contextText: string, documentCount: number): boolean {
  return documentCount > 0 && contextText.trim().length >= 50;
}
