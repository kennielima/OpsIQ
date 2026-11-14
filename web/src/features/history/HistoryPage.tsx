import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, MessageSquare, ArrowLeft } from 'lucide-react'
import { conversationsApi } from '../../api/conversations'
import { queryKeys } from '../../lib/queryKeys'
import type { ConversationDetail } from '../../types/api'
import { ConversationDetailView } from '../../components/ConversationDetail'

export function HistoryPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const { data: convos = [], isLoading } = useQuery({
    queryKey: queryKeys.conversations.list(),
    queryFn: conversationsApi.list,
  })

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: queryKeys.conversations.detail(selectedId ?? ''),
    queryFn: () => conversationsApi.get(selectedId!),
    enabled: !!selectedId,
  })

  const filtered = convos.filter(c => c.question.toLowerCase().includes(search.toLowerCase()))

  return (
    <section className="px-4 py-6 pb-24 sm:px-10 sm:py-8 max-w-screen w-full">
      <div className="mb-6">
        <h1 className="text-page-title">History</h1>
        <p className="text-body text-ink-2 mt-1">Every question asked in your workspace, with the answer and sources that were given.</p>
      </div>

      <div className="grid gap-6 items-start grid-cols-1 sm:grid-cols-[300px_1fr]">
        {/* Left: list — hidden on mobile when a conversation is selected */}
        <div className={`card overflow-hidden flex flex-col gap-1 p-0 ${selectedId ? 'hidden sm:flex' : 'flex'}`}>
          <div className="relative p-3 border-b border-line">
            <Search size={16} className="absolute left-6 top-1/2 -translate-y-1/2 text-[#9AA3B2]" strokeWidth={1.75} />
            <input className="inp pl-[38px] shadow-[0_1px_4px_rgba(16,24,40,.10),_0_1px_2px_rgba(16,24,40,.06)]" placeholder="Search past questions" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <div className="flex flex-col max-h-[600px] overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
            ) : filtered.length === 0 ? (
              <p className="py-10 text-body text-ink-2 text-center">No questions yet.</p>
            ) : filtered.map(c => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`text-left border-l-[3px] px-4 py-[14px] w-full transition-colors border-b border-b-line last:border-b-0 rounded-sm ${selectedId === c.id
                  ? 'bg-tint border-l-accent'
                  : 'bg-transparent border-l-transparent hover:bg-[#FAFBFC]'
                  }`}
              >
                <div className="text-[13.5px] font-semibold text-ink leading-snug line-clamp-2">{c.question}</div>
                <div className="text-[12px] text-ink-2 mt-[5px] flex gap-[6px] items-center tabular-nums flex-wrap">
                  {c.answerFound
                    ? <span>{c.citationCount} source{c.citationCount !== 1 ? 's' : ''}</span>
                    : <span className="text-warn-ink font-medium">No answer found</span>
                  }
                  <span>·</span>
                  <span>{new Date(c.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · {new Date(c.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: detail — hidden on mobile when nothing selected */}
        <div className={`card min-h-[300px] ${!selectedId ? 'hidden sm:block' : 'block'}`}>
          {selectedId && (
            <button onClick={() => setSelectedId(null)} className="sm:hidden flex items-center gap-2 text-[13px] text-accent font-semibold px-5 pt-4 pb-0">
              <ArrowLeft size={15} strokeWidth={2} />Back
            </button>
          )}
          {!selectedId ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-8">
              <MessageSquare size={32} className="text-ink-2 mb-3" strokeWidth={1.75} />
              <p className="text-[15px] font-semibold text-ink">Select a question to view</p>
              <p className="text-body text-ink-2 mt-1">Choose a past question from the list to see the full answer and sources.</p>
            </div>
          ) : loadingDetail ? (
            <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
          ) : detail ? (
            <ConversationDetailView detail={detail} />
          ) : null}
        </div>
      </div>
    </section>
  )
}
