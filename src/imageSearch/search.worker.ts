import {
  AutoProcessor, AutoTokenizer, env, RawImage, SiglipTextModel, SiglipVisionModel,
} from '@huggingface/transformers'
import type { CorpusSearchInput, CorpusSearchResponse } from './protocol'

const modelID = 'Xenova/siglip-base-patch16-224'
env.allowLocalModels = false
if (env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads = 1

const options = { device: 'wasm', dtype: 'q8' } as const
const loadModels = () => Promise.all([
  AutoTokenizer.from_pretrained(modelID),
  AutoProcessor.from_pretrained(modelID),
  SiglipTextModel.from_pretrained(modelID, options),
  SiglipVisionModel.from_pretrained(modelID, options),
])

let models: ReturnType<typeof loadModels> | undefined
let queue = Promise.resolve()

self.addEventListener('message', (event: MessageEvent<CorpusSearchInput & { id: number }>) => {
  const { id, file, texts } = event.data
  queue = queue.then(async () => {
    try {
      models ??= loadModels().catch(error => {
        models = undefined
        throw error
      })
      const [tokenizer, processor, textModel, visionModel] = await models
      const image = await RawImage.read(file)
      const imageInputs = await processor(image)
      const { pooler_output: imageOutput } = await visionModel(imageInputs)
      const embeddings = []
      if (texts.length) {
        const input = tokenizer(texts.map(item => item.description), { padding: 'max_length', truncation: true })
        const { pooler_output: output } = await textModel(input)
        const width = output.dims[1]
        for (const [index, item] of texts.entries()) {
          embeddings.push({ ...item, vector: Array.from(output.data.slice(index * width, (index + 1) * width), Number) })
        }
      }
      const response: CorpusSearchResponse = {
        id, result: { image: Array.from(imageOutput.data, Number), texts: embeddings },
      }
      self.postMessage(response)
    } catch (error) {
      self.postMessage({ id, error: error instanceof Error ? error.message : String(error) } satisfies CorpusSearchResponse)
    }
  })
})
