# Local hint generation

Monofied generates hints in the player's browser with the Granite 4.0 350M instruct model through Transformers.js. The prompt and inference stay on the device; no Gemini, Hugging Face Inference API, API key, or Monofied hint proxy is used.

## Runtime

- Model: `onnx-community/granite-4.0-350m-ONNX-web`
- Runtime: Transformers.js 4.3.2, loaded as an ES module.
- Quantization: Q4F16 on WebGPU (approximately 350 MB of model weights) and Q4 on WASM (approximately 576 MB).
- Acceleration: WebGPU when available, WASM otherwise.
- Model and WASM assets use the browser Cache API.

The first use needs an Internet connection to download the runtime and model files. Once cached, the model can be reused without downloading those assets again, subject to browser storage limits and cache eviction. This does not guarantee offline availability on every device.

## Failure behavior

Hint generation is optional. If the model cannot load, the device lacks enough memory, or generation fails, the game continues without a hint. No external API fallback is attempted.

## PWA considerations

The model assets are cached independently through Transformers.js. The current application does not yet include a PWA manifest or service worker, so full offline application support is a separate task. For reliable offline hint generation, the PWA must also cache the Transformers.js runtime and retain the model cache.
