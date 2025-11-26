import React, { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser } from '../../api/auth'
import DashboardLayout from '../Student/components/DashboardLayout'
import Button from '@mui/material/Button'
import { useTheme } from '@mui/material/styles'

interface Poll {
  _id: string
  title: string
  durationWeeks?: number
  location?: string
  vendorRequests?: Array<{
    _id: string
    companyName?: string
    vendorId?: { companyName?: string; contactEmail?: string }
  }>
  status?: string
  voteCounts?: { [vendorRequestId: string]: number }
  myVote?: string | null
}

export default function VendorPolls() {
  const theme = useTheme()
  const [polls, setPolls] = useState<Poll[]>([])
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [user, setUser] = useState<{ id?: string; role?: string } | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    let mounted = true
    getCurrentUser()
      .then(res => { if (!mounted) return; const maybeUser = (res as any)?.user || res; setUser(maybeUser as any) })
      .catch(() => { if (mounted) setUser(null) })
    return () => { mounted = false }
  }, [])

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

    let id: number | undefined
    if (autoRefresh) {
      id = window.setInterval(() => fetch(), 10000)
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

  async function vote(pollId: string, vendorRequestId: string | null) {
    // optimistic update: update UI immediately while request runs
    try {
      setPolls(prev => prev.map(p => {
        if (p._id !== pollId) return p
        const prevMy = p.myVote || null
        const counts = { ...(p.voteCounts || {}) }
        if (vendorRequestId === null) {
          // unvote: remove previous vote
          if (prevMy) counts[prevMy] = Math.max(0, (counts[prevMy] || 1) - 1)
          return { ...p, voteCounts: counts, myVote: null }
        }
        // decrement previous vote
        if (prevMy) counts[prevMy] = Math.max(0, (counts[prevMy] || 1) - 1)
        // increment new vote
        counts[vendorRequestId] = (counts[vendorRequestId] || 0) + 1
        return { ...p, voteCounts: counts, myVote: vendorRequestId }
      }))

      await api(`/api/polls/${pollId}/vote`, { method: 'POST', body: { vendorRequestId } })
      // re-sync with server to ensure counts match authoritative source
      await refreshNow()
    } catch (err) {
      console.error('Vote failed', err)
      alert('Vote failed: ' + (err as Error).message)
      // revert optimistic update by reloading
      await refreshNow()
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold" style={{ color: theme.palette.primary.main }}>Vendor Polls</h1>
          <div className="flex gap-3">
            <Button variant="contained" color="primary" onClick={() => navigate(-1)} className="px-4 py-2">Back</Button>
            <Button variant="contained" color="primary" onClick={refreshNow} className="px-3 py-1">Refresh</Button>
            <label className="text-sm text-gray-300 ml-3 items-center inline-flex gap-2"><input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} /> Auto-refresh</label>
          </div>
        </div>

        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          {loading ? (
            <p className="text-gray-300">Loading...</p>
          ) : polls.length === 0 ? (
            <p className="text-gray-300">No polls found.</p>
          ) : (
            <div className="space-y-4">
              {polls.map(p => (
                <div key={p._id} className="bg-[#1a1629] bg-opacity-95 rounded-xl border border-[#271E37] p-4 shadow-xl">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-lg font-semibold" style={{ color: theme.palette.primary.main }}>{p.title}</h3>
                      <p className="text-sm text-gray-400">Status: {p.status}</p>
                      {p.location && <p className="text-sm text-gray-400">Location: {p.location}</p>}
                      {p.durationWeeks && <p className="text-sm text-gray-400">Duration: {p.durationWeeks} weeks</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-400">Options: {p.vendorRequests?.length || 0}</p>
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
                            {p.vendorRequests.map(v => {
                              const count = p.voteCounts && v._id ? (p.voteCounts[v._id] || 0) : 0
                              const myVoted = p.myVote && v._id ? p.myVote === v._id : false
                              // allow voting only if user role allowed AND poll is open
                              // and user hasn't already voted for a different vendor in this poll
                              const baseRoleAllowed = user && ['student', 'staff', 'ta', 'professor'].includes((user.role || '').toLowerCase())
                              const canVote = !!(baseRoleAllowed && p.status === 'open')
                              const handleKeyDown = (e: React.KeyboardEvent) => {
                                if (!canVote) return
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  vote(p._id, v._id)
                                }
                              }
                              return (
                                <div
                                  key={v._id}
                                  role={canVote ? 'button' : undefined}
                                  tabIndex={canVote ? 0 : -1}
                                  onKeyDown={handleKeyDown}
                                  onClick={() => { if (canVote) vote(p._id, v._id) }}
                                  className="bg-[#1a1629] bg-opacity-95 rounded-xl p-3 border border-[#271E37] flex items-center justify-between hover:shadow-2xl transition-all duration-200"
                                  style={{ cursor: canVote ? 'pointer' : 'default' }}
                                >
                                  <div>
                                    <p className="text-white font-medium">{v.companyName || v.vendorId?.companyName || 'Vendor'}</p>
                                    <p className="text-sm text-gray-400">{v.vendorId?.contactEmail || ''}</p>
                                  </div>
                                  <div className="ml-4 text-right flex items-center gap-3">
                                    <p className="text-sm text-gray-300">Votes: <span className="font-bold text-white">{count}</span></p>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        if (!user) return navigate('/login')
                                        // if already voted this vendor -> unvote
                                        if (myVoted) return vote(p._id, null)
                                        if (!baseRoleAllowed || p.status !== 'open') return
                                        vote(p._id, v._id)
                                      }}
                                      disabled={!baseRoleAllowed || p.status !== 'open'}
                                      title={!user ? 'Login to vote' : (!baseRoleAllowed ? 'Your role cannot vote' : (p.status !== 'open' ? 'Poll is closed' : 'Vote for this vendor'))}
                                      className={`mt-0 px-2 py-1 rounded text-white text-sm ${myVoted ? 'bg-green-600' : (baseRoleAllowed && p.status === 'open' ? 'bg-blue-600' : 'bg-gray-500 cursor-not-allowed')}`}
                                    >
                                      {myVoted ? 'Voted' : 'Vote'}
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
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
      </div>
    </DashboardLayout>
  )
}
