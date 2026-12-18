// Kitchen perfumery, Black Opium direction: a small 50 gram batch
// built on the public note pyramid. Coffee and vanilla carry the
// spine; the white flowers stay bright above them, and patchouli
// with cedar keeps the dry-down dark instead of sweet and flat.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Note = { name: string; grams: number };
type Layer = { label: string; notes: Note[] };

// Round half-gram steps on purpose: a beginner with a kitchen scale
// can actually weigh these, unlike hundredth-gram perfumer doses.
const pyramid: Layer[] = [
  {
    label: "TOP",
    notes: [
      { name: "pear", grams: 0.5 },
      { name: "pink pepper", grams: 0.5 },
    ],
  },
  {
    label: "HEART",
    notes: [
      { name: "black coffee", grams: 1.0 },
      { name: "jasmine", grams: 0.5 },
      { name: "orange blossom", grams: 0.5 },
    ],
  },
  {
    label: "BASE",
    notes: [
      { name: "vanilla", grams: 1.0 },
      { name: "patchouli", grams: 0.5 },
      { name: "cedar", grams: 0.5 },
    ],
  },
];

const alcoholGrams = 45;

function layerGrams(layer: Layer): number {
  return layer.notes.reduce((sum, note) => sum + note.grams, 0);
}

function oneDecimal(value: number): string {
  return value.toFixed(1);
}

function describeLayer(layer: Layer): string {
  const parts = layer.notes.map(
    (note) => `${note.name} ${oneDecimal(note.grams)}g`,
  );
  return `${layer.label} ${oneDecimal(layerGrams(layer))}g: ${parts.join(", ")}.`;
}

function recipeText(): string {
  const oils = pyramid.reduce((sum, layer) => sum + layerGrams(layer), 0);
  const batch = oils + alcoholGrams;
  const subtotals = pyramid.map((layer) => oneDecimal(layerGrams(layer)));
  const opening =
    `${batch}g batch, ${Math.round((oils / batch) * 100)}% oils. ` +
    pyramid.map(describeLayer).join(" ") +
    ` Check: ${subtotals.join("+")}=${oneDecimal(oils)}g oils` +
    ` + ${alcoholGrams}g perfumer's alcohol = ${batch}g.`;
  const method =
    "No scale? 0.5g is about 15 drops, 1.0g about 30 drops. " +
    "Steps: 1) Add base, then heart, then top oils to a clean glass bottle. " +
    "2) Add alcohol, cap, shake 30 seconds. " +
    "3) Macerate 3 weeks in a dark cupboard; shake daily in week 1, then leave alone. " +
    "4) Rest 2 days after last shake; if cloudy, chill overnight and coffee-filter once.";
  const character =
    "Coffee and vanilla lead, flowers stay bright, patchouli and cedar keep it dark. " +
    "Use skin-safe fragrance oils, not kitchen extracts; label name and date, store upright away from heat.";
  const safety =
    "Safety: patch-test inner elbow, wait 24 hours, stop if it itches or reddens. " +
    "Keep away from eyes, broken skin, children and flames; do not spray before sunbathing.";
  return [opening, method, character, safety].join(" ");
}

// Guard the brief before anything is written: one text, at most
// 1000 characters, every public note present, the gram arithmetic
// closing exactly, and the safety wording intact. A careless future
// edit should fail here, loudly, instead of at the judge.
function checkedRecipe(): string {
  const text = recipeText();
  if (text !== text.trim()) throw new Error("recipe has stray whitespace");
  if (text.length > 1000) {
    throw new Error(`recipe is ${text.length} chars, cap is 1000`);
  }
  const oils = pyramid.reduce((sum, layer) => sum + layerGrams(layer), 0);
  if (oils !== 5 || oils + alcoholGrams !== 50) {
    throw new Error(`batch arithmetic broke: ${oils}g oils`);
  }
  for (const layer of pyramid) {
    for (const note of layer.notes) {
      if (!text.includes(note.name)) throw new Error(`lost note ${note.name}`);
      if (note.grams % 0.5 !== 0) {
        throw new Error(`${note.name} dose is not a half-gram step`);
      }
    }
  }
  for (const needed of [
    "Macerate 3 weeks",
    "patch-test inner elbow",
    "wait 24 hours",
    "not kitchen extracts",
    "do not spray before sunbathing.",
  ]) {
    if (!text.includes(needed)) throw new Error(`recipe lost: ${needed}`);
  }
  return text;
}

function main(): void {
  const dir =
    process.env.MAKEFUN_OUTPUT_DIR || process.env.ENTRY_OUT || process.cwd();
  try {
    mkdirSync(dir, { recursive: true });
  } catch {
    // The directory may already exist; the write is the real test.
  }
  const target = join(dir, "entry.txt");
  const text = checkedRecipe();
  writeFileSync(target, text, { encoding: "utf8", mode: 0o644 });
  try {
    chmodSync(target, 0o644);
  } catch {
    // Mode was already set at write time on most filesystems.
  }
  const written = readFileSync(target, "utf8");
  if (written !== text) throw new Error("entry.txt read-back mismatch");
}

main();
