import { useState, useRef, useEffect } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { documentsApi } from '../../api/documents'
import { queryKeys } from '../../lib/queryKeys'
import { Link } from '@tanstack/react-router'
import {
  Send, CheckCircle, Copy,
  AlertTriangle, FileSearch, FileText, Timer,
  ChevronDown, ChevronUp, SquarePen,
} from 'lucide-react'
import { queryApi } from '../../api/query'
import { conversationsApi } from '../../api/conversations'
import { HttpError } from '../../api/client'
import type { QueryResponse, Citation } from '../../types/api'
import { AlertBox } from '../../components/AlertBox'

const MAX_CHARS = 500

type Message = {
  question: string
  result: QueryResponse | null
  status: 'loading' | 'answer' | 'noanswer' | 'ratelimit' | 'error'
  error?: string
}

export function AskPage() {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [conversationId, setConversationId] = useState<string | undefined>(() =>
    sessionStorage.getItem('ask:conversationId') ?? undefined
  )
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (conversationId) sessionStorage.setItem('ask:conversationId', conversationId)
    else sessionStorage.removeItem('ask:conversationId')
  }, [conversationId])

  const { data: savedConvo } = useQuery({
    queryKey: queryKeys.conversations.detail(conversationId ?? ''),
    queryFn: () => conversationsApi.get(conversationId!),
    enabled: !!conversationId && messages.length === 0,
    staleTime: Infinity,
  })

  useEffect(() => {
    if (savedConvo && messages.length === 0) {
      setMessages(savedConvo.turns.map(t => ({
        question: t.question,
        status: t.answerFound ? 'answer' : 'noanswer',
        result: t.answerFound ? {
          answer: t.answer,
          citations: t.citations,
          conversationId: savedConvo.id,
        } as QueryResponse : null,
      })))
    }
  }, [savedConvo])

  const { mutate: ask, isPending } = useMutation({
    mutationFn: queryApi.ask,
    onSuccess: data => {
      setConversationId(data.conversationId)
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1
          ? { ...m, result: data, status: data.answerFound ? 'answer' : 'noanswer' }
          : m
      ))
    },
    onError: err => {
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1
          ? { ...m, status: err instanceof HttpError && err.status === 429 ? 'ratelimit' : 'error', error: err.message }
          : m
      ))
    },
  })

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const q = question.trim()
    if (!q || isPending) return
    setQuestion('')
    setMessages(prev => [...prev, { question: q, result: null, status: 'loading' }])
    ask({ question: q, conversationId })
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e as unknown as React.FormEvent)
    }
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="px-4 pt-6 pb-4 sm:px-10 sm:pt-8 border-b border-line flex-none flex items-center justify-between gap-4">
        <div>
          <h1 className="text-page-title">Ask</h1>
          <p className="text-body text-ink-2 mt-1">Ask a question and get an answer drawn only from your workspace's documents, with sources attached.</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => { setMessages([]); setConversationId(undefined); sessionStorage.removeItem('ask:conversationId') }}
            className="btn btn-secondary btn-sm flex-none"
          >
            <SquarePen size={15} strokeWidth={1.75} />New chat
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-10 py-6">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center pb-10">
            <div className="w-14 h-14 rounded-[14px] bg-tint text-accent grid place-items-center mb-4">
              <FileSearch size={26} strokeWidth={1.75} />
            </div>
            <h2 className="text-[17px] font-bold text-ink">Ask your first question</h2>
            <p className="text-body text-ink-2 mt-1 max-w-[40ch]">Answers are drawn only from your workspace documents, with sources cited.</p>
          </div>
        )}

        <div className="flex flex-col gap-6 max-w-[800px] mx-auto">
          {messages.map((msg, i) => (
            <ChatMessage key={i} msg={msg} />
          ))}
        </div>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex-none border-t border-line bg-bg px-4 sm:px-10 py-4">
        <form onSubmit={handleSubmit} className="max-w-[800px] mx-auto">
          <div className="card p-[14px] flex gap-3 items-end">
            <textarea
              ref={textareaRef}
              id="q"
              rows={1}
              className="inp flex-1 resize-none overflow-hidden border-none shadow-none p-0 focus:ring-0 bg-transparent"
              placeholder="Ask anything about your policies, runbooks, or procedures…"
              value={question}
              maxLength={MAX_CHARS}
              onChange={e => {
                setQuestion(e.target.value)
                e.target.style.height = 'auto'
                e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`
              }}
              onKeyDown={handleKeyDown}
            />
            <button
              type="submit"
              disabled={isPending || !question.trim()}
              className="btn btn-primary btn-sm flex-none self-end"
            >
              <Send size={15} strokeWidth={1.75} />
              {isPending ? 'Asking…' : 'Ask'}
            </button>
          </div>
          <p className="text-[11.5px] text-ink-2 mt-[6px] text-right tabular-nums">{question.length}/{MAX_CHARS} · Enter to send</p>
        </form>
      </div>
    </div>
  )
}

function ChatMessage({ msg }: { msg: Message }) {
  const [showSources, setShowSources] = useState(false)

  return (
    <div className="flex flex-col gap-3">
      {/* Question bubble */}
      <div className="flex justify-end">
        <div className="bg-accent text-white px-4 py-[10px] rounded-2xl rounded-tr-sm max-w-[75%] text-[14px] leading-snug font-medium">
          {msg.question}
        </div>
      </div>

      {/* Answer */}
      {msg.status === 'loading' && (
        <div className="card p-4 flex items-center gap-3 w-fit">
          <span className="text-[13px] text-ink-2">Thinking</span>
          <div className="flex gap-[5px] items-center">
            {[0, 1, 2].map(i => (
              <div key={i} className="w-[7px] h-[7px] rounded-full bg-accent/60 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      )}

      {msg.status === 'ratelimit' && (
        <div className="card p-5 shadow-[0_1px_4px_rgba(16,24,40,.10),_0_1px_2px_rgba(16,24,40,.06)]">
          <AlertBox icon={<Timer size={20} strokeWidth={2} />} title="Too many requests. Try again in a minute.">
            You've sent several questions in a short time. Nothing was lost.
          </AlertBox>
        </div>
      )}

      {msg.status === 'error' && (
        <div className="card p-5 shadow-[0_1px_4px_rgba(16,24,40,.10),_0_1px_2px_rgba(16,24,40,.06)]">
          <AlertBox icon={<AlertTriangle size={20} strokeWidth={2} />} title="Something went wrong">
            <p>{msg.error ?? 'The request failed. Try again.'}</p>
          </AlertBox>
        </div>
      )}

      {msg.status === 'noanswer' && (
        <div className="card p-5 shadow-[0_1px_4px_rgba(16,24,40,.10),_0_1px_2px_rgba(16,24,40,.06)]">
          <AlertBox icon={<AlertTriangle size={20} strokeWidth={2} />} title="I couldn't find this in your documents">
            <p>Nothing was close enough to cite. Try rephrasing or check that the document is uploaded and processed.</p>
            <div className="flex gap-[10px] mt-4 flex-wrap">
              <Link to="/documents" className="btn btn-primary btn-sm no-underline">
                <FileText size={15} strokeWidth={1.75} />View documents
              </Link>
            </div>
          </AlertBox>
        </div>
      )}

      {msg.status === 'answer' && msg.result && (
        <AnswerCard result={msg.result} showSources={showSources} onToggleSources={() => setShowSources(s => !s)} />
      )}
    </div>
  )
}

function AnswerCard({ result, showSources, onToggleSources }: {
  result: QueryResponse
  showSources: boolean
  onToggleSources: () => void
}) {
  const [copied, setCopied] = useState(false)
  const parts = result.answer?.split(/(\[\d+\])/g) ?? []

  function handleCopy() {
    if (result.answer) void navigator.clipboard.writeText(result.answer)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="card p-5 shadow-[0_1px_4px_rgba(16,24,40,.10),_0_1px_2px_rgba(16,24,40,.06)]">
      <span className="inline-flex items-center gap-[7px] text-[12px] font-semibold text-ok-ink bg-ok-bg px-[10px] py-[5px] rounded-full mb-3">
        <CheckCircle size={13} strokeWidth={2} />
        Answer grounded in {result.citations.length} source{result.citations.length !== 1 ? 's' : ''}
      </span>

      <div className="text-answer leading-[1.65] text-ink max-w-[70ch]">
        {parts.map((part, i) => {
          const m = part.match(/^\[(\d+)\]$/)
          if (m) return <sup key={i} className="text-accent font-semibold text-[11px] leading-none px-px">[{m[1]}]</sup>
          return <span key={i}>{part}</span>
        })}
      </div>

      <div className="flex items-center gap-[6px] mt-4 pt-3 border-t border-line-soft">
        {result.citations.length > 0 && (
          <button onClick={onToggleSources} className="btn btn-ghost btn-sm">
            {showSources ? <ChevronUp size={14} strokeWidth={2} /> : <ChevronDown size={14} strokeWidth={2} />}
            {showSources ? 'Hide' : 'Show'} {result.citations.length} source{result.citations.length !== 1 ? 's' : ''}
          </button>
        )}
        <div className="flex-1" />
        <button onClick={handleCopy} className="btn btn-ghost btn-sm">
          <Copy size={14} strokeWidth={1.75} />{copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {showSources && (
        <div className="grid gap-3 mt-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {result.citations.map(c => (
            <SourceCard key={c.rank} citation={c} />
          ))}
        </div>
      )}
    </div>
  )
}

function SourceCard({ citation: c }: { citation: Citation }) {
  const { data: docs = [] } = useQuery({
    queryKey: queryKeys.documents.list(),
    queryFn: documentsApi.list,
    staleTime: 5 * 60 * 1000,
  })

  const trimmed = c.content?.trim() ?? ''
  const snippet = trimmed.length > 180 ? trimmed.slice(0, 180).trimEnd() + '…' : trimmed

  return (
    <div className="rounded-sm border border-line bg-[#FAFBFC] p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-tint text-accent font-semibold text-[12px] grid place-items-center flex-none">
          {c.rank + 1}
        </div>
        <span className="font-semibold text-[13px] text-ink leading-snug">{c.documentTitle ?? `Document ${c.rank + 1}`}</span>
      </div>
      {snippet && (
        <p className="text-[12.5px] text-ink-2 leading-relaxed line-clamp-3">"{snippet}"</p>
      )}
      <p className="text-[11.5px] text-ink-2">
        {c.visibility ?? (docs.find(d => d.id === c.documentId)?.visibility ?? 'Internal')}
        {c.uploadedAt ? ` · ${new Date(c.uploadedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
      </p>
    </div>
  )
}
