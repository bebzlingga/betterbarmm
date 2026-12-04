/* What Incident Watch's two ways in share: adding an incident by hand, and starting one from a story in the news. */

export type IncidentType = "road" | "sea" | "flood" | "fire" | "shooting" | "other";
type Source = { outlet: string; url: string; title: string; date: string };

/** A new incident, in the shape the build reads from reports/; an editor fills in what happened and where. */
export function blankIncident(ref: string, given: { type?: IncidentType; date?: string; title?: string; source?: Source } = {}) {
  return {
    ref,
    date: given.date ?? "",
    type: given.type ?? "shooting",
    title: given.title ?? "",
    summary: "",
    province: "",
    municipality: "",
    barangay: "",
    deaths: 0,
    injured: 0,
    missing: 0,
    vehicles: [],
    sources: [given.source ?? { outlet: "", url: "", title: "", date: "" }],
  };
}

export const addIncidentHref = (incident: ReturnType<typeof blankIncident>) =>
  `/data/accidents/added/edit?${new URLSearchParams({ newkey: incident.ref, init: JSON.stringify(incident) })}`;

/* The words of a headline that may report an incident, in English and Filipino. A pointer for an editor, who reads the
   story: of the headlines already cited in Incident Watch it finds most, and it also finds trials and peace pacts. */
const WORDS: [IncidentType, RegExp][] = [
  ["sea", /\b(capsiz\w*|boats?|bangka|ferry|sea mishap|vessel|tumaob|lumubog|drown\w*|nalunod)\b/i],
  ["road", /\b(crash\w*|collision|collid\w*|rammed|hits? (a )?(truck|tree|guardrail|motorcycle)|vehicular|aksidente|banggaan|nabangga|naaksidente)\b/i],
  ["fire", /\b(fire (hits|razes|guts|destroys|breaks|at|in)|blaze|nasunog|sunog|nasusunog|razed|gutted)\b/i],
  ["flood", /\b(floods?(?! control)|flooding(?! control)|flooded|flash ?floods?|landslides?|baha|pagbaha|binaha)\b/i],
  ["shooting", /\b(shot|shoot\w*|gun(man|men|fire|ned|fight)|firefight|rido|hurt|injur\w*|fir(es|ed|ing) (a )?(gun|at)|ambush\w*|clash\w*|kill(ed|s|ing)?|slain|slay|dead|wounded|binaril|gipusil|inambush|pananambang|bakbakan|pamamaril|namaril|barilan|pinagbabaril|\w*paputok|pagpatay|tambang|tinambangan|engkwentro|patay|sugatan)\b/i],
];

export const possibleIncident = (title: string): IncidentType | null => WORDS.find(([, re]) => re.test(title))?.[0] ?? null;
