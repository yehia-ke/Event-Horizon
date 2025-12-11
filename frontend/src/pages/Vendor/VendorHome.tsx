import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import type { SelectChangeEvent } from '@mui/material/Select';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Paper from '@mui/material/Paper';
import Collapse from '@mui/material/Collapse';
import Tooltip from '@mui/material/Tooltip';
import type { PaletteColor, SxProps, Theme } from '@mui/material/styles';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AddBusinessIcon from '@mui/icons-material/AddBusiness';
import StarsIcon from '@mui/icons-material/Stars';
import RefreshIcon from '@mui/icons-material/Refresh';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import PlaceIcon from '@mui/icons-material/Place';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import GroupIcon from '@mui/icons-material/Group';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { getMyVendorApplications } from '../../api/vendorApplications';
import {
  getAllActiveLoyaltyPrograms,
} from '../../api/loyaltyProgram';
import type { LoyaltyProgram } from '../../api/loyaltyProgram';
import VendorBoothApply from '../../pages/Vendorapply/VendorBoothApply';
import VendorPaymentModal from '../../components/VendorPaymentModal/VendorPaymentModal';
import PageContainer from './components/PageContainer';

type VendorApplication = {
  _id: string;
  eventId?: string;
  bazaarName: string;
  location: string;
  startDate: string | null;
  endDate: string | null;
  eventType: 'bazaar' | 'booth';
  boothSize?: string;
  requestedSize?: string;
  durationWeeks?: number;
  boothLocation?: string;
  companyName?: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  businessDescription?: string;
  specialRequirements?: string;
  requestMessage?: string;
  responseMessage?: string;
  attendees?: Array<{
    name: string;
    email: string;
    idDocument?: {
      filename: string;
      originalName: string;
      uploadedAt: string;
    };
  }>;
  feeAmount?: number;
  paymentDeadline?: string;
  paymentStatus?: 'none' | 'pending' | 'paid' | 'overdue';
  paymentReceipt?: {
    amount: number;
    method?: string;
    transactionId?: string;
    paidAt?: string;
  };
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  updatedAt: string;
  reviewedBy?: { email: string; role: string; adminName?: string };
  reviewedAt?: string;
};

const glassCardSx: SxProps<Theme> = {
  backdropFilter: 'blur(16px)',
  background: (theme) =>
    theme.palette.mode === 'dark'
      ? 'rgba(30, 20, 50, 0.45)'
      : 'rgba(255, 255, 255, 0.85)',
  border: (theme) =>
    `1px solid ${theme.palette.mode === 'dark' ? 'rgba(167, 139, 250, 0.25)' : 'rgba(124, 58, 237, 0.2)'}`,
  borderRadius: 3,
  boxShadow: (theme) =>
    theme.palette.mode === 'dark'
      ? '0 12px 48px rgba(0,0,0,0.45)'
      : '0 12px 32px rgba(124,58,237,0.18)',
  position: 'relative',
  overflow: 'hidden',
};

type ActionColor = 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'error';

const STATUS_CHIP_COLOR: Record<VendorApplication['status'], 'warning' | 'success' | 'error'> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'error',
};

const getColorFromTheme = (theme: Theme, key: ActionColor): PaletteColor => {
  const paletteMap: Record<ActionColor, PaletteColor> = {
    primary: theme.palette.primary,
    secondary: theme.palette.secondary,
    success: theme.palette.success,
    warning: theme.palette.warning,
    info: theme.palette.info,
    error: theme.palette.error,
  };
  return paletteMap[key];
};

