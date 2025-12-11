import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import Divider from '@mui/material/Divider';
import SearchIcon from '@mui/icons-material/Search';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import CallOutlinedIcon from '@mui/icons-material/CallOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import RedeemOutlinedIcon from '@mui/icons-material/RedeemOutlined';
import DashboardCard from '../../components/DashboardCard/DashboardCard';
import { getAllActiveLoyaltyPrograms } from '../../api/loyaltyProgram';
import type { LoyaltyProgram } from '../../api/loyaltyProgram';
import DashboardLayout from './components/DashboardLayout';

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

export default function EventsOfficeLoyaltyPartners() {
  const theme = useTheme();
  const [partners, setPartners] = useState<LoyaltyProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const categories = [
    { label: 'All Partners', value: 'all' },
    { label: 'Food & Beverage', value: 'food & beverage' },
    { label: 'Fashion & Apparel', value: 'fashion & apparel' },
    { label: 'Electronics', value: 'electronics' },
    { label: 'Health & Beauty', value: 'health & beauty' },
    { label: 'Education', value: 'education' },
    { label: 'Entertainment', value: 'entertainment' },
    { label: 'Travel', value: 'travel' },
    { label: 'Services', value: 'services' },
    { label: 'Other', value: 'other' }
  ];

  useEffect(() => {
    loadPartners();
  }, []);

  async function loadPartners() {
    setLoading(true);
    try {
      const result = await getAllActiveLoyaltyPrograms();
      
      if (Array.isArray(result)) {
        setPartners(result);
      } else {
        setPartners([]);
      }
    } catch (error) {
      console.error('Error loading loyalty partners:', error);
      setPartners([]);
    } finally {
      setLoading(false);
    }
  }

  const filteredPartners = useMemo(() => {
    let filtered = [...partners];

    if (selectedCategory !== 'all') {
      filtered = filtered.filter((partner) =>
        partner.category?.toLowerCase() === selectedCategory
      );
    }

    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter((partner) =>
        partner.companyName?.toLowerCase().includes(search) ||
        partner.promoCode?.toLowerCase().includes(search) ||
        partner.brandDescription?.toLowerCase().includes(search)
      );
    }

    return filtered;
  }, [partners, selectedCategory, searchTerm]);

  const isLight = theme.palette.mode === 'light';
  const tokens = {
    heroBg: isLight ? '#ffffff' : '#05070a',
    cardBg: isLight ? '#ffffff' : '#05070a',
    border: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(107, 89, 170, 0.4)',
    muted: isLight ? '#475569' : 'rgba(226, 222, 255, 0.78)',
    soft: isLight ? 'rgba(5, 150, 105, 0.08)' : 'rgba(107, 89, 170, 0.22)',
    promoBorder: isLight ? 'rgba(15,118,110,0.35)' : 'rgba(167,139,250,0.5)',
    shadow: isLight ? '0 18px 35px rgba(15, 23, 42, 0.08)' : '0 25px 50px rgba(5, 5, 15, 0.65)',
  };
  function getCategoryPalette(category?: string) {
    const key = category?.toLowerCase() || 'default';
    const base = CATEGORY_COLOR_MAP[key] ?? CATEGORY_COLOR_MAP.default;
    return {
      primary: base.primary,
      secondary: base.secondary,
      soft: isLight ? base.softLight : base.softDark,
      text: isLight ? base.textLight : base.textDark,
    };
  }
  const averageDiscount = partners.length
    ? Math.round(partners.reduce((sum, partner) => sum + (partner.discountRate || 0), 0) / partners.length)
    : null;

  return (
    <DashboardLayout>
      <Box
        sx={{
          px: { xs: 2, md: 4 },
          pb: 6,
          minHeight: '100vh',
          backgroundColor: (theme) => (theme.palette.mode === 'light' ? '#ffffff' : '#05070a'),
        }}
      >
        <Container maxWidth="xl" sx={{ py: { xs: 3, md: 6 } }}>
          <Stack spacing={4}>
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
                  backdropFilter: 'blur(0px)',
                  zIndex: 1,
                },
              }}
            >
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} alignItems="center" justifyContent="space-between" sx={{ position: 'relative', zIndex: 2 }}>
                <Box>
                  <Typography variant="overline" sx={{ letterSpacing: 2, color: 'rgba(255,255,255,0.9)' }}>
                    Loyalty & Rewards
                  </Typography>
                  <Typography variant="h3" sx={{ fontWeight: 800, color: '#ffffff', mb: 1 }}>
                    GUC Loyalty Partners
                  </Typography>
                  <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                    Curated offers that match the dashboard, gym, and court experience.
                  </Typography>
                  <Stack direction="row" spacing={3} sx={{ mt: 3, flexWrap: 'wrap' }}>
                    <Stack>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>Active Partners</Typography>
                      <Typography variant="h4" sx={{ fontWeight: 700, color: '#ffffff' }}>{partners.length}</Typography>
                    </Stack>
                    <Divider flexItem orientation="vertical" sx={{ borderColor: tokens.border, display: { xs: 'none', sm: 'block' } }} />
                    <Stack>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>Average Discount</Typography>
                      <Typography variant="h4" sx={{ fontWeight: 700, color: '#ffffff' }}>
                        {averageDiscount !== null ? `${averageDiscount}%` : '--'}
                      </Typography>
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
                  <RedeemOutlinedIcon sx={{ fontSize: 80, color: isLight ? '#047857' : '#c4b5fd' }} />
                </Box>
              </Stack>
            </Box>

            <DashboardCard sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 3 }}>
              <Stack spacing={3}>
                <TextField
                  fullWidth
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by company name, promo code, or description"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: tokens.muted }} />
                      </InputAdornment>
                    ),
                  }}
                />
                <Stack direction="row" flexWrap="wrap" gap={1.5} sx={{ justifyContent: 'flex-start' }}>
                  {categories.map((category) => (
                    <Chip
                      key={category.value}
                      label={category.label}
                      icon={<LocalOfferOutlinedIcon fontSize="small" />}
                      variant={selectedCategory === category.value ? 'filled' : 'outlined'}
                      onClick={() => setSelectedCategory(category.value)}
                      sx={{
                        borderRadius: 999,
                        px: 0.5,
                        borderColor: tokens.border,
                        backgroundColor: selectedCategory === category.value ? tokens.soft : 'transparent',
                        color: selectedCategory === category.value
                          ? (isLight ? '#065f46' : '#ede9fe')
                          : tokens.muted,
                      }}
                    />
                  ))}
                </Stack>
              </Stack>
            </DashboardCard>

            {loading ? (
              <DashboardCard sx={{ p: 6, textAlign: 'center' }}>
                <Stack spacing={2} alignItems="center">
                  <CircularProgress color="success" />
                  <Typography variant="body2" sx={{ color: tokens.muted }}>
                    Loading loyalty partners...
                  </Typography>
                </Stack>
              </DashboardCard>
            ) : filteredPartners.length === 0 ? (
              <DashboardCard sx={{ p: { xs: 4, md: 6 }, textAlign: 'center' }}>
                <Stack spacing={2} alignItems="center">
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    No loyalty partners found
                  </Typography>
                  <Typography variant="body2" sx={{ color: tokens.muted }}>
                    {searchTerm || selectedCategory !== 'all'
                      ? 'Try adjusting your filters to discover more offers.'
                      : 'Check back later for new partners joining the program.'}
                  </Typography>
                </Stack>
              </DashboardCard>
            ) : (
              <Grid container spacing={{ xs: 2, md: 3 }}>
                {filteredPartners.map((partner) => {
                  const palette = getCategoryPalette(partner.category);
                  return (
                  <Grid item key={partner._id} xs={12} md={6} lg={4}>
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
                      {partner.brandLogo && (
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
                          <Box
                            component="img"
                            src={partner.brandLogo}
                            alt={partner.companyName}
                            sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                          />
                        </Box>
                      )}

                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {partner.companyName}
                          </Typography>
                          <Typography variant="body2" sx={{ color: tokens.muted }}>
                            {partner.brandDescription?.slice(0, 80) || 'Exclusive partner offer'}
                          </Typography>
                        </Box>
                        <Chip
                          label={partner.category || 'Other'}
                          size="small"
                          sx={{
                            borderRadius: 1,
                            fontWeight: 600,
                            backgroundColor: palette.soft,
                            color: palette.text,
                          }}
                        />
                      </Stack>

                      <Box
                        sx={{
                          display: 'flex',
                          gap: 2,
                          flexWrap: 'wrap',
                          alignItems: 'stretch',
                        }}
                      >
                        <Box
                          sx={{
                            flex: '0 0 auto',
                            minWidth: 120,
                            borderRadius: 2,
                            p: 2,
                            textAlign: 'center',
                            backgroundColor: palette.primary,
                            color: '#fff',
                          }}
                        >
                          <Typography variant="h3" sx={{ fontWeight: 800 }}>
                            {partner.discountRate ?? 0}%
                          </Typography>
                          <Typography variant="body2" sx={{ letterSpacing: 2 }}>
                            OFF
                          </Typography>
                        </Box>
                        <Stack
                          sx={{
                            flex: 1,
                            borderRadius: 2,
                            border: `1px dashed ${palette.primary}`,
                            p: 2,
                            justifyContent: 'center',
                            backgroundColor: palette.soft,
                          }}
                        >
                          <Typography variant="caption" sx={{ color: tokens.muted }}>
                            Use Code
                          </Typography>
                          <Typography
                            variant="h5"
                            sx={{
                              fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)',
                              letterSpacing: 4,
                              color: palette.primary,
                            }}
                          >
                            {partner.promoCode || 'COMINGSOON'}
                          </Typography>
                        </Stack>
                      </Box>

                      {partner.brandDescription && (
                        <Typography variant="body2" sx={{ color: tokens.muted }}>
                          {partner.brandDescription}
                        </Typography>
                      )}

                      <Stack spacing={1}>
                        {partner.contactEmail && (
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <EmailOutlinedIcon fontSize="small" sx={{ color: tokens.muted }} />
                            <Link
                              href={`mailto:${partner.contactEmail}`}
                              underline="hover"
                              sx={{ color: isLight ? 'success.main' : '#c4b5fd' }}
                            >
                              {partner.contactEmail}
                            </Link>
                          </Stack>
                        )}
                        {partner.contactPhone && (
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <CallOutlinedIcon fontSize="small" sx={{ color: tokens.muted }} />
                            <Typography variant="body2">{partner.contactPhone}</Typography>
                          </Stack>
                        )}
                        {partner.website && (
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <LanguageOutlinedIcon fontSize="small" sx={{ color: tokens.muted }} />
                            <Link
                              href={partner.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              underline="hover"
                              sx={{ color: isLight ? 'success.main' : '#c4b5fd' }}
                            >
                              Visit website
                            </Link>
                          </Stack>
                        )}
                      </Stack>

                      {partner.termsAndConditions && (
                        <Accordion elevation={0} disableGutters sx={{
                          background: 'transparent',
                          border: `1px solid ${tokens.border}`,
                          borderRadius: 2,
                          '&:before': { display: 'none' },
                        }}>
                          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Typography variant="subtitle2">Terms & Conditions</Typography>
                          </AccordionSummary>
                          <AccordionDetails>
                            <Typography variant="body2" sx={{ color: tokens.muted }}>
                              {partner.termsAndConditions}
                            </Typography>
                          </AccordionDetails>
                        </Accordion>
                      )}
                    </DashboardCard>
                  </Grid>
                );
                })}
              </Grid>
            )}
          </Stack>
        </Container>
      </Box>
    </DashboardLayout>
  );
}
