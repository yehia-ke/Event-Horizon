import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../api/client'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser } from '../../api/auth'
import DashboardLayout from '../Student/components/DashboardLayout'
import Button from '@mui/material/Button'
import { useTheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Switch from '@mui/material/Switch'
import Grid2 from '@mui/material/Grid2'
import Divider from '@mui/material/Divider'
import CircularProgress from '@mui/material/CircularProgress'
import LinearProgress from '@mui/material/LinearProgress'
import Avatar from '@mui/material/Avatar'
import Tooltip from '@mui/material/Tooltip'
import HowToVoteIcon from '@mui/icons-material/HowToVote'
import AutorenewIcon from '@mui/icons-material/Autorenew'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined'
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined'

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

type UserSummary = { id?: string; role?: string } | null
type CurrentUserResponse = { user?: UserSummary } | UserSummary | null | undefined

function isUserEnvelope(payload: CurrentUserResponse): payload is { user?: UserSummary } {
  return Boolean(payload && typeof payload === 'object' && 'user' in payload)
}

export default function VendorPolls() {
  const theme = useTheme()
  const isLight = theme.palette.mode === 'light'
  const [polls, setPolls] = useState<Poll[]>([])
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [user, setUser] = useState<UserSummary>(null)
  const navigate = useNavigate()
  const isMountedRef = useRef(true)

  const tokens = {
    pageBg: isLight ? '#f7f9fc' : theme.palette.background.default,
    heroBg: isLight
      ? 'linear-gradient(135deg, #ffffff 0%, #eef2ff 100%)'
      : 'linear-gradient(135deg, rgba(10, 10, 22, 0.85) 0%, rgba(32, 25, 58, 0.9) 100%)',
    cardBg: isLight ? '#ffffff' : 'rgba(5, 7, 10, 0.85)',
    border: isLight ? 'rgba(15,23,42,0.08)' : 'rgba(107, 89, 170, 0.4)',
    muted: isLight ? '#475569' : 'rgba(226, 222, 255, 0.78)',
    statBg: isLight ? '#f8fafc' : 'rgba(15,23,42,0.5)',
    optionBg: isLight ? '#fdfcfb' : 'rgba(15,23,42,0.4)',
    optionHoverBg: isLight ? '#f5f3ff' : 'rgba(99,102,241,0.18)',
    selectedBg: isLight ? 'rgba(16,185,129,0.08)' : 'rgba(16,185,129,0.18)',
    selectedBorder: isLight ? 'rgba(16,185,129,0.5)' : 'rgba(74, 222, 128, 0.6)',
    chipBorder: isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.15)',
    shadow: isLight ? '0 24px 55px rgba(15,23,42,0.08)' : '0 25px 50px rgba(5,5,15,0.75)'
  }

  const vendorColors = ['#7c3aed', '#06b6d4', '#f97316', '#ef4444', '#10b981', '#f43f5e', '#60a5fa']

  const getStatusVisuals = (status?: string) => {
    const key = (status || 'unknown').toLowerCase()
    switch (key) {
      case 'open':
        return {
          label: 'Open',
          color: isLight ? '#166534' : '#bbf7d0',
          bg: isLight ? 'rgba(22, 101, 52, 0.12)' : 'rgba(22, 163, 74, 0.25)',
          border: isLight ? 'rgba(74, 222, 128, 0.35)' : 'rgba(74, 222, 128, 0.45)'
        }
      case 'closed':
        return {
          label: 'Closed',
          color: isLight ? '#9a3412' : '#fed7aa',
          bg: isLight ? 'rgba(251, 146, 60, 0.12)' : 'rgba(251, 146, 60, 0.25)',
          border: isLight ? 'rgba(251, 146, 60, 0.35)' : 'rgba(251, 146, 60, 0.45)'
        }
      case 'upcoming':
        return {
          label: 'Upcoming',
          color: isLight ? '#1d4ed8' : '#bfdbfe',
          bg: isLight ? 'rgba(59,130,246,0.12)' : 'rgba(59,130,246,0.25)',
          border: isLight ? 'rgba(59,130,246,0.3)' : 'rgba(59,130,246,0.4)'
        }
      default:
        return {
          label: status || 'Unknown',
          color: isLight ? '#475569' : '#cbd5f5',
          bg: isLight ? 'rgba(148,163,184,0.15)' : 'rgba(148,163,184,0.25)',
          border: isLight ? 'rgba(148,163,184,0.35)' : 'rgba(148,163,184,0.45)'
        }
    }
  }

  const isVotingRole = useMemo(() => {
    const role = (user?.role || '').toLowerCase()
    return ['student', 'staff', 'professor', 'ta'].includes(role)
  }, [user])

  const pollStats = useMemo(() => {
    const totalPolls = polls.length
    const openPolls = polls.filter(p => (p.status || '').toLowerCase() === 'open').length
    const totalVendors = polls.reduce((sum, poll) => sum + (poll.vendorRequests?.length || 0), 0)
    const totalVotes = polls.reduce((sum, poll) => {
      const counts = Object.values(poll.voteCounts || {})
      return sum + counts.reduce((inner, value) => inner + value, 0)
    }, 0)
    return { totalPolls, openPolls, totalVendors, totalVotes }
  }, [polls])

  useEffect(() => {
    let mounted = true
    getCurrentUser()
      .then(res => {
        if (!mounted) return
        const payload = (res as CurrentUserResponse) ?? null
        let extracted: UserSummary = null
        if (isUserEnvelope(payload)) {
          extracted = payload.user ?? null
        } else {
          extracted = (payload ?? null) as UserSummary
        }
        setUser(extracted)
      })
      .catch(() => { if (mounted) setUser(null) })
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const loadPolls = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false
    if (!isMountedRef.current) return
    if (!silent) setLoading(true)
    try {
      const data = await api('/api/polls') as Poll[]
      if (isMountedRef.current) {
        setPolls(data)
      }
    } catch (err) {
      console.error('Error loading polls', err)
    } finally {
      if (!silent && isMountedRef.current) {
        setLoading(false)
      }
    }
  }, [isMountedRef])

  useEffect(() => {
    loadPolls()
  }, [loadPolls])

  useEffect(() => {
    if (!autoRefresh) return
    const intervalId = window.setInterval(() => {
      loadPolls({ silent: true })
    }, 10000)
    return () => clearInterval(intervalId)
  }, [autoRefresh, loadPolls])

  const refreshNow = useCallback(async (options?: { silent?: boolean }) => {
    await loadPolls(options)
  }, [loadPolls])

  async function vote(pollId: string, vendorRequestId: string | null) {
    try {
      // optimistic update
      setPolls(prev => prev.map(p => {
        if (p._id !== pollId) return p
        const prevMy = p.myVote || null
        const counts = { ...(p.voteCounts || {}) }
        if (vendorRequestId === null) {
          if (prevMy) counts[prevMy] = Math.max(0, (counts[prevMy] || 1) - 1)
          return { ...p, voteCounts: counts, myVote: null }
        }
        if (prevMy) counts[prevMy] = Math.max(0, (counts[prevMy] || 1) - 1)
        counts[vendorRequestId] = (counts[vendorRequestId] || 0) + 1
        return { ...p, voteCounts: counts, myVote: vendorRequestId }
      }))

      await api(`/api/polls/${pollId}/vote`, { method: 'POST', body: { vendorRequestId } })
      // re-sync with server to ensure counts match authoritative source
      await refreshNow({ silent: true })
    } catch (err) {
      console.error('Vote failed', err)
      alert('Vote failed: ' + (err as Error).message)
      await refreshNow()
    }
  }

  // utility: compute vote totals and percentages per vendor for a poll
  function computeVoteStats(p: Poll) {
    const counts = p.voteCounts || {}
    const vendors = p.vendorRequests || []
    const totals = vendors.map(v => ({ id: v._id, name: v.companyName || v.vendorId?.companyName || 'Vendor', count: counts[v._id] || 0 }))
    const totalVotes = totals.reduce((s, t) => s + t.count, 0)
    // if no votes yet, show equal distribution (but tinted very light)
    const stats = totals.map(t => ({ ...t, percent: totalVotes === 0 ? (100 / Math.max(1, totals.length)) : (t.count / Math.max(1, totalVotes) * 100) }))
    return { totals, totalVotes, stats }
  }

  // color palette for segments (soft, dashboard-friendly)
  const SEGMENT_COLORS = [
    theme.palette.primary.main,
    theme.palette.success.main,
    theme.palette.info.main,
    theme.palette.warning.main,
    theme.palette.error.main,
    theme.palette.secondary.main,
    theme.palette.grey[500],
  ]

  return (
    <DashboardLayout>
      <Box sx={{ bgcolor: tokens.pageBg, minHeight: '100vh', py: { xs: 3, md: 5 } }}>
        <Container maxWidth="xl">
          <Stack spacing={4}>
            <Card
              sx={{
                borderRadius: 4,
                background: tokens.heroBg,
                border: `1px solid ${tokens.border}`,
                boxShadow: tokens.shadow
              }}
            >
              <CardContent sx={{ p: { xs: 3, md: 0 } }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Box
                      sx={{
                        width: 60,
                        height: 60,
                        borderRadius: 3,
                        backgroundColor: isLight ? 'rgba(59,130,246,0.15)' : 'rgba(99,102,241,0.25)',
                        border: `1px solid ${tokens.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <HowToVoteIcon sx={{ fontSize: 32, color: theme.palette.primary.light }} />
                    </Box>
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 700 }}>
                        Vendor Polls
                      </Typography>
                      <Typography variant="body1" sx={{ color: tokens.muted }}>
                        Help select upcoming vendors with live community voting.
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', sm: 'center' }}>
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ border: `1px solid ${tokens.border}`, borderRadius: 999, px: 2, py: 0.5 }}>
                      <Switch size="small" checked={autoRefresh} onChange={(_event, checked) => setAutoRefresh(checked)} inputProps={{ 'aria-label': 'Toggle auto refresh' }} />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>Auto-refresh</Typography>
                    </Stack>
                    <Button variant="outlined" color="primary" onClick={() => navigate(-1)}>
                      Back
                    </Button>
                    <Button variant="contained" color="primary" startIcon={<AutorenewIcon />} onClick={() => refreshNow()} disabled={loading}>
                      Refresh
                    </Button>
                  </Stack>
                </Stack>
                <Grid2 container spacing={2} sx={{ mt: 3 }}>
                  {[
                    { label: 'Active Polls', value: pollStats.openPolls, sub: 'Open for voting now' },
                    { label: 'Total Polls', value: pollStats.totalPolls, sub: 'Published and archived' },
                    { label: 'Vendor Options', value: pollStats.totalVendors, sub: 'Choices under review' },
                    { label: 'Votes Cast', value: pollStats.totalVotes, sub: 'Across all polls' }
                  ].map(stat => (
                      <Grid2 size={{ xs: 6, md: 3 }} key={stat.label}>
                      <Box
                        sx={{
                          borderRadius: 3,
                          border: `1px solid ${tokens.border}`,
                          backgroundColor: tokens.statBg,
                          p: 2.5
                        }}
                      >
                        <Typography variant="overline" sx={{ color: tokens.muted, letterSpacing: 1 }}>
                          {stat.label}
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800 }}>
                          {stat.value}
                        </Typography>
                        <Typography variant="body2" sx={{ color: tokens.muted }}>
                          {stat.sub}
                        </Typography>
                      </Box>
                        </Grid2>
                      ))}
                      </Grid2>
              </CardContent>
            </Card>

            {loading ? (
              <Card sx={{ borderRadius: 4, border: `1px solid ${tokens.border}`, backgroundColor: tokens.cardBg }}>
                <CardContent sx={{ py: 6 }}>
                  <Stack spacing={2} alignItems="center">
                    <CircularProgress color="primary" />
                    <Typography variant="body2" sx={{ color: tokens.muted }}>Loading polls...</Typography>
                  </Stack>
                </CardContent>
              </Card>
            ) : polls.length === 0 ? (
              <Card sx={{ borderRadius: 4, border: `1px solid ${tokens.border}`, backgroundColor: tokens.cardBg }}>
                <CardContent sx={{ py: 5 }}>
                  <Stack spacing={1.5} alignItems="center">
                    <PeopleAltOutlinedIcon sx={{ fontSize: 42, color: tokens.muted }} />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>No polls available</Typography>
                    <Typography variant="body2" sx={{ color: tokens.muted, maxWidth: 460, textAlign: 'center' }}>
                      Once the events office publishes new vendor polls, they will appear here so you can cast your vote.
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            ) : (
              <Grid2 container spacing={3}>
                {polls.map(p => {
                  const statusVisual = getStatusVisuals(p.status)
                  const totalVotes = Object.values(p.voteCounts || {}).reduce((sum, value) => sum + value, 0)
                  const isOpen = (p.status || '').toLowerCase() === 'open'
                  return (
                    <Grid2 size={{ xs: 12 }} key={p._id}>
                      <Card
                        sx={{
                          borderRadius: 4,
                          border: `1px solid ${tokens.border}`,
                          backgroundColor: tokens.cardBg,
                          boxShadow: 'none'
                        }}
                      >
                        <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                {p.title}
                              </Typography>
                              <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1 }}>
                                {p.location && (
                                  <Chip icon={<PlaceOutlinedIcon />} label={p.location} size="small" variant="outlined" sx={{ borderColor: tokens.chipBorder }} />
                                )}
                                {p.durationWeeks && (
                                  <Chip icon={<AccessTimeOutlinedIcon />} label={`${p.durationWeeks} week${p.durationWeeks === 1 ? '' : 's'}`} size="small" variant="outlined" sx={{ borderColor: tokens.chipBorder }} />
                                )}
                                <Chip icon={<PeopleAltOutlinedIcon />} label={`${p.vendorRequests?.length || 0} option${(p.vendorRequests?.length || 0) === 1 ? '' : 's'}`} size="small" variant="outlined" sx={{ borderColor: tokens.chipBorder }} />
                              </Stack>
                            </Box>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Chip
                                label={statusVisual.label}
                                sx={{
                                  backgroundColor: statusVisual.bg,
                                  color: statusVisual.color,
                                  border: `1px solid ${statusVisual.border}`,
                                  fontWeight: 600
                                }}
                              />
                              <Typography variant="body2" sx={{ color: tokens.muted }}>
                                {totalVotes} vote{totalVotes === 1 ? '' : 's'} cast
                              </Typography>
                            </Stack>
                          </Stack>

                          {p.vendorRequests && p.vendorRequests.length > 0 ? (
                            <>
                              <Divider sx={{ my: 3, borderColor: tokens.border }} />
                              <Grid2 container spacing={2}>
                                {p.vendorRequests.map((v, idx) => {
                                  const vendorId = v._id
                                  const count = vendorId && p.voteCounts ? (p.voteCounts[vendorId] || 0) : 0
                                  const myVoted = vendorId ? p.myVote === vendorId : false
                                  const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
                                  const vendorName = v.companyName || v.vendorId?.companyName || 'Vendor'
                                  const initialsFromWords = vendorName
                                    .split(' ')
                                    .filter(Boolean)
                                    .map(word => word[0])
                                    .slice(0, 2)
                                    .join('')
                                    .toUpperCase()
                                  const initials = initialsFromWords || vendorName.slice(0, 2).toUpperCase() || 'VN'
                                  const vendorColor = vendorColors[idx % vendorColors.length]
                                  const canVote = Boolean(isVotingRole && isOpen)
                                  const handleKeyDown = (e: React.KeyboardEvent) => {
                                    if (!canVote) return
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault()
                                      vote(p._id, vendorId)
                                    }
                                  }
                                  return (
                                    <Grid2 size={{ xs: 12, md: 6 }} key={vendorId}>
                                      <Box
                                        role={canVote ? 'button' : undefined}
                                        tabIndex={canVote ? 0 : -1}
                                        onKeyDown={handleKeyDown}
                                        onClick={() => {
                                          if (canVote) {
                                            vote(p._id, vendorId)
                                          }
                                        }}
                                        sx={{
                                          borderRadius: 3,
                                          border: `1px solid ${myVoted ? tokens.selectedBorder : tokens.border}`,
                                          backgroundColor: myVoted ? tokens.selectedBg : tokens.optionBg,
                                          p: 2.5,
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: 1.5,
                                          transition: 'all 0.2s ease',
                                          cursor: canVote ? 'pointer' : 'default',
                                          '&:hover': {
                                            borderColor: myVoted ? tokens.selectedBorder : tokens.optionHoverBg,
                                            backgroundColor: myVoted ? tokens.selectedBg : tokens.optionHoverBg
                                          }
                                        }}
                                      >
                                        <Stack direction="row" spacing={2} alignItems="center">
                                          <Avatar sx={{ bgcolor: vendorColor, color: '#fff', fontWeight: 600 }}>
                                            {initials}
                                          </Avatar>
                                          <Box sx={{ flexGrow: 1 }}>
                                            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                              {vendorName}
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: tokens.muted }}>
                                              {v.vendorId?.contactEmail || 'No contact email'}
                                            </Typography>
                                          </Box>
                                          <Stack spacing={0.3} textAlign="right">
                                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                              {count}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: tokens.muted }}>
                                              {percent}%
                                            </Typography>
                                          </Stack>
                                        </Stack>
                                        <LinearProgress
                                          variant="determinate"
                                          value={percent}
                                          sx={{
                                            height: 6,
                                            borderRadius: 999,
                                            backgroundColor: isLight ? 'rgba(148,163,184,0.2)' : 'rgba(148,163,184,0.25)',
                                            '& .MuiLinearProgress-bar': {
                                              backgroundColor: vendorColor
                                            }
                                          }}
                                        />
                                        <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
                                          {myVoted && (
                                            <Chip label="Your vote" size="small" color="success" variant="outlined" />
                                          )}
                                          <Tooltip
                                            title={
                                              !user
                                                ? 'Login to vote'
                                                : !isVotingRole
                                                  ? 'Your role is view-only'
                                                  : !isOpen
                                                    ? 'Poll is closed'
                                                    : myVoted
                                                      ? 'Remove your vote'
                                                      : 'Vote for this vendor'
                                            }
                                          >
                                            <span>
                                              <Button
                                                size="small"
                                                variant={myVoted ? 'contained' : 'outlined'}
                                                color={myVoted ? 'success' : 'primary'}
                                                onClick={e => {
                                                  e.stopPropagation()
                                                  if (!user) return navigate('/login')
                                                  if (!isVotingRole || !isOpen) return
                                                  if (myVoted) {
                                                    vote(p._id, null)
                                                    return
                                                  }
                                                  vote(p._id, vendorId)
                                                }}
                                                disabled={!isOpen || (!!user && !isVotingRole)}
                                              >
                                                {myVoted ? 'Remove Vote' : 'Vote'}
                                              </Button>
                                            </span>
                                          </Tooltip>
                                        </Stack>
                                      </Box>
                                    </Grid2>
                                  )
                                })}
                              </Grid2>
                            </>
                          ) : (
                            <Typography variant="body2" sx={{ color: tokens.muted, mt: 3 }}>
                              No vendor submissions yet for this poll.
                            </Typography>
                          )}
                        </CardContent>
                      </Card>
                    </Grid2>
                  )
                })}
              </Grid2>
            )}
          </Stack>
        </Container>
      </Box>
    </DashboardLayout>
  )
}
