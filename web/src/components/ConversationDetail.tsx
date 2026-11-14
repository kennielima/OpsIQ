import { useState } from 'react'
import { AlertTriangle, CheckCircle, ChevronDown, ChevronUp, Copy } from 'lucide-react'
import { AlertBox } from './AlertBox'
import type { ConversationDetail, ConversationTurn } from '../types/api'

export function ConversationDetailView({ detail }: { detail: ConversationDetail }) {
  return (
    <div className="p-[26px]">
      <div className="text-[13px] text-ink-2 tabular-nums mb-5">
        Started {new Date(detail.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, {new Date(detail.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
      </div>
      <div className="flex flex-col gap-6">
        {(detail.turns ?? []).map((turn, i) => (
          <TurnDetail key={i} turn={turn} />
        ))}
      </div>
    </div>
  )
}

function TurnDetail({ turn }: { turn: ConversationTurn }) {
  const [showSources, setShowSources] = useState(false)
  const [copied, setCopied] = useState(false)
  const parts = turn.answer?.split(/(\[\d+\])/g) ?? []

  function handleCopy() {
    if (turn.answer) void navigator.clipboard.writeText(turn.answer)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <div className="bg-accent text-white px-4 py-[10px] rounded-2xl rounded-tr-sm max-w-[75%] text-[14px] leading-snug font-medium">
          {turn.question}
        </div>
      </div>

      {turn.answerFound ? (
        <div className="card p-5 shadow-[0_1px_4px_rgba(16,24,40,.10),_0_1px_2px_rgba(16,24,40,.06)]">
          <span className="inline-flex items-center gap-[7px] text-[12px] font-semibold text-ok-ink bg-ok-bg px-[10px] py-[5px] rounded-full mb-3">
            <CheckCircle size={13} strokeWidth={2} />
            Answer grounded in {turn.citationCount} source{turn.citationCount !== 1 ? 's' : ''}
          </span>
          <div className="text-answer leading-[1.65] text-ink max-w-[70ch]">
            {parts.map((part, i) => {
              const m = part.match(/^\[(\d+)\]$/)
              if (m) return <sup key={i} className="text-accent font-semibold text-[11px] leading-none px-px">[{m[1]}]</sup>
              return <span key={i}>{part}</span>
            })}
          </div>
          <div className="flex items-center gap-[6px] mt-4 pt-3 border-t border-line-soft">
            {turn.citations.length > 0 && (
              <button onClick={() => setShowSources(s => !s)} className="btn btn-ghost btn-sm">
                {showSources ? <ChevronUp size={14} strokeWidth={2} /> : <ChevronDown size={14} strokeWidth={2} />}
                {showSources ? 'Hide' : 'Show'} {turn.citations.length} source{turn.citations.length !== 1 ? 's' : ''}
              </button>
            )}
            <div className="flex-1" />
            <button onClick={handleCopy} className="btn btn-ghost btn-sm">
              <Copy size={14} strokeWidth={1.75} />{copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          {showSources && turn.citations.length > 0 && (
            <div className="grid gap-3 mt-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
              {turn.citations.map(c => (
                <div key={c.rank} className="rounded-sm border border-line bg-[#FAFBFC] p-4 flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-tint text-accent font-semibold text-[12px] grid place-items-center flex-none">{c.rank + 1}</div>
                    <span className="font-semibold text-[13px] text-ink leading-snug">{c.documentTitle ?? `Document ${c.rank + 1}`}</span>
                  </div>
                  {c.content && <p className="text-[12.5px] text-ink-2 leading-relaxed line-clamp-3">"{c.content.trim().slice(0, 200)}{c.content.trim().length > 200 ? '…' : ''}"</p>}
                  <p className="text-[11.5px] text-ink-2">{c.visibility ?? 'Internal'}{c.uploadedAt ? ` · ${new Date(c.uploadedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="card p-5 shadow-[0_1px_4px_rgba(16,24,40,.10),_0_1px_2px_rgba(16,24,40,.06)]">
          <AlertBox icon={<AlertTriangle size={20} strokeWidth={2} />} title="No answer found">
            Nothing in the workspace's documents was close enough to cite.
          </AlertBox>
        </div>
      )}
    </div>
  )
}
