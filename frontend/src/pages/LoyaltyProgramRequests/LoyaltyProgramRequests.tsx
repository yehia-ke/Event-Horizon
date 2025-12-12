import { useEffect, useState, useMemo } from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import DashboardCard from '../../components/DashboardCard/DashboardCard';
import PageContainer from '../EventsOffice/components/PageContainer';
import { getPendingLoyaltyPrograms, approveLoyaltyProgram, rejectLoyaltyProgram } from '../../api/loyaltyProgram';
import type { LoyaltyProgram } from '../../api/loyaltyProgram';

const HERO_BG_IMAGE = 'https://content.flightcentre.com/sites/default/files/1286641610-%20FC%20Blog%20Images_%20Shopping%20abroad%20HEADER%20-%20.png';

const CATEGORY_COLOR_MAP: Record<string, {
  primary: string;
  secondary: string;
  softLight: string;
  softDark: string;
  textLight: string;
  textDark: string;
}> = {
  'food & beverage': {
    primary: '#f97316',
    secondary: '#ea580c',
    softLight: 'rgba(249, 115, 22, 0.12)',
    softDark: 'rgba(249, 115, 22, 0.35)',
    textLight: '#9a3412',
    textDark: '#fed7aa'
  },
  'fashion & apparel': {
    primary: '#7c3aed',
    secondary: '#6d28d9',
    softLight: 'rgba(124, 58, 237, 0.15)',
    softDark: 'rgba(124, 58, 237, 0.35)',
    textLight: '#5521b5',
    textDark: '#ddd6fe'
  },
  electronics: {
    primary: '#2563eb',
    secondary: '#1d4ed8',
    softLight: 'rgba(37, 99, 235, 0.12)',
    softDark: 'rgba(37, 99, 235, 0.28)',
    textLight: '#1e3a8a',
    textDark: '#bfdbfe'
  },
  'health & beauty': {
    primary: '#d946ef',
    secondary: '#c026d3',
    softLight: 'rgba(217, 70, 239, 0.12)',
    softDark: 'rgba(217, 70, 239, 0.3)',
    textLight: '#a21caf',
    textDark: '#f5d0fe'
  },
  education: {
    primary: '#0f766e',
    secondary: '#115e59',
    softLight: 'rgba(15, 118, 110, 0.12)',
    softDark: 'rgba(15, 118, 110, 0.3)',
    textLight: '#0f513b',
    textDark: '#99f6e4'
  },
  entertainment: {
    primary: '#f43f5e',
    secondary: '#e11d48',
    softLight: 'rgba(244, 63, 94, 0.12)',
    softDark: 'rgba(244, 63, 94, 0.32)',
    textLight: '#be123c',
    textDark: '#fecdd3'
  },
  travel: {
    primary: '#0ea5e9',
    secondary: '#0284c7',
    softLight: 'rgba(14, 165, 233, 0.12)',
    softDark: 'rgba(14, 165, 233, 0.3)',
    textLight: '#075985',
    textDark: '#bae6fd'
  },
  services: {
    primary: '#a16207',
    secondary: '#854d0e',
    softLight: 'rgba(161, 98, 7, 0.12)',
    softDark: 'rgba(161, 98, 7, 0.35)',
    textLight: '#713f12',
    textDark: '#fde68a'
  },
  other: {
    primary: '#0f766e',
    secondary: '#0d9488',
    softLight: 'rgba(15, 118, 110, 0.1)',
    softDark: 'rgba(15, 118, 110, 0.25)',
    textLight: '#0f513b',
    textDark: '#d1fae5'
  },
  default: {
    primary: '#0f766e',
    secondary: '#0d9488',
    softLight: 'rgba(15, 118, 110, 0.1)',
    softDark: 'rgba(15, 118, 110, 0.25)',
    textLight: '#0f513b',
    textDark: '#d1fae5'
  }
};

