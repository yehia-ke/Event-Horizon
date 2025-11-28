import { useState, useEffect } from 'react';
import {
  Box,
  Stack,
  Typography,
  TextField,
  Chip,
  Grid,
  Card,
  CardContent,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Link,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  CircularProgress,
  useTheme,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PhoneIcon from '@mui/icons-material/Phone';
import LanguageIcon from '@mui/icons-material/Language';
import DashboardLayout from '../Student/components/DashboardLayout';

import { getAllActiveLoyaltyPrograms } from '../../api/loyaltyProgram';
import type { LoyaltyProgram } from '../../api/loyaltyProgram';

export default function LoyaltyPartners() {
  const theme = useTheme();

  const [partners, setPartners] = useState<LoyaltyProgram[]>([]);
  const [filteredPartners, setFilteredPartners] = useState<LoyaltyProgram[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const categories = [
    'All',
    'Food & Beverage',
    'Fashion & Apparel',
    'Electronics',
    'Health & Beauty',
    'Education',
    'Entertainment',
    'Travel',
    'Services',
    'Other'
  ];

  useEffect(() => {
    loadPartners();
  }, []);

  useEffect(() => {
    filterPartners();
  }, [partners, selectedCategory, searchTerm]);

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

  function filterPartners() {
    let filtered = [...partners];

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(
        (p) => p.category?.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.companyName?.toLowerCase().includes(search) ||
          p.promoCode?.toLowerCase().includes(search) ||
          p.brandDescription?.toLowerCase().includes(search)
      );
    }

    setFilteredPartners(filtered);
  }

  return (
    <DashboardLayout>
      <Box maxWidth="lg" mx="auto" p={3}>
        {/* Page Header */}
        <Stack textAlign="center" mb={4}>
          <Typography variant="h4" fontWeight={700} color="text.primary">
            🎁 GUC Loyalty Partners
          </Typography>
          <Typography variant="body1" color="text.secondary" mt={1}>
            Exclusive discounts and offers for GUC students and staff
          </Typography>
        </Stack>

        {/* Search + Filters */}
        <Stack spacing={2} mb={3}>
          {/* Search */}
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Search by company name, promo code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          {/* Category Chips */}
          <Stack direction="row" flexWrap="wrap" gap={1} justifyContent="center">
            {categories.map((cat) => {
              const lower = cat.toLowerCase();
              return (
                <Chip
                  key={cat}
                  label={cat}
                  clickable
                  color={selectedCategory === lower ? "success" : "default"}
                  variant={selectedCategory === lower ? "filled" : "outlined"}
                  onClick={() => setSelectedCategory(lower)}
                  sx={{ borderRadius: "20px" }}
                />
              );
            })}
          </Stack>
        </Stack>

        {/* Partners Grid */}
        {loading ? (
          <Stack alignItems="center" mt={5}>
            <CircularProgress />
            <Typography mt={2}>Loading loyalty partners...</Typography>
          </Stack>
        ) : filteredPartners.length === 0 ? (
          <Stack textAlign="center" mt={6}>
            <Typography variant="h6">No loyalty partners found</Typography>
            <Typography variant="body2" color="text.secondary" mt={1}>
              {searchTerm || selectedCategory !== 'all'
                ? 'Try adjusting your filters'
                : 'Check back later for new partners'}
            </Typography>
          </Stack>
        ) : (
          <Grid container spacing={3} mt={1}>
            {filteredPartners.map((partner) => (
              <Grid item xs={12} sm={6} md={4} key={partner._id}>
                <Card
                  sx={{
                    borderRadius: 3,
                    boxShadow: theme.shadows[1],
                    height: "100%",
                  }}
                >
                  <CardContent>
                    {/* Logo */}
                    {partner.brandLogo && (
                      <Box
                        component="img"
                        src={partner.brandLogo}
                        alt={partner.companyName}
                        sx={{
                          width: "100%",
                          height: 110,
                          objectFit: "contain",
                          borderRadius: 2,
                          mb: 2,
                        }}
                      />
                    )}

                    {/* Title */}
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="h6" fontWeight={600}>
                        {partner.companyName}
                      </Typography>
                      <Chip
                        label={partner.category || "Other"}
                        size="small"
                        color="success"
                        variant="filled"
                        sx={{ borderRadius: "10px" }}
                      />
                    </Stack>

                    {/* Discount + Promo */}
                    <Stack direction="row" spacing={2} mt={2}>
                      <Box
                        sx={{
                          backgroundColor: theme.palette.success.light,
                          color: theme.palette.success.dark,
                          borderRadius: 2,
                          px: 2,
                          py: 1,
                          textAlign: "center",
                          minWidth: 70,
                        }}
                      >
                        <Typography fontWeight={700}>{partner.discountRate}%</Typography>
                        <Typography fontSize="0.7rem">OFF</Typography>
                      </Box>

                      <Box
                        sx={{
                          backgroundColor: theme.palette.grey[100],
                          borderRadius: 2,
                          px: 2,
                          py: 1,
                        }}
                      >
                        <Typography fontSize="0.75rem" color="text.secondary">
                          Use Code:
                        </Typography>
                        <Typography fontWeight={600}>{partner.promoCode}</Typography>
                      </Box>
                    </Stack>

                    {/* Description */}
                    {partner.brandDescription && (
                      <Typography variant="body2" mt={2} color="text.secondary">
                        {partner.brandDescription}
                      </Typography>
                    )}

                    {/* Contact */}
                    <List dense sx={{ mt: 1 }}>
                      {partner.contactEmail && (
                        <ListItem disableGutters>
                          <ListItemIcon><MailOutlineIcon fontSize="small" /></ListItemIcon>
                          <ListItemText
                            primary={
                              <Link href={`mailto:${partner.contactEmail}`} underline="hover">
                                {partner.contactEmail}
                              </Link>
                            }
                          />
                        </ListItem>
                      )}

                      {partner.contactPhone && (
                        <ListItem disableGutters>
                          <ListItemIcon><PhoneIcon fontSize="small" /></ListItemIcon>
                          <ListItemText primary={partner.contactPhone} />
                        </ListItem>
                      )}

                      {partner.website && (
                        <ListItem disableGutters>
                          <ListItemIcon><LanguageIcon fontSize="small" /></ListItemIcon>
                          <ListItemText
                            primary={
                              <Link
                                href={partner.website}
                                target="_blank"
                                underline="hover"
                              >
                                Visit Website
                              </Link>
                            }
                          />
                        </ListItem>
                      )}
                    </List>

                    {/* Terms */}
                    <Accordion sx={{ mt: 2 }}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography fontWeight={600}>Terms & Conditions</Typography>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Typography variant="body2" color="text.secondary">
                          {partner.termsAndConditions}
                        </Typography>
                      </AccordionDetails>
                    </Accordion>

                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </DashboardLayout>
  );
}
