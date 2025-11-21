import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { useNavigate } from 'react-router-dom'

interface Poll {
  _id: string
  title: string
  eventId?: { eventName?: string; startTime?: string; endTime?: string }
  durationWeeks?: number
  location?: string
  vendorRequests?: Array<{
    _id: string
    companyName?: string
    vendorId?: { companyName?: string; contactEmail?: string }
  }>
  status?: string
  createdAt?: string
}

export default function Polls() {
  const [polls, setPolls] = useState<Poll[]>([])
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [showAggregate, setShowAggregate] = useState(false)
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true)
        const data = await api('/api/polls') as Poll[]
        setPolls(data)
      } catch (err) {
        console.error('Error loading polls', err)
      } finally {
        setLoading(false)
      }
    }
    fetch()

    // Auto-refresh interval
    let id: number | undefined
    if (autoRefresh) {
      id = window.setInterval(() => fetch(), 10000) // every 10s
    }

    return () => { if (id) clearInterval(id) }
  }, [autoRefresh])

  async function refreshNow() {
    try {
      setLoading(true)
      const data = await api('/api/polls') as Poll[]
      setPolls(data)
    } catch (err) {
      console.error('Error loading polls', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(pollId: string) {
    if (!confirm('Delete this poll? This cannot be undone.')) return
    try {
      await api(`/api/polls/${pollId}`, { method: 'DELETE' })
      setPolls(prev => prev.filter(p => p._id !== pollId))
    } catch (err) {
      console.error('Error deleting poll', err)
      alert('Failed to delete poll: ' + (err as Error).message)
    }
  }

  // Aggregate data by location for merged diagram
  const aggregateByLocation = () => {
    const map = new Map<string, number>()
    for (const p of polls) {
      const loc = p.location || 'Unknown'
      const count = p.vendorRequests?.length || 0
      map.set(loc, (map.get(loc) || 0) + count)
    }
    return Array.from(map.entries()).map(([location, count]) => ({ location, count }))
  }
  async function createPolls() {
    try {
      setCreating(true)
      await api('/api/polls/create-from-apps', { method: 'POST' })
      navigate('/events-office/polls')
      // Refresh list after creation
      await refreshNow()
    } catch (err) {
      console.error('Error creating polls', err)
      alert('Error creating polls: ' + (err as Error).message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Vendor Polls</h1>
          <button onClick={() => navigate('/events-office')} className="px-4 py-2 bg-gray-700 text-white rounded">Back</button>
        </div>

        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <button onClick={createPolls} className="px-3 py-1 bg-[#10b981] text-white rounded" disabled={creating}>{creating ? 'Creating...' : 'Create Polls'}</button>
              <button onClick={() => setShowAggregate(s => !s)} className="px-3 py-1 bg-[#271E37] text-white rounded">{showAggregate ? 'Show Polls' : 'Show Aggregate'}</button>
              <button onClick={refreshNow} className="px-3 py-1 bg-[#7c3aed] text-white rounded">Refresh</button>
              <label className="text-sm text-gray-300 ml-3 items-center inline-flex gap-2"><input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} /> Auto-refresh</label>
            </div>
            <div className="text-sm text-gray-400">Updated: {new Date().toLocaleTimeString()}</div>
          </div>

          {loading ? (
            <p className="text-gray-300">Loading...</p>
          ) : polls.length === 0 ? (
            <p className="text-gray-300">No polls found.</p>
          ) : (
            <div>
              {showAggregate ? (
                <AggregateChart data={aggregateByLocation()} />
              ) : (
                <div className="space-y-4">
                  {polls.map(p => (
                    <div key={p._id} className="bg-[#271E37] p-4 rounded">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="text-lg text-[#a78bfa] font-semibold">{p.title}</h3>
                          <p className="text-sm text-gray-400">Status: {p.status}</p>
                          {p.location && <p className="text-sm text-gray-400">Location: {p.location}</p>}
                          {p.durationWeeks && <p className="text-sm text-gray-400">Duration: {p.durationWeeks} weeks</p>}
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-400">Options: {p.vendorRequests?.length || 0}</p>
                          <div className="mt-2 flex gap-2 justify-end">
                            <button onClick={() => handleDelete(p._id)} className="px-3 py-1 bg-red-600 text-white rounded">Delete</button>
                          </div>
                        </div>
                      </div>

                      {p.vendorRequests && p.vendorRequests.length > 0 && (
                        <div className="mt-3">
                          <div className="w-full bg-[#0f0c12] rounded overflow-hidden border border-[#2f2542] p-1">
                            <div className="flex h-12 rounded" style={{ gap: '2px' }}>
                              {p.vendorRequests.map((v, idx) => {
                                const total = p.vendorRequests ? p.vendorRequests.length : 1
                                const widthPercent = `${100 / total}%`
                                const colors = ['#7c3aed', '#06b6d4', '#f97316', '#ef4444', '#10b981', '#f43f5e', '#60a5fa']
                                const bg = colors[idx % colors.length]
                                const name = v.companyName || v.vendorId?.companyName || 'Vendor'
                                const initials = name.split(' ').map(s => s[0]).slice(0,2).join('').toUpperCase()
                                return (
                                  <div key={v._id} title={name}
                                    style={{ flexBasis: widthPercent, background: bg }}
                                    className="flex items-center justify-center text-sm font-semibold text-white">
                                    {initials}
                                  </div>
                                )
                              })}
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="flex items-center space-x-3">
                              <p className="text-gray-300">Total Options:</p>
                              <p className="text-white font-bold text-lg">{p.vendorRequests.length}</p>
                            </div>

                            <div>
                              <p className="text-gray-400 mb-2">Vendors:</p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {p.vendorRequests.map(v => (
                                  <div key={v._id} className="bg-[#1a1629] p-2 rounded border border-[#3b2a5e]">
                                    <p className="text-white font-medium">{v.companyName || v.vendorId?.companyName || 'Vendor'}</p>
                                    <p className="text-sm text-gray-400">{v.vendorId?.contactEmail || ''}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function AggregateChart({ data }: { data: Array<{ location: string; count: number }> }) {
  const width = 800
  const height = 300
  const padding = 40
  const max = Math.max(...data.map(d => d.count), 1)
  const barWidth = data.length > 0 ? (width - padding * 2) / data.length : 0

  return (
    <div className="bg-[#271E37] p-4 rounded">
      <h3 className="text-lg text-[#a78bfa] font-semibold mb-2">Aggregate: Vendors per Station</h3>
      <svg width={width} height={height}>
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = padding + (1 - t) * (height - padding * 2)
          const val = Math.round(t * max)
          return (
            <g key={i}>
              <text x={8} y={y + 4} fill="#9ca3af" fontSize={12}>{val}</text>
              <line x1={padding} x2={width - padding} y1={y} y2={y} stroke="#2b2736" strokeWidth={1} />
            </g>
          )
        })}

        {data.map((d, i) => {
          const x = padding + i * barWidth + 8
          const h = (d.count / max) * (height - padding * 2)
          const y = padding + (height - padding * 2 - h)
          const colors = ['#7c3aed', '#06b6d4', '#f97316', '#ef4444', '#10b981', '#f43f5e', '#60a5fa']
          const color = colors[i % colors.length]
          return (
            <g key={d.location}>
              <rect x={x} y={y} width={barWidth - 16} height={h} fill={color} rx={4} />
              <text x={x + (barWidth - 16) / 2} y={height - padding + 16} fill="#e5e7eb" fontSize={12} textAnchor="middle">{d.location}</text>
              <text x={x + (barWidth - 16) / 2} y={y - 6} fill="#fff" fontSize={12} textAnchor="middle">{d.count}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