export default function LoyaltyProgramRequests() {
  const theme = useTheme();
  const [requests, setRequests] = useState<LoyaltyProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LoyaltyProgram | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => { loadRequests(); }, []);

  async function loadRequests() {
    setLoading(true);
    try {
      const result = await getPendingLoyaltyPrograms();
      if (Array.isArray(result)) setRequests(result);
    } catch (e) {
      console.error('Error loading loyalty program requests:', e);
      alert('Failed to load loyalty program requests');
    } finally { setLoading(false); }
  }

  async function handleApprove(request: LoyaltyProgram) {
    if (!confirm(`Approve loyalty program for ${request.companyName}?`)) return;
    setProcessingId(request._id);
    try {
      await approveLoyaltyProgram(request._id);
      alert('Loyalty program approved successfully! All students and staff have been notified.');
      await loadRequests();
    } catch (e: any) {
      console.error('Error approving loyalty program:', e);
      const errorMessage = e?.message || 'Failed to approve loyalty program';
      if (errorMessage.includes('status: active')) {
        alert('This loyalty program has already been approved. Refreshing the list...');
        await loadRequests();
      } else if (errorMessage.includes('status: rejected')) {
        alert('This loyalty program has been rejected and cannot be approved.');
        await loadRequests();
      } else {
        alert(`Failed to approve loyalty program: ${errorMessage}`);
      }
    } finally { setProcessingId(null); }
  }

  function openRejectModal(request: LoyaltyProgram) {
    setSelectedRequest(request);
    setRejectionReason('');
    setShowRejectModal(true);
  }

  async function handleReject() {
    if (!selectedRequest) return;
    if (!rejectionReason.trim()) { alert('Please provide a rejection reason'); return; }
    setProcessingId(selectedRequest._id);
    try {
      await rejectLoyaltyProgram(selectedRequest._id, rejectionReason);
      alert('Loyalty program rejected. Vendor has been notified.');
      setShowRejectModal(false);
      setSelectedRequest(null);
      setRejectionReason('');
      await loadRequests();
    } catch (e) {
      console.error('Error rejecting loyalty program:', e);
      alert('Failed to reject loyalty program');
    } finally { setProcessingId(null); }
  }

  // Theme tokens & palette helpers
  const isLight = theme.palette.mode === 'light';
  const tokens = {
    heroBg: isLight ? '#ffffff' : '#05070a',
    cardBg: isLight ? '#ffffff' : '#05070a',
    border: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(107, 89, 170, 0.4)',
    muted: isLight ? '#475569' : 'rgba(226, 222, 255, 0.78)',
    shadow: isLight ? '0 18px 35px rgba(15, 23, 42, 0.08)' : '0 25px 50px rgba(5, 5, 15, 0.65)',
  };
  function getCategoryPalette(category?: string) {
    const key = category?.toLowerCase() || 'default';
    const base = CATEGORY_COLOR_MAP[key] ?? CATEGORY_COLOR_MAP.default;
    return {
      primary: base.primary,
      soft: isLight ? base.softLight : base.softDark,
      text: isLight ? base.textLight : base.textDark,
    };
  }

  const filteredRequests = useMemo(() => {
    let filtered = [...requests];
    if (searchTerm.trim()) {
      const s = searchTerm.toLowerCase();
      filtered = filtered.filter(r =>
        r.companyName?.toLowerCase().includes(s) ||
        r.promoCode?.toLowerCase().includes(s) ||
        r.brandDescription?.toLowerCase().includes(s) ||
        r.contactEmail?.toLowerCase().includes(s)
      );
    }
    return filtered;
  }, [requests, searchTerm]);

  const averageDiscount = filteredRequests.length
    ? Math.round(filteredRequests.reduce((sum, r) => sum + (r.discountRate || 0), 0) / filteredRequests.length)
    : null;

  return (
    <PageContainer
      title="Loyalty Program Requests"
    >
    <Box
      sx={{
        px: { xs: 2, md: 4 },
        pb: 6,
        minHeight: '100%',
        backgroundColor: isLight ? '#ffffff' : '#05070a',
      }}
    >
      <Container maxWidth="xl" sx={{ py: { xs: 3, md: 6 } }}>
        <Stack spacing={4}>
          {/* HERO */}
          <Box
            sx={{
              position: 'relative',
              borderRadius: 4,
              p: { xs: 3, md: 5 },
              background: tokens.heroBg,
              overflow: 'hidden',
              border: `1px solid ${tokens.border}`,
              boxShadow: tokens.shadow,
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                backgroundImage: `url(${HERO_BG_IMAGE})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: 'blur(10px)',
                transform: 'scale(1.1)',
                opacity: 0.85,
                zIndex: 0,
              },
              '&::after': {
                content: '""',
                position: 'absolute',
                inset: 0,
                backgroundColor: isLight ? 'rgba(255,255,255,0.0)' : 'rgba(5,7,10,0.0)',
                zIndex: 1,
              },
            }}
          >
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} alignItems="center" justifyContent="space-between" sx={{ position: 'relative', zIndex: 2 }}>
              <Box>
                <Typography variant="overline" sx={{ letterSpacing: 2, color: 'rgba(255,255,255,0.9)' }}>
                  Pending Loyalty Programs
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 800, color: '#ffffff', mb: 1 }}>
                  Review Requests
                </Typography>
                <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                  Approve or reject incoming vendor loyalty program applications.
                </Typography>
                <Stack direction="row" spacing={3} sx={{ mt: 3, flexWrap: 'wrap' }}>
                  <Stack>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>Pending Requests</Typography>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: '#ffffff' }}>{filteredRequests.length}</Typography>
                  </Stack>
                  <Stack>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>Average Discount</Typography>
                    <Typography variant="h4" sx={{ fontWeight: 700, color: '#ffffff' }}>{averageDiscount !== null ? `${averageDiscount}%` : '--'}</Typography>
                  </Stack>
                </Stack>
              </Box>
              <Box
                sx={{
                  width: { xs: '100%', md: 240 },
                  height: { xs: 140, md: 200 },
                  borderRadius: 3,
                  backgroundColor: isLight ? 'rgba(6, 95, 70, 0.15)' : 'rgba(99, 102, 241, 0.4)',
                  border: `1px solid ${tokens.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircleIcon sx={{ fontSize: 80, color: isLight ? '#047857' : '#c4b5fd' }} />
              </Box>
            </Stack>
          </Box>

          {/* FILTERS */}
          <DashboardCard sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 3 }}>
            <TextField
              fullWidth
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by company, promo code, or description"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: tokens.muted }} />
                  </InputAdornment>
                ),
              }}
            />
          </DashboardCard>

          {/* CONTENT */}
          {loading ? (
            <DashboardCard sx={{ p: 6, textAlign: 'center' }}>
              <Stack spacing={2} alignItems="center">
                <CircularProgress color="success" />
                <Typography variant="body2" sx={{ color: tokens.muted }}>
                  Loading loyalty program requests...
                </Typography>
              </Stack>
            </DashboardCard>
          ) : filteredRequests.length === 0 ? (
            <Box />
          ) : (
            <Grid container spacing={{ xs: 2, md: 3 }}>
              {filteredRequests.map((request) => {
                const palette = getCategoryPalette(request.category);
                return (
                  <Grid item key={request._id} xs={12} md={6} lg={4}>
                    <DashboardCard
                      sx={{
                        height: '100%',
                        borderRadius: 3,
                        p: 3,
                        background: tokens.cardBg,
                        border: `1px solid ${tokens.border}`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2.5,
                      }}
                    >
                      {request.brandLogo && (
                        <Box
                          sx={{
                            height: 140,
                            borderRadius: 2,
                            border: `1px solid ${tokens.border}`,
                            background: isLight ? 'rgba(15,118,110,0.05)' : 'rgba(76, 57, 124, 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                          }}
                        >
                          <Box component="img" src={request.brandLogo} alt={request.companyName} sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                        </Box>
                      )}

                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {request.companyName}
                          </Typography>
                          <Typography variant="body2" sx={{ color: tokens.muted }}>
                            {request.brandDescription?.slice(0, 80) || 'Vendor request awaiting review'}
                          </Typography>
                        </Box>
                        <Chip
                          label={request.category || 'Other'}
                          size="small"
                          sx={{
                            borderRadius: 1,
                            fontWeight: 600,
                            backgroundColor: palette.soft,
                            color: palette.text,
                          }}
                        />
                      </Stack>

                      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'stretch' }}>
                        <Box sx={{ flex: '0 0 auto', minWidth: 120, borderRadius: 2, p: 2, textAlign: 'center', backgroundColor: palette.primary, color: '#fff' }}>
                          <Typography variant="h3" sx={{ fontWeight: 800 }}>
                            {request.discountRate ?? 0}%
                          </Typography>
                          <Typography variant="body2" sx={{ letterSpacing: 2 }}>OFF</Typography>
                        </Box>
                        <Stack sx={{ flex: 1, borderRadius: 2, border: `1px dashed ${palette.primary}`, p: 2, justifyContent: 'center', backgroundColor: palette.soft }}>
                          <Typography variant="caption" sx={{ color: tokens.muted }}>Promo Code</Typography>
                          <Typography variant="h5" sx={{ fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)', letterSpacing: 4, color: palette.primary }}>
                            {request.promoCode || 'PENDING'}
                          </Typography>
                        </Stack>
                      </Box>

                      {request.brandDescription && (
                        <Typography variant="body2" sx={{ color: tokens.muted }}>
                          {request.brandDescription}
                        </Typography>
                      )}

                      <Stack spacing={1}>
                        {request.contactEmail && (
                          <Typography variant="body2">✉️ {request.contactEmail}</Typography>
                        )}
                        {request.contactPhone && (
                          <Typography variant="body2">📞 {request.contactPhone}</Typography>
                        )}
                        {request.website && (
                          <Typography variant="body2">🌐 {request.website}</Typography>
                        )}
                      </Stack>

                      {request.termsAndConditions && (
                        <Accordion elevation={0} disableGutters sx={{ background: 'transparent', border: `1px solid ${tokens.border}`, borderRadius: 2, '&:before': { display: 'none' } }}>
                          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Typography variant="subtitle2">Terms & Conditions</Typography>
                          </AccordionSummary>
                          <AccordionDetails>
                            <Typography variant="body2" sx={{ color: tokens.muted }}>
                              {request.termsAndConditions}
                            </Typography>
                          </AccordionDetails>
                        </Accordion>
                      )}

                      <Typography variant="caption" sx={{ color: tokens.muted }}>
                        Applied: {new Date(request.createdAt).toLocaleDateString()}
                      </Typography>

                      {request.status !== 'pending' && (
                        <Chip 
                          label={request.status.toUpperCase()} 
                          size="small"
                          color={request.status === 'active' ? 'success' : request.status === 'rejected' ? 'error' : 'default'}
                          sx={{ mt: 1 }}
                        />
                      )}

                      <Stack direction="row" spacing={1} sx={{ mt: 1, justifyContent: 'flex-end' }}>
                        <Button
                          variant="contained"
                          color="success"
                          size="small"
                          startIcon={<CheckCircleIcon />}
                          disabled={processingId === request._id || request.status !== 'pending'}
                          onClick={() => handleApprove(request)}
                        >
                          {request.status === 'active' ? 'Approved' : processingId === request._id ? 'Processing...' : 'Approve'}
                        </Button>
                        <Button
                          variant="contained"
                          color="error"
                          size="small"
                          startIcon={<CancelIcon />}
                          disabled={processingId === request._id || request.status !== 'pending'}
                          onClick={() => openRejectModal(request)}
                        >
                          {request.status === 'rejected' ? 'Rejected' : 'Reject'}
                        </Button>
                      </Stack>
                    </DashboardCard>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </Stack>
      </Container>
      {showRejectModal && selectedRequest && (
        <>
          <Box onClick={() => setShowRejectModal(false)} sx={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 1200 }} />
          <Box
            sx={{
              position: 'fixed',
              zIndex: 1300,
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: { xs: '90%', sm: 480 },
              bgcolor: tokens.cardBg,
              borderRadius: 3,
              p: 3,
              boxShadow: tokens.shadow,
              border: `1px solid ${tokens.border}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Reject Loyalty Program
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.muted }}>
              You are rejecting the loyalty program application from <strong>{selectedRequest.companyName}</strong>.
            </Typography>
            <TextField
              label="Rejection Reason *"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Provide a clear reason for rejection"
              multiline
              minRows={4}
              fullWidth
              sx={{
                '& .MuiInputBase-root': {
                  minHeight: '180px',
                  alignItems: 'flex-start'
                },
                '& .MuiInputBase-input': {
                  position: 'relative !important',
                  display: 'block !important',
                  minHeight: '160px'
                }
              }}
            />
            <Stack direction="row" spacing={2} justifyContent="flex-end" mt={1}>
              <Button onClick={() => setShowRejectModal(false)} variant="outlined">Cancel</Button>
              <Button
                variant="contained"
                color="error"
                onClick={handleReject}
                disabled={!rejectionReason.trim() || processingId === selectedRequest._id}
              >
                {processingId === selectedRequest._id ? 'Rejecting...' : 'Confirm Rejection'}
              </Button>
            </Stack>
          </Box>
        </>
      )}
    </Box>
    </PageContainer>
  );
}
