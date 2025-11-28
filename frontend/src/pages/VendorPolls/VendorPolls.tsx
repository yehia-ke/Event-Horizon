import React, { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser } from '../../api/auth'
import DashboardLayout from '../Student/components/DashboardLayout'
import {
  Box,
  Stack,
  Typography,
  Button,
  Checkbox,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  IconButton,
  LinearProgress,
  Tooltip,
  CircularProgress,
  useTheme,
} from '@mui/material'
import RefreshIcon from '@mui/icons-material/Refresh'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import MailOutlineIcon from '@mui/icons-material/MailOutline'
import PhoneIcon from '@mui/icons-material/Phone'
import LanguageIcon from '@mui/icons-material/Language'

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
    let id: number | undefined
    const fetch = async () => {
      try {
        setLoading(true)
        const data = (await api('/api/polls')) as Poll[]
        setPolls(data)
      } catch (err) {
        console.error('Error loading polls', err)
      } finally {
        setLoading(false)
      }
    }

    fetch()

    if (autoRefresh) {
      id = window.setInterval(() => fetch(), 10000)
    }

    return () => { if (id) clearInterval(id) }
  }, [autoRefresh])

  async function refreshNow() {
    try {
      setLoading(true)
      const data = (await api('/api/polls')) as Poll[]
      setPolls(data)
    } catch (err) {
      console.error('Error loading polls', err)
    } finally {
      setLoading(false)
    }
  }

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
      await refreshNow()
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
      <Box maxWidth="lg" mx="auto" p={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" fontWeight={700} color="text.primary">Vendor Polls</Typography>

          <Stack direction="row" spacing={1} alignItems="center">
            <Button startIcon={<ArrowBackIcon />} variant="outlined" onClick={() => navigate(-1)}>Back</Button>
            <Button startIcon={<RefreshIcon />} variant="contained" onClick={refreshNow} color="primary">Refresh</Button>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Checkbox checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} />
              <Typography variant="body2" color="text.secondary">Auto-refresh</Typography>
            </Stack>
          </Stack>
        </Stack>

        <Card sx={{ borderRadius: 3, boxShadow: theme.shadows[2], background: theme.palette.background.paper }}>
          <CardContent>
            {loading ? (
              <Stack alignItems="center" py={6}>
                <CircularProgress />
                <Typography mt={2} color="text.secondary">Loading...</Typography>
              </Stack>
            ) : polls.length === 0 ? (
              <Stack alignItems="center" py={6}>
                <Typography color="text.secondary">No polls found.</Typography>
              </Stack>
            ) : (
              <Stack spacing={3}>
                {polls.map(p => {
                  const { totals, totalVotes, stats } = computeVoteStats(p)
                  return (
                    <Card key={p._id} variant="outlined" sx={{ borderRadius: 2, background: theme.palette.background.default }}>
                      <CardContent>
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={12} md={8}>
                            <Typography variant="h6" fontWeight={600} color="text.primary">{p.title}</Typography>
                            <Typography variant="body2" color="text.secondary">Status: {p.status || 'unknown'}</Typography>
                            {p.location && <Typography variant="body2" color="text.secondary">Location: {p.location}</Typography>}
                            {p.durationWeeks && <Typography variant="body2" color="text.secondary">Duration: {p.durationWeeks} weeks</Typography>}
                          </Grid>

                          <Grid item xs={12} md={4}>
                            <Typography variant="body2" color="text.secondary" textAlign={{ xs: 'left', md: 'right' }}>Options: {p.vendorRequests?.length || 0}</Typography>
                            <Typography variant="body2" color="text.secondary" textAlign={{ xs: 'left', md: 'right' }}>Total votes: {totalVotes}</Typography>
                          </Grid>
                        </Grid>

                        {/* proportional vote bar */}
                        <Box mt={2} borderRadius={2} overflow="hidden" sx={{ border: `1px solid ${theme.palette.divider}` }}>
                          <Box display="flex" height={36}>
                            {stats.map((s, idx) => {
                              const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length]
                              const opacity = totalVotes === 0 ? 0.15 : 1
                              return (
                                <Tooltip key={s.id} title={`${s.name}: ${s.count} vote${s.count !== 1 ? 's' : ''} (${s.percent.toFixed(1)}%)`}>
                                  <Box
                                    sx={{
                                      width: `${s.percent}%`,
                                      minWidth: '2%', // keeps tiny segments visible
                                      backgroundColor: color,
                                      opacity,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      color: theme.palette.getContrastText(color),
                                      fontWeight: 600,
                                      fontSize: '0.9rem',
                                      transition: 'width 400ms ease',
                                    }}
                                  >
                                    {/* show initials when segment small to avoid overflow */}
                                    <Box sx={{ px: 1, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      {s.percent >= 8 ? `${s.name} (${s.count})` : `${s.name.split(' ').map(t => t[0]).slice(0,2).join('')}`}
                                    </Box>
                                  </Box>
                                </Tooltip>
                              )
                            })}
                          </Box>
                        </Box>

                        {/* content below: counts + vendor list */}
                        {p.vendorRequests && p.vendorRequests.length > 0 && (
                          <Grid container spacing={2} mt={2}>
                            <Grid item xs={12} md={4}>
                              <Stack spacing={1}>
                                <Typography variant="body2" color="text.secondary">Total Options:</Typography>
                                <Typography variant="h6" fontWeight={700}>{p.vendorRequests.length}</Typography>
                              </Stack>
                            </Grid>

                            <Grid item xs={12} md={8}>
                              <List disablePadding>
                                {p.vendorRequests.map((v, idx) => {
                                  const count = (p.voteCounts && v._id) ? (p.voteCounts[v._id] || 0) : 0
                                  const myVoted = p.myVote && v._id ? p.myVote === v._id : false
                                  const baseRoleAllowed = user && ['student', 'staff', 'ta', 'professor'].includes((user.role || '').toLowerCase())
                                  const canVote = !!(baseRoleAllowed && p.status === 'open')

                                  const handleVoteClick = async (e: React.MouseEvent) => {
                                    e.stopPropagation()
                                    if (!user) return navigate('/login')
                                    if (myVoted) return vote(p._id, null)
                                    if (!baseRoleAllowed || p.status !== 'open') return
                                    vote(p._id, v._id)
                                  }

                                  return (
                                    <ListItem key={v._id} sx={{ background: theme.palette.background.paper, borderRadius: 1, mb: 1 }} secondaryAction={
                                      <Stack direction="row" spacing={1} alignItems="center">
                                        <Typography variant="body2" color="text.secondary">Votes: <Box component="span" fontWeight={700} color="text.primary">{count}</Box></Typography>
                                        <Button
                                          variant={myVoted ? 'contained' : 'outlined'}
                                          color={myVoted ? 'success' : 'primary'}
                                          size="small"
                                          onClick={handleVoteClick}
                                          disabled={!canVote}
                                        >
                                          {myVoted ? 'Voted' : 'Vote'}
                                        </Button>
                                      </Stack>
                                    }>
                                      <ListItemAvatar>
                                        <Avatar sx={{ bgcolor: SEGMENT_COLORS[idx % SEGMENT_COLORS.length] }}>
                                          { (v.companyName || v.vendorId?.companyName || 'V').split(' ').map(s => s[0]).slice(0,2).join('') }
                                        </Avatar>
                                      </ListItemAvatar>

                                      <ListItemText
                                        primary={v.companyName || v.vendorId?.companyName || 'Vendor'}
                                        secondary={v.vendorId?.contactEmail}
                                      />
                                    </ListItem>
                                  )
                                })}
                              </List>
                            </Grid>

                          </Grid>
                        )}

                      </CardContent>
                    </Card>
                  )
                })}
              </Stack>
            )}
          </CardContent>
        </Card>
      </Box>
    </DashboardLayout>
  )
}
