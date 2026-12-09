import type { CorpusSearchInput, CorpusSearchOutput, CorpusSearchResponse } from './protocol'

let worker: Worker | undefined
let sequence = 0

export function searchEmbeddings(input: CorpusSearchInput): Promise<CorpusSearchOutput> {
  const activeWorker = worker ??= new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' })
  const id = ++sequence
  return new Promise((resolve, reject) => {
    function cleanup() {
      activeWorker.removeEventListener('message', onMessage)
      activeWorker.removeEventListener('error', onError)
    }
    function onMessage(event: MessageEvent<CorpusSearchResponse>) {
      if (event.data.id !== id) return
      cleanup()
      if ('result' in event.data) resolve(event.data.result)
      else reject(new Error(event.data.error))
    }
    function onError(event: ErrorEvent) {
      cleanup()
      if (worker === activeWorker) {
        worker.terminate()
        worker = undefined
      }
      reject(new Error(event.message))
    }
    activeWorker.addEventListener('message', onMessage)
    activeWorker.addEventListener('error', onError)
    activeWorker.postMessage({ id, ...input })
  })
}

export function cosineSimilarity(left: number[], right: number[]): number {
  if (left.length !== right.length) return -1
  let dot = 0
  let leftLength = 0
  let rightLength = 0
  for (let i = 0; i < left.length; i++) {
    dot += left[i] * right[i]
    leftLength += left[i] ** 2
    rightLength += right[i] ** 2
  }
  return leftLength && rightLength ? dot / Math.sqrt(leftLength * rightLength) : -1
}
