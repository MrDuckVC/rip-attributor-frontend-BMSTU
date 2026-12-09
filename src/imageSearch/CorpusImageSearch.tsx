import { useState } from 'react'
import { Button, Form } from 'react-bootstrap'
import { CorpusCard } from '../components/CorpusCard'
import type { Corpus } from '../modules/types'
import { useAppDispatch, useAppStore } from '../store/hooks'
import { rememberCorpusEmbeddings, type CorpusEmbedding } from './cache'
import { cosineSimilarity, searchEmbeddings } from './search'

// The demo images use a threshold of 0.515 on cosine similarity scaled to [0, 1].
const threshold = Number(import.meta.env.VITE_CORPUS_SEARCH_THRESHOLD || '0.515')
const topK = 2

export function CorpusImageSearch({ items, catalogSearch }: { items: Corpus[]; catalogSearch: string }) {
  const [results, setResults] = useState<Corpus[] | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const store = useAppStore()
  const dispatch = useAppDispatch()
  const searchable = items.flatMap(item => {
    const description = item.description_en?.trim()
    return description ? [{ id: item.id, description }] : []
  })

  async function search(file: File) {
    setPending(true)
    setResults(null)
    setError('')
    try {
      const cache = store.getState().corpusEmbeddings
      const texts = searchable.filter(item => cache[item.id]?.description !== item.description)
      const { image, texts: computed } = await searchEmbeddings({ file, texts })
      dispatch(rememberCorpusEmbeddings(computed))
      const embeddings: Record<number, CorpusEmbedding> = { ...cache, ...Object.fromEntries(computed.map(entry => [entry.id, entry])) }
      const scores = new Map(searchable.map(item => [item.id, (1 + cosineSimilarity(image, embeddings[item.id].vector)) / 2]))
      setResults(items
        .filter(item => (scores.get(item.id) ?? -1) >= threshold)
        .sort((a, b) => scores.get(b.id)! - scores.get(a.id)!)
        .slice(0, topK))
    } catch {
      setError('Не удалось обработать изображение. Проверьте файл и доступ к модели.')
    } finally {
      setPending(false)
    }
  }

  return <>
    <Form.Group controlId="corpus-search-image">
      <Form.Label>Поиск по изображению на этой странице</Form.Label>
      <Form.Control type="file" accept="image/*" disabled={pending || !searchable.length}
        onChange={event => {
          const input = event.currentTarget as HTMLInputElement
          const file = input.files?.[0]
          input.value = ''
          if (file) void search(file)
        }} />
    </Form.Group>
    {pending && <p role="status">Обработка изображения…</p>}
    {error && <p role="alert">{error}</p>}
    {results && <Button variant="link" onClick={() => setResults(null)}>Сбросить поиск по изображению</Button>}
    {!searchable.length && !!items.length && <p>На этой странице нет корпусов с английским описанием.</p>}
    <div className="authors-grid-container">
      {(results ?? items).map(corpus => <CorpusCard key={corpus.id} corpus={corpus} catalogSearch={catalogSearch} />)}
      {results?.length === 0 && <p role="status">Похожие корпусы не найдены</p>}
    </div>
  </>
}
