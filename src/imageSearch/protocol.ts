import type { CorpusEmbedding } from './cache'

export type CorpusSearchInput = {
  file: File
  texts: Omit<CorpusEmbedding, 'vector'>[]
}

export type CorpusSearchOutput = {
  image: number[]
  texts: CorpusEmbedding[]
}

export type CorpusSearchResponse = { id: number } & (
  { result: CorpusSearchOutput } | { error: string }
)
