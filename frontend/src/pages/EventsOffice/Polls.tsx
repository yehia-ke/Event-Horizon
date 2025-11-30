import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { api } from '../../api/client'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser } from '../../api/auth'
import PageContainer from './components/PageContainer'
import { useTheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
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
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'

// Icons
import HowToVoteIcon from '@mui/icons-material/HowToVote'
import AutorenewIcon from '@mui/icons-material/Autorenew'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined'
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined'
import AddIcon from '@mui/icons-material/Add'
import BarChartIcon from '@mui/icons-material/BarChart'
import DeleteIcon from '@mui/icons-material/Delete'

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
  voteCounts?: { [vendorRequestId: string]: number }
  myVote?: string | null
}

export default function Polls() {
  const theme = useTheme()
  const isLight = theme.palette.mode === 'light'
  const [polls, setPolls] = useState<Poll[]>([])
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [showAggregate, setShowAggregate] = useState(false)
  const [creating, setCreating] = useState(false)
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

  async function createPolls() {
    try {
      setCreating(true)
      await api('/api/polls/create-from-apps', { method: 'POST' })
      navigate('/events-office/polls')
      await refreshNow()
    } catch (err) {
      console.error('Error creating polls', err)
      alert('Error creating polls: ' + (err as Error).message)
    } finally {
      setCreating(false)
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

  return (
    <PageContainer
      title="Polls"
      breadcrumbs={[{ title: 'Dashboard', href: '/events-office' }, { title: 'Polls' }]}
    >
      <Box sx={{ bgcolor: tokens.pageBg, minHeight: '100vh', pb: 5 }}>
        <Stack spacing={4}>
          <Card
            sx={{
              borderRadius: 4,
              background: tokens.heroBg,
              border: '1px solid ' + tokens.border,
              boxShadow: tokens.shadow
            }}
          >
            <CardContent sx={{ p: { xs: 3, md: 4 } }}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box
                    sx={{
                      width: 60,
                      height: 60,
                      borderRadius: 3,
                      backgroundColor: isLight ? 'rgba(59,130,246,0.15)' : 'rgba(99,102,241,0.25)',
                      border: '1px solid ' + tokens.border,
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
                      Manage and monitor vendor polls.
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', sm: 'center' }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ border: '1px solid ' + tokens.border, borderRadius: 999, px: 2, py: 0.5 }}>
                    <Switch size="small" checked={autoRefresh} onChange={(_event, checked) => setAutoRefresh(checked)} inputProps={{ 'aria-label': 'Toggle auto refresh' }} />
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>Auto-refresh</Typography>
                  </Stack>
                  <Button variant="contained" color="primary" startIcon={<AutorenewIcon />} onClick={() => refreshNow()} disabled={loading}>
                    Refresh
                  </Button>
                </Stack>
              </Stack>

              <Divider sx={{ my: 3, borderColor: tokens.border }} />

              <Stack direction="row" spacing={2} flexWrap="wrap">
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<AddIcon />}
                  onClick={createPolls}
                  disabled={creating}
                >
                  {creating ? 'Creating...' : 'Create Polls'}
                </Button>
                <Button
                  variant="outlined"
                  color="secondary"
                  startIcon={<BarChartIcon />}
                  onClick={() => setShowAggregate(s => !s)}
                >
                  {showAggregate ? 'Show Polls' : 'Show Aggregate'}
                </Button>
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
                        border: '1px solid ' + tokens.border,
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
            <Card sx={{ borderRadius: 4, border: '1px solid ' + tokens.border, backgroundColor: tokens.cardBg }}>
              <CardContent sx={{ py: 6 }}>
                <Stack spacing={2} alignItems="center">
                  <CircularProgress color="primary" />
                  <Typography variant="body2" sx={{ color: tokens.muted }}>Loading polls...</Typography>
                </Stack>
              </CardContent>
            </Card>
          ) : polls.length === 0 ? (
            <Card sx={{ borderRadius: 4, border: '1px solid ' + tokens.border, backgroundColor: tokens.cardBg }}>
              <CardContent sx={{ py: 5 }}>
                <Stack spacing={1.5} alignItems="center">
                  <PeopleAltOutlinedIcon sx={{ fontSize: 42, color: tokens.muted }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>No polls available</Typography>
                  <Typography variant="body2" sx={{ color: tokens.muted, maxWidth: 460, textAlign: 'center' }}>
                    Create new polls to start gathering votes.
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          ) : (
            <Box>
              {showAggregate ? (
                <Card sx={{ borderRadius: 4, border: '1px solid ' + tokens.border, backgroundColor: tokens.cardBg }}>
                  <CardContent>
                    <AggregateChart data={aggregateByLocation()} tokens={tokens} colors={vendorColors} />
                  </CardContent>
                </Card>
              ) : (
                <Grid2 container spacing={3}>
                  {polls.map(p => {
                    const statusVisual = getStatusVisuals(p.status)
                    const totalVotes = Object.values(p.voteCounts || {}).reduce((sum, value) => sum + value, 0)
                    return (
                      <Grid2 size={{ xs: 12 }} key={p._id}>
                        <Card
                          sx={{
                            borderRadius: 4,
                            border: '1px solid ' + tokens.border,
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
                                    border: '1px solid ' + statusVisual.border,
                                    fontWeight: 600
                                  }}
                                />
                                <IconButton onClick={() => handleDelete(p._id)} color="error" size="small">
                                  <DeleteIcon />
                                </IconButton>
                              </Stack>
                            </Stack>

                            {p.vendorRequests && p.vendorRequests.length > 0 ? (
                              <>
                                <Divider sx={{ my: 3, borderColor: tokens.border }} />
                                <Grid2 container spacing={2}>
                                  {p.vendorRequests.map((v, idx) => {
                                    const vendorId = v._id
                                    const count = vendorId && p.voteCounts ? (p.voteCounts[vendorId] || 0) : 0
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

                                    return (
                                      <Grid2 size={{ xs: 12, md: 6 }} key={vendorId}>
                                        <Box
                                          sx={{
                                            borderRadius: 3,
                                            border: `1px solid ${tokens.border}`,
                                            backgroundColor: tokens.optionBg,
                                            p: 2.5,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 1.5,
                                            transition: 'all 0.2s ease'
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
            </Box>
          )}
        </Stack>
      </Box>
    </PageContainer>
  )
}

function AggregateChart({ data, tokens, colors }: { data: Array<{ location: string; count: number }>, tokens: any, colors: string[] }) {
  const max = Math.max(...data.map(d => d.count), 1)

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Aggregate Statistics</Typography>
          <Typography variant="body2" sx={{ color: tokens.muted }}>Distribution of vendors across different event locations</Typography>
        </Box>
      </Stack>

      <Box sx={{
        height: 400,
        display: 'flex',
        alignItems: 'flex-end',
        gap: 2,
        px: 2,
        borderBottom: '2px solid ' + tokens.border,
        position: 'relative'
      }}>
        {/* Y-axis grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
          <Box
            key={tick}
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: `${tick * 100}%`,
              borderTop: '1px dashed ' + tokens.border,
              opacity: 0.5,
              zIndex: 0
            }}
          />
        ))}

        {data.map((d, i) => {
          const heightPercent = (d.count / max) * 100
          const color = colors[i % colors.length]

          return (
            <Box key={d.location} sx={{ flex: 1, height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 1 }}>
              <Tooltip title={<Typography variant="body2">{d.location}: <b>{d.count} vendors</b></Typography>} arrow placement="top">
                <Box
                  sx={{
                    width: '100%',
                    maxWidth: 80,
                    height: `${heightPercent}%`,
                    background: `linear-gradient(180deg, ${color} 0%, ${color}99 100%)`,
                    borderRadius: '12px 12px 0 0',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative',
                    cursor: 'pointer',
                    '&:hover': {
                      opacity: 0.9,
                      transform: 'scaleY(1.02)',
                      boxShadow: `0 0 20px ${color}40`
                    }
                  }}
                >
                  {heightPercent > 15 && (
                    <Typography
                      variant="h6"
                      sx={{
                        color: '#fff',
                        fontWeight: 700,
                        textAlign: 'center',
                        mt: 2,
                        textShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}
                    >
                      {d.count}
                    </Typography>
                  )}
                </Box>
              </Tooltip>
            </Box>
          )
        })}
      </Box>

      {/* Labels Area */}
      <Box sx={{ display: 'flex', gap: 2, px: 2, mt: 2 }}>
        {data.map((d) => (
          <Box key={d.location} sx={{ flex: 1, textAlign: 'center' }}>
            <Typography
              variant="caption"
              sx={{
                color: tokens.muted,
                fontWeight: 600,
                display: 'block',
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {d.location}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  )
}
