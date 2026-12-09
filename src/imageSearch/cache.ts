import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type CorpusEmbedding = { id: number; description: string; vector: number[] }

const embeddings = createSlice({
  name: 'corpusEmbeddings',
  initialState: {} as Record<number, CorpusEmbedding>,
  reducers: {
    rememberCorpusEmbeddings(state, action: PayloadAction<CorpusEmbedding[]>) {
      for (const entry of action.payload) state[entry.id] = entry
    },
  },
})

export const { rememberCorpusEmbeddings } = embeddings.actions
export default embeddings.reducer
