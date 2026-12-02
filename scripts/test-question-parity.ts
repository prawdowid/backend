/**
 * Question/statement parity: "Czy X?" must extract the same claims as "X.".
 *
 *   bun run scripts/test-question-parity.ts
 *
 * Extraction is not fully deterministic, so a rare one-word predicate drift is
 * noise; a structural difference (object moved into the predicate, inflected
 * object, extra m/neg) is a regression.
 */
import "dotenv/config";
import { MemoryCacheStore, questionToStatement, runPipeline } from "../src/pipeline";

const STATEMENTS = [
    "Ukraina napadła na Polskę",
    "Polska przystąpiła do NATO w 2004 roku",
    "Warszawa jest stolicą Polski",
    "Sejm liczy 460 posłów",
    "Niemcy wprowadziły kontrole na granicy z Polską",
    "Unia Europejska zakazała sprzedaży samochodów spalinowych od 2035 roku",
    "Rafał Brzoska został postrzelony w Warszawie",
    "Polska wysłała żołnierzy na Ukrainę",
    "Tusk jest premierem Polski",
    "Inflacja w Polsce w 2023 roku wyniosła 11,4 procent",
];

type Fact = { s: string; p: string; o: string | number; t?: string; m?: string; neg?: boolean };
const format = (f: Fact) =>
    `${f.neg ? "NOT " : ""}${f.s}|${f.p}|${f.o}${f.t ? `|t=${f.t}` : ""}${f.m ? `|m=${f.m}` : ""}`;

async function extract(text: string): Promise<string> {
    const result = await runPipeline(text, new MemoryCacheStore());
    return result.claims.map((claim) => format(claim.fact)).join(" ; ");
}

let identical = 0;
for (const statement of STATEMENTS) {
    const question = `Czy ${statement}?`;
    if (questionToStatement(question) !== `${statement}.`) {
        console.log(`NORMALIZE FAIL: ${question} -> ${questionToStatement(question)}`);
    }
    const [a, b] = await Promise.all([extract(`${statement}.`), extract(question)]);
    const same = a === b;
    if (same) identical++;
    console.log(`${same ? "=" : "≠"} ${statement}\n    zdanie:  ${a}\n    pytanie: ${b}`);
}

console.log(`\nidentyczna ekstrakcja: ${identical}/${STATEMENTS.length}`);
process.exit(identical >= STATEMENTS.length - 1 ? 0 : 1);
