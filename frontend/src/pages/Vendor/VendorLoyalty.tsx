import { useEffect, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import type { SelectChangeEvent } from '@mui/material/Select';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import StarsIcon from '@mui/icons-material/Stars';
import PageContainer from './components/PageContainer';
import DashboardCard from '../../components/DashboardCard/DashboardCard';
import {
  applyToLoyaltyProgram,
  cancelLoyaltyProgram,
  getMyLoyaltyProgram,
} from '../../api/loyaltyProgram';
import type { LoyaltyProgram } from '../../api/loyaltyProgram';

const HERO_BG_IMAGE = 'https://content.flightcentre.com/sites/default/files/1286641610-%20FC%20Blog%20Images_%20Shopping%20abroad%20HEADER%20-%20.png';

const LOYALTY_CATEGORIES = [
  'Food & Beverage',
  'Fashion & Apparel',
  'Electronics',
  'Health & Beauty',
  'Education',
  'Entertainment',
  'Travel',
  'Services',
  'Other',
];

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

export default function VendorLoyalty() {
  const theme = useTheme();
  const [hasLoyaltyProgram, setHasLoyaltyProgram] = useState(false);
  const [loyaltyProgram, setLoyaltyProgram] = useState<LoyaltyProgram | null>(null);
  const [showLoyaltyForm, setShowLoyaltyForm] = useState(false);
  const [loyaltyFormData, setLoyaltyFormData] = useState({
    discountRate: 10,
    promoCode: '',
    termsAndConditions: '',
    brandLogo: '',
    brandDescription: '',
    contactEmail: '',
    contactPhone: '',
    website: '',
    category: 'Other',
  });
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);
  const [loyaltyError, setLoyaltyError] = useState('');

  useEffect(() => {
    loadLoyaltyProgram();
  }, []);

  async function loadLoyaltyProgram() {
    try {
      const result = await getMyLoyaltyProgram() as { hasProgram: boolean; program: LoyaltyProgram | null };
      setHasLoyaltyProgram(result.hasProgram);
      setLoyaltyProgram(result.program);

      if (result.program) {
        setLoyaltyFormData({
          discountRate: result.program.discountRate,
          promoCode: result.program.promoCode,
          termsAndConditions: result.program.termsAndConditions,
          brandLogo: result.program.brandLogo || '',
          brandDescription: result.program.brandDescription || '',
          contactEmail: result.program.contactEmail,
          contactPhone: result.program.contactPhone || '',
          website: result.program.website || '',
          category: result.program.category || 'Other',
        });
      }
    } catch (error) {
      console.error('Error loading loyalty program:', error);
    }
  }

  async function handleLoyaltySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoyaltyLoading(true);
    setLoyaltyError('');
    try {
      await applyToLoyaltyProgram(loyaltyFormData);
      await loadLoyaltyProgram();
      setShowLoyaltyForm(false);
      alert('Successfully applied to the GUC Loyalty Program!');
    } catch (error: unknown) {
      const errorMessage = error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : 'Failed to apply to loyalty program';
      setLoyaltyError(errorMessage);
    } finally {
      setLoyaltyLoading(false);
    }
  }

  async function handleCancelLoyalty() {
    if (!window.confirm('Cancel your participation in the GUC Loyalty Program?')) {
      return;
    }
    setLoyaltyLoading(true);
    try {
      await cancelLoyaltyProgram();
      await loadLoyaltyProgram();
      alert('Loyalty program participation cancelled');
    } catch (error: unknown) {
      const errorMessage = error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : 'Failed to cancel loyalty program';
      alert(errorMessage);
    } finally {
      setLoyaltyLoading(false);
    }
  }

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

  const palette = getCategoryPalette(loyaltyProgram?.category);

  return (
    <PageContainer
      actions={!hasLoyaltyProgram && !showLoyaltyForm ? (
        <Button variant="contained" color="warning" startIcon={<StarsIcon />} onClick={() => setShowLoyaltyForm(true)}>
          Apply to Join
        </Button>
      ) : undefined}
    >
      <Box
        sx={{
          px: { xs: 2, md: 4 },
          pb: 6,
          minHeight: '100%',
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
              <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={4}
                alignItems="center"
                justifyContent="space-between"
                sx={{ position: 'relative', zIndex: 2 }}
              >
                <Box>
                  <Typography variant="overline" sx={{ letterSpacing: 2, color: 'rgba(255,255,255,0.9)' }}>
                    GUC Loyalty Program
                  </Typography>
                  <Typography variant="h3" sx={{ fontWeight: 800, color: '#ffffff', mb: 1 }}>
                    {hasLoyaltyProgram ? 'Your Loyalty Program' : 'Join the Program'}
                  </Typography>
                  <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                    {hasLoyaltyProgram
                      ? 'Manage your exclusive discounts for GUC students and staff'
                      : 'Offer exclusive discounts to students and staff to boost your visibility'}
                  </Typography>
                  {hasLoyaltyProgram && loyaltyProgram && (
                    <Stack direction="row" spacing={3} sx={{ mt: 3, flexWrap: 'wrap' }}>
                      <Stack>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>Discount Rate</Typography>
                        <Typography variant="h4" sx={{ fontWeight: 700, color: '#ffffff' }}>{loyaltyProgram.discountRate}% OFF</Typography>
                      </Stack>
                      <Stack>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>Status</Typography>
                        <Chip
                          label={loyaltyProgram.status === 'active' ? 'Active' : loyaltyProgram.status === 'pending' ? 'Pending' : 'Rejected'}
                          color={loyaltyProgram.status === 'active' ? 'success' : loyaltyProgram.status === 'rejected' ? 'error' : 'warning'}
                          sx={{ fontWeight: 600 }}
                        />
                      </Stack>
                    </Stack>
                  )}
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
                  <StarsIcon sx={{ fontSize: 80, color: isLight ? '#047857' : '#c4b5fd' }} />
                </Box>
              </Stack>
            </Box>

            {/* EXISTING PROGRAM */}
            {hasLoyaltyProgram && loyaltyProgram && (
              <DashboardCard
                sx={{
                  borderRadius: 3,
                  p: 3,
                  background: tokens.cardBg,
                  border: `1px solid ${tokens.border}`,
                }}
              >
                <Stack spacing={3}>
                  {loyaltyProgram.status === 'rejected' && loyaltyProgram.rejectionReason && (
                    <Alert severity="error">
                      <strong>Rejection reason:</strong> {loyaltyProgram.rejectionReason}
                    </Alert>
                  )}
                  {loyaltyProgram.status === 'pending' && (
                    <Alert severity="warning">
                      Your application is pending review. We will notify you once it is processed.
                    </Alert>
                  )}

                  {loyaltyProgram.brandLogo && (
                    <Box
                      sx={{
                        height: 180,
                        borderRadius: 2,
                        border: `1px solid ${tokens.border}`,
                        background: isLight ? 'rgba(15,118,110,0.05)' : 'rgba(76, 57, 124, 0.35)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      <Box component="img" src={loyaltyProgram.brandLogo} alt={loyaltyProgram.companyName} sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                    </Box>
                  )}

                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'stretch' }}>
                    <Box sx={{ flex: '0 0 auto', minWidth: 140, borderRadius: 2, p: 2.5, textAlign: 'center', backgroundColor: palette.primary, color: '#fff' }}>
                      <Typography variant="h2" sx={{ fontWeight: 800 }}>
                        {loyaltyProgram.discountRate}%
                      </Typography>
                      <Typography variant="body2" sx={{ letterSpacing: 2 }}>OFF</Typography>
                    </Box>
                    <Stack sx={{ flex: 1, borderRadius: 2, border: `1px dashed ${palette.primary}`, p: 2.5, justifyContent: 'center', backgroundColor: palette.soft }}>
                      <Typography variant="caption" sx={{ color: tokens.muted }}>Promo Code</Typography>
                      <Typography variant="h4" sx={{ fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)', letterSpacing: 4, color: palette.primary }}>
                        {loyaltyProgram.promoCode}
                      </Typography>
                    </Stack>
                  </Box>

                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: tokens.muted }}>Company Name</Typography>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>{loyaltyProgram.companyName}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: tokens.muted }}>Category</Typography>
                      <Chip
                        label={loyaltyProgram.category || 'Other'}
                        size="small"
                        sx={{
                          borderRadius: 1,
                          fontWeight: 600,
                          backgroundColor: palette.soft,
                          color: palette.text,
                          mt: 0.5,
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: tokens.muted }}>Contact Email</Typography>
                      <Typography variant="body1">{loyaltyProgram.contactEmail}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: tokens.muted }}>Contact Phone</Typography>
                      <Typography variant="body1">{loyaltyProgram.contactPhone || '—'}</Typography>
                    </Grid>
                  </Grid>

                  {loyaltyProgram.brandDescription && (
                    <Box>
                      <Typography variant="caption" sx={{ color: tokens.muted }}>Brand Description</Typography>
                      <Typography variant="body2" sx={{ mt: 0.5 }}>{loyaltyProgram.brandDescription}</Typography>
                    </Box>
                  )}

                  <Box>
                    <Typography variant="caption" sx={{ color: tokens.muted }}>Terms & Conditions</Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>{loyaltyProgram.termsAndConditions}</Typography>
                  </Box>

                  {loyaltyProgram.website && (
                    <Button
                      variant="text"
                      component="a"
                      href={loyaltyProgram.website}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Visit Website
                    </Button>
                  )}

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <Button variant="outlined" color="error" onClick={handleCancelLoyalty} disabled={loyaltyLoading}>
                      Cancel Participation
                    </Button>
                  </Stack>
                </Stack>
              </DashboardCard>
            )}

            {/* APPLICATION FORM */}
            {!hasLoyaltyProgram && showLoyaltyForm && (
              <DashboardCard sx={{ borderRadius: 3, p: 3, background: tokens.cardBg, border: `1px solid ${tokens.border}` }}>
                <Box component="form" onSubmit={handleLoyaltySubmit}>
                  <Stack spacing={3}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>Apply to GUC Loyalty Program</Typography>
                    {loyaltyError && <Alert severity="error">{loyaltyError}</Alert>}
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          label="Discount Rate (%)"
                          type="number"
                          required
                          inputProps={{ min: 1, max: 100 }}
                          value={loyaltyFormData.discountRate}
                          onChange={(event) =>
                            setLoyaltyFormData((prev) => ({ ...prev, discountRate: Number(event.target.value) }))
                          }
                          fullWidth
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          label="Promo Code"
                          required
                          value={loyaltyFormData.promoCode}
                          inputProps={{ minLength: 3, maxLength: 20, style: { textTransform: 'uppercase' } }}
                          onChange={(event) =>
                            setLoyaltyFormData((prev) => ({ ...prev, promoCode: event.target.value.toUpperCase() }))
                          }
                          fullWidth
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          label="Contact Email"
                          type="email"
                          required
                          value={loyaltyFormData.contactEmail}
                          onChange={(event) =>
                            setLoyaltyFormData((prev) => ({ ...prev, contactEmail: event.target.value }))
                          }
                          fullWidth
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <FormControl fullWidth>
                          <InputLabel id="loyalty-category-label">Category</InputLabel>
                          <Select
                            labelId="loyalty-category-label"
                            label="Category"
                            value={loyaltyFormData.category}
                            onChange={(event: SelectChangeEvent<string>) =>
                              setLoyaltyFormData((prev) => ({ ...prev, category: event.target.value }))
                            }
                          >
                            {LOYALTY_CATEGORIES.map((category) => (
                              <MenuItem key={category} value={category}>
                                {category}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          label="Contact Phone"
                          value={loyaltyFormData.contactPhone}
                          onChange={(event) =>
                            setLoyaltyFormData((prev) => ({ ...prev, contactPhone: event.target.value }))
                          }
                          fullWidth
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          label="Website"
                          value={loyaltyFormData.website}
                          onChange={(event) =>
                            setLoyaltyFormData((prev) => ({ ...prev, website: event.target.value }))
                          }
                          fullWidth
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          label="Brand Logo URL"
                          value={loyaltyFormData.brandLogo}
                          onChange={(event) =>
                            setLoyaltyFormData((prev) => ({ ...prev, brandLogo: event.target.value }))
                          }
                          fullWidth
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          label="Brand Description"
                          value={loyaltyFormData.brandDescription}
                          onChange={(event) =>
                            setLoyaltyFormData((prev) => ({ ...prev, brandDescription: event.target.value }))
                          }
                          multiline
                          minRows={2}
                          fullWidth
                          sx={{
                            '& .MuiInputBase-root': {
                              minHeight: '120px',
                              alignItems: 'flex-start'
                            },
                            '& .MuiInputBase-input': {
                              position: 'relative !important',
                              display: 'block !important',
                              minHeight: '100px'
                            }
                          }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          label="Terms & Conditions"
                          required
                          value={loyaltyFormData.termsAndConditions}
                          onChange={(event) =>
                            setLoyaltyFormData((prev) => ({ ...prev, termsAndConditions: event.target.value }))
                          }
                          multiline
                          minRows={3}
                          fullWidth
                          sx={{
                            '& .MuiInputBase-root': {
                              minHeight: '150px',
                              alignItems: 'flex-start'
                            },
                            '& .MuiInputBase-input': {
                              position: 'relative !important',
                              display: 'block !important',
                              minHeight: '130px'
                            }
                          }}
                        />
                      </Grid>
                    </Grid>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      <Button type="submit" variant="contained" disabled={loyaltyLoading}>
                        {loyaltyLoading ? 'Submitting…' : 'Submit Application'}
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={() => {
                          setShowLoyaltyForm(false);
                          setLoyaltyError('');
                        }}
                      >
                        Cancel
                      </Button>
                    </Stack>
                  </Stack>
                </Box>
              </DashboardCard>
            )}

            {/* NO PROGRAM YET */}
            {!hasLoyaltyProgram && !showLoyaltyForm && (
              <DashboardCard sx={{ borderRadius: 3, p: 4, textAlign: 'center', background: tokens.cardBg, border: `1px solid ${tokens.border}` }}>
                <Stack spacing={2} alignItems="center">
                  <CheckCircleIcon sx={{ fontSize: 80, color: tokens.muted, opacity: 0.5 }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>Not part of the loyalty program yet</Typography>
                  <Typography variant="body2" sx={{ color: tokens.muted, maxWidth: 500 }}>
                    Apply to unlock student-facing promotions and boost your brand visibility across GUC campus.
                  </Typography>
                  <Button variant="contained" color="warning" startIcon={<StarsIcon />} onClick={() => setShowLoyaltyForm(true)}>
                    Apply Now
                  </Button>
                </Stack>
              </DashboardCard>
            )}
          </Stack>
        </Container>
      </Box>
    </PageContainer>
  );
}
