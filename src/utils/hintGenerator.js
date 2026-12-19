import { STOPWORDS } from './stopwords.js';

const MODEL_ID = 'onnx-community/granite-4.0-350m-ONNX-web';
const TRANSFORMERS_MODULE_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
let generatorPromise;

const normalize = value => value
  .toLowerCase()
  .normalize('NFC')
  .replace(/^[\s"'“”‘’\[\](){}]+|[\s"'“”‘’\[\](){}.,;:!?]+$/gu, '')
  .trim();

const isTooSimilar = (candidate, original) => {
  const candidateWords = candidate.split(/\s+/u);
  const originalWords = original.split(/\s+/u);

  return candidateWords.some(candidateWord => originalWords.some(originalWord => {
    let matchCount = 0;

    for (let index = 0; index < Math.min(candidateWord.length, originalWord.length); index++) {
      if (candidateWord[index] !== originalWord[index]) break;
      matchCount++;
    }

    return matchCount >= 4 && matchCount > Math.min(candidateWord.length, originalWord.length) * 0.5;
  }));
};

export const isValidHint = (value, originalWord) => {
  const hint = normalize(value);
  const original = normalize(originalWord);

  return hint.length >= 3 &&
    hint.length <= 48 &&
    /^[\p{L}\p{M}\s'-]+$/u.test(hint) &&
    !STOPWORDS.has(hint) &&
    !hint.includes(original) &&
    !original.includes(hint) &&
    !isTooSimilar(hint, original);
};

export const parseGeneratedHints = (text, originalWord, count) => {
  if (typeof text !== 'string') return [];

  const candidates = text
    .replace(/```(?:json)?/giu, '')
    .replace(/[\[\]{}]/gu, '')
    .split(/[\n,;]+/u)
    .map(value => normalize(value.replace(/^\s*(?:[-*•]|\d+[.)-])\s*/u, '')))
    .filter(Boolean);

  return [...new Set(candidates.filter(value => isValidHint(value, originalWord)))].slice(0, count);
};

const getGenerator = async onProgress => {
  if (!generatorPromise) {
    generatorPromise = (async () => {
      const { env, pipeline } = await import(/* @vite-ignore */ TRANSFORMERS_MODULE_URL);
      env.useBrowserCache = true;
      env.useWasmCache = true;

      const device = typeof navigator !== 'undefined' && navigator.gpu ? 'webgpu' : 'wasm';

      try {
        return await pipeline('text-generation', MODEL_ID, {
          device,
          dtype: device === 'webgpu' ? 'q4f16' : 'q4',
          progress_callback: onProgress
        });
      } catch (error) {
        if (device !== 'webgpu') throw error;

        return pipeline('text-generation', MODEL_ID, {
          device: 'wasm',
          dtype: 'q4',
          progress_callback: onProgress
        });
      }
    })().catch(error => {
      generatorPromise = null;
      throw error;
    });
  }

  return generatorPromise;
};

const extractGeneratedText = output => {
  const generated = output?.[0]?.generated_text;

  if (typeof generated === 'string') return generated;
  if (Array.isArray(generated)) return generated.at(-1)?.content || '';

  return '';
};

const generateBatch = async (generator, word, count, retry = false) => {
  const messages = [
    {
      role: 'system',
      content: 'Sos un generador de pistas para un juego social en español rioplatense. Proponé asociaciones creativas e indirectas, no sinónimos ni definiciones. Las pistas deben ser palabras o expresiones breves que permitan conectar mentalmente con el concepto en dos o tres pasos. No expliques nada.'
    },
    {
      role: 'user',
      content: retry
        ? `Concepto: "${word}". Generá ${count} asociaciones NUEVAS y diferentes de las anteriores. Respondé solamente con una asociación por línea, sin numeración.`
        : `Concepto: "${word}". Generá ${count} asociaciones indirectas de una a tres palabras. Evitá sinónimos, traducciones, variantes de la misma palabra y pistas demasiado obvias. Respondé solamente con una asociación por línea, sin numeración.`
    }
  ];

  const output = await generator(messages, {
    max_new_tokens: Math.min(96, count * 16 + 16),
    do_sample: true,
    temperature: 0.9,
    top_p: 0.92,
    repetition_penalty: 1.12
  });

  return parseGeneratedHints(extractGeneratedText(output), word, count);
};

export const generateHints = async (word, count = 1, onProgress) => {
  if (!word || count <= 0) return [];

  try {
    const generator = await getGenerator(onProgress);
    const results = await generateBatch(generator, word, count);

    if (results.length >= count) return results;

    const additional = await generateBatch(generator, word, count - results.length, true);

    return [...new Set([...results, ...additional])].slice(0, count);
  } catch (error) {
    console.warn('Local hint generation failed:', error);
    return [];
  }
};