export default function VendorHome() {
  const location = useLocation();
  const applicationsSectionRef = useRef<HTMLDivElement | null>(null);

  const [showBoothModal, setShowBoothModal] = useState(false);
  const [applications, setApplications] = useState<VendorApplication[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [eventTypeFilter, setEventTypeFilter] = useState<'all' | 'bazaar' | 'booth'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  const [selectedAppForIDUpload, setSelectedAppForIDUpload] = useState<VendorApplication | null>(null);
  const [selectedAppForPayment, setSelectedAppForPayment] = useState<VendorApplication | null>(null);
  const [uploadingID, setUploadingID] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [pendingFiles, setPendingFiles] = useState<Map<number, File>>(new Map());

  const [showBrandsBrowser, setShowBrandsBrowser] = useState(false);
  const navigate = useNavigate();
  const [activeBrands, setActiveBrands] = useState<LoyaltyProgram[]>([]);

  useEffect(() => {
    loadApplications();
    loadActiveBrands();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const section = params.get('section');
    const target = section === 'applications'
      ? applicationsSectionRef.current
      : null;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.search]);

  async function loadApplications() {
    setApplicationsLoading(true);
    try {
      const result = await getMyVendorApplications();
      if (Array.isArray(result)) {
        setApplications(result);
      }
    } catch (error) {
      console.error('Error loading applications:', error);
    } finally {
      setApplicationsLoading(false);
    }
  }

  async function loadActiveBrands() {
    try {
      const result = await getAllActiveLoyaltyPrograms();
      if (Array.isArray(result)) {
        setActiveBrands(result);
      }
    } catch (error) {
      console.error('Error loading active brands:', error);
    }
  }

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const eventTypeMatch = eventTypeFilter === 'all' || app.eventType === eventTypeFilter;
      const statusMatch = statusFilter === 'all' || app.status === statusFilter;
      return eventTypeMatch && statusMatch;
    });
  }, [applications, eventTypeFilter, statusFilter]);

  const clearFilters = () => {
    setEventTypeFilter('all');
    setStatusFilter('all');
  };

  function handleFileSelect(attendeeIndex: number, file: File) {
    setPendingFiles(prev => {
      const updated = new Map(prev);
      updated.set(attendeeIndex, file);
      return updated;
    });
  }

  function handleRemovePendingFile(attendeeIndex: number) {
    setPendingFiles(prev => {
      const updated = new Map(prev);
      updated.delete(attendeeIndex);
      return updated;
    });
  }

  async function handleSubmitAllIDs() {
    if (!selectedAppForIDUpload || pendingFiles.size === 0) return;
    
    setUploadingID(true);
    setUploadMessage('');
    
    const token = localStorage.getItem('token');
    if (!token) {
      setUploadMessage('Please log in first.');
      setUploadingID(false);
      return;
    }

    const uploadPromises = Array.from(pendingFiles.entries()).map(async ([attendeeIndex, file]) => {
      const formData = new FormData();
      formData.append('idDocument', file);
      formData.append('attendeeIndex', attendeeIndex.toString());
      
      const response = await fetch(`http://localhost:4000/api/vendors/applications/${selectedAppForIDUpload._id}/attendee-id`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || `Failed to upload ID for attendee ${attendeeIndex + 1}`);
      }
      
      return attendeeIndex;
    });

    try {
      await Promise.all(uploadPromises);
      setUploadMessage(`Successfully uploaded ${pendingFiles.size} ID document(s)!`);
      setPendingFiles(new Map());
      await loadApplications();
      setTimeout(() => {
        setSelectedAppForIDUpload(null);
        setUploadMessage('');
      }, 2000);
    } catch (error) {
      if (error instanceof Error) {
        setUploadMessage(error.message);
      } else {
        setUploadMessage('Failed to upload some IDs');
      }
    } finally {
      setUploadingID(false);
    }
  }

  const handlePayNow = (application: VendorApplication) => {
    setSelectedAppForPayment(application);
  };

  const quickActions: Array<{
    title: string;
    description: string;
    icon: ReactNode;
    onClick: () => void;
    color: ActionColor;
  }> = [
    {
      title: 'Available Bazaars',
      description: 'Explore open opportunities and apply instantly.',
      icon: <StorefrontIcon fontSize="large" />,
      onClick: () => navigate('/vendor/bazaars'),
      color: 'primary',
    },
    {
      title: 'Apply for Booth',
      description: 'Submit a booth request in a few steps.',
      icon: <AddBusinessIcon fontSize="large" />,
      onClick: () => setShowBoothModal(true),
      color: 'success',
    },
    {
      title: 'Loyalty Program',
      description: 'Manage your loyalty program and exclusive discounts.',
      icon: <StarsIcon fontSize="large" />,
      onClick: () => navigate('/vendor/loyalty'),
      color: 'warning',
    },
  ];

  return (<>
    <PageContainer>        
        <Stack spacing={3}>
          <Box>
            <Typography 
              variant="h6" 
              gutterBottom 
              sx={{ 
                mb: 2,
                fontWeight: 600,
                textShadow: (theme) => theme.palette.mode === 'dark'
                  ? '0 2px 10px rgba(167, 139, 250, 0.3)'
                  : 'none',
              }}
            >
              Quick Actions
            </Typography>
            <Grid container spacing={3}>
              {quickActions.map((action) => (
                <Grid key={action.title} item xs={12} sm={6} md={4}>
                  <Card
                    role="button"
                    tabIndex={0}
                    onClick={action.onClick}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        action.onClick();
                      }
                    }}
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      cursor: 'pointer',
                      backdropFilter: 'blur(16px)',
                      background: (theme) => theme.palette.mode === 'dark'
                        ? 'rgba(30, 20, 50, 0.35)'
                        : 'rgba(255, 255, 255, 0.35)',
                      border: (theme) => `1px solid ${theme.palette.mode === 'dark'
                        ? 'rgba(167, 139, 250, 0.2)'
                        : 'rgba(167, 139, 250, 0.3)'}`,
                      borderRadius: 3,
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.3s ease',
                      boxShadow: (theme) => theme.palette.mode === 'dark'
                        ? '0 8px 32px rgba(0, 0, 0, 0.4)'
                        : '0 8px 32px rgba(0, 0, 0, 0.1)',
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        inset: 0,
                        background: (theme) => theme.palette.mode === 'dark'
                          ? 'radial-gradient(circle at 50% 0%, rgba(167, 139, 250, 0.1), transparent 70%)'
                          : 'radial-gradient(circle at 50% 0%, rgba(167, 139, 250, 0.08), transparent 70%)',
                        opacity: 0,
                        transition: 'opacity 0.3s ease',
                      },
                      '&:hover': {
                        transform: 'translateY(-8px) scale(1.02)',
                        background: (theme) => theme.palette.mode === 'dark'
                          ? 'rgba(50, 40, 70, 0.6)'
                          : 'rgba(255, 255, 255, 0.7)',
                        borderColor: 'primary.main',
                        borderWidth: '2px',
                        boxShadow: (theme) => theme.palette.mode === 'dark'
                          ? `0 12px 48px ${theme.palette.primary.main}70, inset 0 0 30px ${theme.palette.primary.main}25`
                          : `0 12px 48px ${theme.palette.primary.main}40, inset 0 0 30px ${theme.palette.primary.main}15`,
                        '&::before': {
                          opacity: 1,
                        },
                      },
                    }}
                  >
                    <CardContent sx={{ flexGrow: 1, position: 'relative', zIndex: 1 }}>
                      <Stack spacing={2}>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 56,
                            height: 56,
                            borderRadius: 2.5,
                            background: (theme) => {
                              const palette = getColorFromTheme(theme, action.color);
                              const colorMain = palette.main;
                              const colorDark = palette.dark ?? colorMain;
                              return `linear-gradient(135deg, ${colorMain}, ${colorDark})`;
                            },
                            color: (theme) => theme.palette.common.white,
                            border: (theme) => `2px solid ${theme.palette.mode === 'dark'
                              ? 'rgba(255, 255, 255, 0.1)'
                              : 'rgba(255, 255, 255, 0.5)'}`,
                            filter: (theme) => theme.palette.mode === 'dark'
                              ? 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))'
                              : 'drop-shadow(0 6px 12px rgba(0,0,0,0.12))',
                          }}
                        >
                          {action.icon}
                        </Box>
                        <Typography
                          variant="h6"
                          component="div"
                          sx={{
                            fontWeight: 600,
                            textShadow: (theme) => theme.palette.mode === 'dark'
                              ? '0 2px 8px rgba(167, 139, 250, 0.2)'
                              : 'none',
                          }}
                        >
                          {action.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ opacity: 0.85 }}>
                          {action.description}
                        </Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>

          <Box ref={applicationsSectionRef}>
            <Card sx={glassCardSx}>
              <CardContent>
                <Stack spacing={3}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      My Applications
                    </Typography>
                    <Button startIcon={<RefreshIcon />} variant="outlined" onClick={loadApplications}>
                      Refresh
                    </Button>
                  </Stack>

                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    <FormControl fullWidth>
                      <InputLabel id="event-type-filter">Event Type</InputLabel>
                      <Select
                        labelId="event-type-filter"
                        label="Event Type"
                        value={eventTypeFilter}
                        onChange={(event: SelectChangeEvent<'all' | 'bazaar' | 'booth'>) =>
                          setEventTypeFilter(event.target.value as 'all' | 'bazaar' | 'booth')
                        }
                      >
                        <MenuItem value="all">All Types</MenuItem>
                        <MenuItem value="bazaar">Bazaar</MenuItem>
                        <MenuItem value="booth">Booth</MenuItem>
                      </Select>
                    </FormControl>
                    <FormControl fullWidth>
                      <InputLabel id="status-filter">Status</InputLabel>
                      <Select
                        labelId="status-filter"
                        label="Status"
                        value={statusFilter}
                        onChange={(event: SelectChangeEvent<'all' | 'pending' | 'accepted' | 'rejected'>) =>
                          setStatusFilter(event.target.value as 'all' | 'pending' | 'accepted' | 'rejected')
                        }
                      >
                        <MenuItem value="all">All Status</MenuItem>
                        <MenuItem value="pending">Pending</MenuItem>
                        <MenuItem value="accepted">Accepted</MenuItem>
                        <MenuItem value="rejected">Rejected</MenuItem>
                      </Select>
                    </FormControl>
                    {(eventTypeFilter !== 'all' || statusFilter !== 'all') && (
                      <Button variant="text" onClick={clearFilters} sx={{ alignSelf: { xs: 'stretch', md: 'center' } }}>
                        Clear filters
                      </Button>
                    )}
                  </Stack>

                  {applicationsLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                      <CircularProgress />
                    </Box>
                  ) : filteredApplications.length === 0 ? (
                    <Alert severity="info">
                      {applications.length === 0
                        ? 'No applications found yet.'
                        : 'No applications match the selected filters.'}
                    </Alert>
                  ) : (
                    <Stack spacing={2.5}>
                      {filteredApplications.map((app) => {
                        const missingIds = app.attendees?.filter((attendee) => !attendee.idDocument?.filename) ?? [];
                        const allIdsUploaded = (app.attendees?.length ?? 0) > 0 && missingIds.length === 0;
                        return (
                          <Paper key={app._id} variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                            <Stack spacing={2}>
                              <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
                                <Box>
                                  <Typography variant="h6">{app.bazaarName}</Typography>
                                  <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
                                    <PlaceIcon fontSize="small" />
                                    <Typography variant="body2">
                                      {app.location} • {app.eventType.charAt(0).toUpperCase() + app.eventType.slice(1)}
                                    </Typography>
                                  </Stack>
                                </Box>
                                <Chip label={app.status.charAt(0).toUpperCase() + app.status.slice(1)} color={STATUS_CHIP_COLOR[app.status]} />
                              </Stack>

                              <Grid container spacing={2}>
                                {app.startDate && (
                                  <Grid item xs={12} sm={6} md={3}>
                                    <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
                                      <EventAvailableIcon fontSize="small" />
                                      <Typography variant="body2">
                                        {new Date(app.startDate).toLocaleDateString()} – {app.endDate ? new Date(app.endDate).toLocaleDateString() : 'TBD'}
                                      </Typography>
                                    </Stack>
                                  </Grid>
                                )}
                                {(app.boothSize || app.requestedSize) && (
                                  <Grid item xs={12} sm={6} md={3}>
                                    <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
                                      <AccessTimeIcon fontSize="small" />
                                      <Typography variant="body2">
                                        Size: {app.boothSize || app.requestedSize}
                                      </Typography>
                                    </Stack>
                                  </Grid>
                                )}
                                {typeof app.durationWeeks === 'number' && (
                                  <Grid item xs={12} sm={6} md={3}>
                                    <Typography variant="body2" color="text.secondary">
                                      Duration: {app.durationWeeks} week{app.durationWeeks > 1 ? 's' : ''}
                                    </Typography>
                                  </Grid>
                                )}
                                {app.attendees && app.attendees.length > 0 && (
                                  <Grid item xs={12} sm={6} md={3}>
                                    <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
                                      <GroupIcon fontSize="small" />
                                      <Typography variant="body2">
                                        {app.attendees.length} attendee{app.attendees.length > 1 ? 's' : ''}
                                      </Typography>
                                    </Stack>
                                  </Grid>
                                )}
                              </Grid>

                              {app.specialRequirements && (
                                <Typography variant="body2" color="text.secondary">
                                  Special requirements: {app.specialRequirements}
                                </Typography>
                              )}

                              {app.responseMessage && (
                                <Alert severity="info" variant="outlined">
                                  {app.responseMessage}
                                </Alert>
                              )}

                              <Typography variant="caption" color="text.secondary">
                                Applied on {new Date(app.createdAt).toLocaleDateString()}
                              </Typography>

                              {(app.status === 'pending' || app.status === 'accepted') && (
                                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
                                  {app.attendees && app.attendees.length > 0 && app.status === 'accepted' && (
                                    <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => setSelectedAppForIDUpload(app)}>
                                      Manage Attendee IDs
                                    </Button>
                                  )}

                                  {app.status === 'accepted' && (
                                    <Stack spacing={0.5} sx={{ flexGrow: 1 }}>
                                      {app.paymentStatus === 'paid' ? (
                                        <Chip label="Payment complete" color="success" />
                                      ) : (
                                        <Tooltip title={allIdsUploaded ? '' : 'Upload IDs for all attendees before paying'}>
                                          <span>
                                            <Button
                                              variant="contained"
                                              color="success"
                                              startIcon={<CreditCardIcon />}
                                              onClick={() => handlePayNow(app)}
                                              disabled={!allIdsUploaded}
                                            >
                                              Pay Participation Fee
                                            </Button>
                                          </span>
                                        </Tooltip>
                                      )}
                                      {!allIdsUploaded && missingIds.length > 0 && (
                                        <Typography variant="caption" color="warning.main">
                                          Upload IDs for {missingIds.length} attendee{missingIds.length > 1 ? 's' : ''} before payment.
                                        </Typography>
                                      )}
                                      {app.paymentStatus === 'pending' && app.feeAmount && (
                                        <Typography variant="caption" color="text.secondary">
                                          Fee: ${app.feeAmount} • Due: {app.paymentDeadline ? new Date(app.paymentDeadline).toLocaleDateString() : 'TBD'}
                                        </Typography>
                                      )}
                                      {app.paymentStatus === 'paid' && app.paymentReceipt && (
                                        <Typography variant="caption" color="text.secondary">
                                          Paid ${app.paymentReceipt.amount} • Tx {app.paymentReceipt.transactionId}
                                        </Typography>
                                      )}
                                    </Stack>
                                  )}

                                  {app.paymentStatus !== 'paid' && (
                                    <Button
                                      variant="outlined"
                                      color="error"
                                      startIcon={<CancelOutlinedIcon />}
                                      onClick={async () => {
                                        const token = localStorage.getItem('token');
                                        if (!token) {
                                          alert('Please log in first');
                                          return;
                                        }
                                        if (!window.confirm('Cancel this application? This cannot be undone.')) {
                                          return;
                                        }
                                        try {
                                          const res = await fetch(`http://localhost:4000/api/vendors/applications/${app._id}/cancel`, {
                                            method: 'POST',
                                            headers: {
                                              Authorization: `Bearer ${token}`,
                                              'Content-Type': 'application/json',
                                            },
                                            body: JSON.stringify({ responseMessage: 'Cancelled by vendor' }),
                                          });
                                          if (!res.ok) {
                                            const err = await res.json();
                                            throw new Error(err.message || 'Cancel failed');
                                          }
                                          await loadApplications();
                                          alert('Application cancelled successfully');
                                        } catch (err) {
                                          alert('Cancel failed: ' + (err instanceof Error ? err.message : 'Unknown error'));
                                        }
                                      }}
                                    >
                                      Cancel Application
                                    </Button>
                                  )}
                                </Stack>
                              )}
                            </Stack>
                          </Paper>
                        );
                      })}
                    </Stack>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Box>
        </Stack>
      </PageContainer>

      <Dialog 
        fullWidth 
        maxWidth="lg" 
        open={showBoothModal} 
        onClose={() => setShowBoothModal(false)}
        scroll="body"
        sx={{
          '& .MuiDialog-container': {
            alignItems: 'center',
            justifyContent: 'center',
          },
        }}
        PaperProps={{
          sx: {
            bgcolor: (theme) => theme.palette.mode === 'dark' ? '#05070a' : '#ffffff',
            borderRadius: 2,
            width: '100%',
            maxWidth: '960px',
          },
        }}
      >
        <DialogTitle sx={{ pb: 1, bgcolor: (theme) => theme.palette.mode === 'dark' ? '#05070a' : '#ffffff' }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
            Apply for Campus Booth
          </Typography>
          <Chip label="BOOTH" size="small" sx={{ bgcolor: (theme) => theme.palette.mode === 'dark' ? '#05070a' : '#ffffff' }} />
        </DialogTitle>
        <DialogContent 
          dividers 
          sx={{ 
            p: 0, 
            bgcolor: (theme) => theme.palette.mode === 'dark' ? '#05070a' : '#ffffff',
            overflow: 'hidden',
            '&::-webkit-scrollbar': { display: 'none' },
            scrollbarWidth: 'none'
          }}
        >
          <Box sx={{ p: 3 }}>
            <VendorBoothApply
              onSuccess={() => {
                setShowBoothModal(false);
                loadApplications();
              }}
            />
          </Box>
        </DialogContent>
      </Dialog>

      <Dialog
        fullWidth
        maxWidth="md"
        open={Boolean(selectedAppForIDUpload)}
        onClose={() => {
          setSelectedAppForIDUpload(null);
          setUploadMessage('');
        }}
      >
        <DialogTitle>Manage Attendee IDs</DialogTitle>
        <DialogContent dividers>
          {selectedAppForIDUpload && (
            <Stack spacing={2}>
              <Typography variant="subtitle1">{selectedAppForIDUpload.bazaarName}</Typography>
              {(() => {
                const total = selectedAppForIDUpload.attendees?.length ?? 0;
                const uploaded = selectedAppForIDUpload.attendees?.filter((attendee) => attendee.idDocument?.filename).length ?? 0;
                const missing = total - uploaded;
                return (
                  <Alert severity={missing === 0 ? 'success' : 'warning'}>
                    {missing === 0
                      ? 'All attendee IDs are uploaded. You are ready for payment.'
                      : `${missing} attendee ID${missing > 1 ? 's are' : ' is'} still required.`}
                  </Alert>
                );
              })()}
              {uploadMessage && (
                <Alert severity={uploadMessage.toLowerCase().includes('success') ? 'success' : 'error'}>
                  {uploadMessage}
                </Alert>
              )}
              <Stack spacing={2}>
                {selectedAppForIDUpload.attendees?.map((attendee, index) => (
                  <Paper key={`${attendee.email}-${index}`} variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                    <Stack spacing={1.5}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Box>
                          <Typography variant="subtitle1">{attendee.name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {attendee.email}
                          </Typography>
                        </Box>
                        <Chip
                          label={attendee.idDocument ? 'Uploaded' : 'Required'}
                          color={attendee.idDocument ? 'success' : 'warning'}
                          variant={attendee.idDocument ? 'filled' : 'outlined'}
                        />
                      </Stack>
                      {attendee.idDocument && (
                        <Typography variant="body2" color="text.secondary">
                          File: {attendee.idDocument.originalName} • Uploaded {new Date(attendee.idDocument.uploadedAt).toLocaleDateString()}
                        </Typography>
                      )}
                      {pendingFiles.has(index) && (
                        <Alert severity="info" sx={{ mt: 1 }}>
                          Selected: {pendingFiles.get(index)?.name}
                          <Button size="small" onClick={() => handleRemovePendingFile(index)} sx={{ ml: 1 }}>
                            Remove
                          </Button>
                        </Alert>
                      )}
                      <Button
                        component="label"
                        variant="outlined"
                        startIcon={<UploadFileIcon />}
                        disabled={uploadingID}
                        color={pendingFiles.has(index) ? 'success' : 'primary'}
                      >
                        {pendingFiles.has(index) ? 'Change File' : (attendee.idDocument ? 'Replace ID' : 'Select File')}
                        <input
                          hidden
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) {
                              handleFileSelect(index, file);
                            }
                            event.target.value = '';
                          }}
                        />
                      </Button>
                      <Typography variant="caption" color="text.secondary">
                        Accepted formats: JPG, PNG, PDF (max 5MB)
                      </Typography>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setSelectedAppForIDUpload(null);
              setUploadMessage('');
              setPendingFiles(new Map());
            }}
            disabled={uploadingID}
          >
            Close
          </Button>
          {pendingFiles.size > 0 && (
            <Button
              onClick={handleSubmitAllIDs}
              variant="contained"
              disabled={uploadingID}
              startIcon={uploadingID ? <CircularProgress size={20} /> : <UploadFileIcon />}
            >
              {uploadingID ? 'Uploading...' : `Submit ${pendingFiles.size} ID${pendingFiles.size > 1 ? 's' : ''}`}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {selectedAppForPayment && (
        <VendorPaymentModal
          isOpen
          onClose={() => setSelectedAppForPayment(null)}
          applicationId={selectedAppForPayment._id}
          eventName={selectedAppForPayment.bazaarName || 'Vendor Application'}
          amount={selectedAppForPayment.feeAmount || 0}
          eventType={selectedAppForPayment.eventType}
          onPaymentSuccess={() => {
            setSelectedAppForPayment(null);
            loadApplications();
          }}
        />
      )}

      <Dialog
        fullWidth
        maxWidth="lg"
        open={showBrandsBrowser}
        onClose={() => setShowBrandsBrowser(false)}
      >
        <DialogTitle>GUC Loyalty Program Brands</DialogTitle>
        <DialogContent dividers>
          {activeBrands.length === 0 ? (
            <Alert severity="info">No active brands at the moment.</Alert>
          ) : (
            <Grid container spacing={2}>
              {activeBrands.map((brand) => (
                <Grid key={brand._id} item xs={12} md={6}>
                  <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                    <Stack spacing={1.5}>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                        <Box>
                          <Typography variant="h6">{brand.companyName}</Typography>
                          <Chip label={brand.category} size="small" />
                        </Box>
                        <Box textAlign="right">
                          <Typography variant="h5" color="warning.main">
                            {brand.discountRate}% OFF
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Code: {brand.promoCode}
                          </Typography>
                        </Box>
                      </Stack>
                      {brand.brandDescription && (
                        <Typography variant="body2" color="text.secondary">
                          {brand.brandDescription}
                        </Typography>
                      )}
                      <Typography variant="caption" color="text.secondary">
                        Terms: {brand.termsAndConditions}
                      </Typography>
                      <Stack direction="row" spacing={2}>
                        {brand.contactEmail && (
                          <Button variant="text" component="a" href={`mailto:${brand.contactEmail}`}>
                            Email
                          </Button>
                        )}
                        {brand.website && (
                          <Button
                            variant="text"
                            component="a"
                            href={brand.website}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Website
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowBrandsBrowser(false)}>Close</Button>
        </DialogActions>
        </Dialog>
      </>);
}
