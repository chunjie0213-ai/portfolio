/**
 * The TAR UMT Chatbot network, running in the browser.
 * Same steps as predict_intent() in the desktop app: fix unknown words with difflib,
 * TF-IDF over words and word pairs, then dense layers of 256, 128 and 64 and a softmax over 50 topics.
 * The first layer is stored as 8-bit numbers. scripts/campus-model.fixture.json holds the
 * original model's answers and the tests compare against them.
 */

const TERMS = 7000;
const SIZES = [256, 128, 64] as const;
const TOPICS = 50;
const EPSILON = 1e-3;
const THRESHOLD = 0.55;
const MAX_INPUT = 160;

const UNSURE =
  "I'm not sure about that. Could you rephrase your question? Try asking about TAR UMT facilities like the Library, CITC, Sports Complex, Clubhouse, or Arena.";

export interface ModelText {
  terms: string[];
  topics: string[];
  answers: string[][];
}

export interface CampusReply {
  text: string;
  topic: string;
  /** Place of the topic among the 50 outputs, from 0 */
  topicId: number;
  /** 0 to 1 */
  confidence: number;
  sure: boolean;
  /** The question after spelling fixes */
  read: string;
  fixes: { from: string; to: string }[];
}

interface Block {
  weights: Float32Array;
  bias: Float32Array;
  gamma: Float32Array;
  beta: Float32Array;
  mean: Float32Array;
  variance: Float32Array;
}

export type CampusModel = (question: string, pickAnswer?: (count: number) => number) => CampusReply;

/** Longest shared run first, then the same on both sides of it, as in Python's SequenceMatcher */
function matchingLetters(a: string, b: string): number {
  if (!a || !b) return 0;
  let bestA = 0;
  let bestB = 0;
  let size = 0;
  let previous = new Array<number>(b.length + 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    const row = new Array<number>(b.length + 1).fill(0);
    for (let j = 0; j < b.length; j++) {
      if (a[i] !== b[j]) continue;
      const run = previous[j] + 1;
      row[j + 1] = run;
      if (run > size) {
        size = run;
        bestA = i - run + 1;
        bestB = j - run + 1;
      }
    }
    previous = row;
  }
  if (!size) return 0;
  return (
    size +
    matchingLetters(a.slice(0, bestA), b.slice(0, bestB)) +
    matchingLetters(a.slice(bestA + size), b.slice(bestB + size))
  );
}

function closestWord(word: string, words: string[]): string | undefined {
  let best: string | undefined;
  let bestScore = 0.6;
  for (const candidate of words) {
    const total = word.length + candidate.length;
    if ((2 * Math.min(word.length, candidate.length)) / total < bestScore) continue;
    const score = (2 * matchingLetters(candidate, word)) / total;
    if (score > bestScore || (score === bestScore && (best === undefined || candidate > best))) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

export function createCampusModel(buffer: ArrayBuffer, text: ModelText): CampusModel {
  let offset = 0;
  const floats = (count: number) => {
    const part = new Float32Array(buffer, offset, count);
    offset += count * 4;
    return part;
  };

  const scale = floats(TERMS);
  const idf = floats(TERMS);
  const blocks: Block[] = SIZES.map((size, i) => ({
    weights: i === 0 ? new Float32Array(0) : floats(SIZES[i - 1] * size),
    bias: floats(size),
    gamma: floats(size),
    beta: floats(size),
    mean: floats(size),
    variance: floats(size),
  }));
  const outWeights = floats(SIZES[2] * TOPICS);
  const outBias = floats(TOPICS);
  const first = new Int8Array(buffer, offset, TERMS * SIZES[0]);

  const index = new Map(text.terms.map((term, i) => [term, i]));
  const singleWords = text.terms.filter((term) => !term.includes(' '));

  const dense = (input: Float32Array, weights: Float32Array, bias: Float32Array) => {
    const out = Float32Array.from(bias);
    for (let i = 0; i < input.length; i++) {
      for (let j = 0; j < out.length; j++) out[j] += input[i] * weights[i * out.length + j];
    }
    return out;
  };

  const settle = (values: Float32Array, { gamma, beta, mean, variance }: Block) =>
    values.map(
      (v, i) => ((Math.max(v, 0) - mean[i]) / Math.sqrt(variance[i] + EPSILON)) * gamma[i] + beta[i]
    );

  return (question, pickAnswer = (count) => Math.floor(Math.random() * count)) => {
    const typed = question
      .slice(0, MAX_INPUT)
      .toLowerCase()
      .trim()
      .replace(/[!-/:-@[-`{-~]/g, '')
      .split(/\s+/)
      .filter(Boolean);
    const fixes: CampusReply['fixes'] = [];
    const read = typed
      .map((word) => {
        if (index.has(word)) return word;
        const match = closestWord(word, singleWords);
        if (!match) return word;
        fixes.push({ from: word, to: match });
        return match;
      })
      .join(' ');

    // Words of two letters or more, plus neighbouring pairs
    const tokens = read.normalize('NFKD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}_]{2,}/gu) ?? [];
    const counts = new Map<number, number>();
    tokens.forEach((token, i) => {
      for (const term of i ? [token, `${tokens[i - 1]} ${token}`] : [token]) {
        const id = index.get(term);
        if (id !== undefined) counts.set(id, (counts.get(id) ?? 0) + 1);
      }
    });
    const features = [...counts].map(([id, n]) => [id, (1 + Math.log(n)) * idf[id]] as const);
    const length = Math.hypot(...features.map(([, v]) => v)) || 1;

    let values = Float32Array.from(blocks[0].bias);
    for (const [id, v] of features) {
      const factor = (v / length) * scale[id];
      for (let j = 0; j < values.length; j++) values[j] += factor * first[id * values.length + j];
    }
    values = settle(values, blocks[0]);
    for (const block of blocks.slice(1)) values = settle(dense(values, block.weights, block.bias), block);

    const scores = dense(values, outWeights, outBias);
    const top = scores.indexOf(Math.max(...scores));
    const confidence = 1 / scores.reduce((sum, s) => sum + Math.exp(s - scores[top]), 0);
    const sure = confidence > THRESHOLD;
    const answers = text.answers[top];

    return {
      text: sure ? answers[pickAnswer(answers.length)] : UNSURE,
      topic: text.topics[top],
      topicId: top,
      confidence,
      sure,
      read,
      fixes,
    };
  };
}

let loading: Promise<CampusModel> | null = null;

/** Downloads the model once (about 2 MB), only when a visitor starts to use it */
export function loadCampusModel(): Promise<CampusModel> {
  loading ??= Promise.all(
    ['bin', 'json'].map(async (type) => {
      const response = await fetch(`/model/campus-chatbot.${type}`);
      if (!response.ok) throw new Error(`Model file missing: ${response.status}`);
      return type === 'bin' ? response.arrayBuffer() : response.json();
    })
  )
    .then(([buffer, text]) => createCampusModel(buffer as ArrayBuffer, text as ModelText))
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}
