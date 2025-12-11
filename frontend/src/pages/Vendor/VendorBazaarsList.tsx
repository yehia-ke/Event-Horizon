import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import type { JwtPayload } from 'jwt-decode';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import { alpha } from '@mui/material/styles';
import PlaceIcon from '@mui/icons-material/Place';
import EventIcon from '@mui/icons-material/Event';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PageContainer from './components/PageContainer';

// 👇 Extend default JwtPayload
interface CustomJwtPayload extends JwtPayload {
  id: string;
  email: string;
  role: string;
}

interface Bazaar {
  _id: string;
  eventName: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  registrationDeadline: string;
  eventType: string;
}

export default function VendorBazaarsList() {
  const navigate = useNavigate();
  const [bazaars, setBazaars] = useState<Bazaar[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [appliedByBazaar, setAppliedByBazaar] = useState<Record<string, { applicationId: string; status: string }>>({});
  const [actionMessage, setActionMessage] = useState<string>("");

  // 🔐 Check user role on mount - Only allow vendors
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      const decoded = jwtDecode<CustomJwtPayload>(token);
      if (decoded.role !== "vendor") {
        alert("🚫 You are not authorized to access this page.");
        navigate("/unauthorized");
        return;
      }
    } catch (err) {
      console.error("Token decoding failed:", err);
      navigate("/login");
    }
  }, [navigate]);

  // 📦 Fetch upcoming bazaars
  useEffect(() => {
    async function fetchBazaars() {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:4000/api/bazaars", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to fetch bazaars");
        const data = await res.json();
        
        // Filter for upcoming bazaars only
        const upcomingBazaars = data.filter((bazaar: Bazaar) => 
          new Date(bazaar.startTime) >= new Date()
        );
        
        setBazaars(upcomingBazaars);
      } catch (err: unknown) {
        console.error(err);
        setError("❌ Failed to load bazaars");
      } finally {
        setLoading(false);
      }
    }
    fetchBazaars();
  }, []);

  // 📄 Fetch my applications to know which bazaars are already applied
  useEffect(() => {
    async function fetchMyApplications() {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const res = await fetch("http://localhost:4000/api/vendors/applications", {
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        });
        if (!res.ok) throw new Error("Failed to fetch applications");
        const data = await res.json();
        // Build map: bazaar eventId -> applicationId, status (only bazaar type)
        const map: Record<string, { applicationId: string; status: string }> = {};
        for (const app of data) {
          if ((app.eventType === 'bazaar') && app.eventId) {
            map[app.eventId] = { applicationId: app._id, status: app.status };
          }
        }
        setAppliedByBazaar(map);
      } catch (err) {
        console.error("Failed to fetch my applications", err);
      }
    }
    fetchMyApplications();
  }, []);

  // 📝 Navigate to vendor application page
  function handleApply(bazaarId: string) {
    navigate(`/vendor/apply/${bazaarId}`);
  }

  // 🔄 Cancel (un-apply) an existing bazaar application
  async function handleCancel(bazaarId: string) {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setActionMessage("You must be logged in to cancel.");
        return;
      }
      const info = appliedByBazaar[bazaarId];
      if (!info?.applicationId) {
        setActionMessage("No application found to cancel for this bazaar.");
        return;
      }
      const res = await fetch(`http://localhost:4000/api/vendors/applications/${info.applicationId}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to cancel application');
      }
      setActionMessage("✅ Application cancelled successfully.");
      // Refresh applications map
      const appsRes = await fetch("http://localhost:4000/api/vendors/applications", {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (appsRes.ok) {
        const data = await appsRes.json();
        const map: Record<string, { applicationId: string; status: string }> = {};
        for (const app of data) {
          if ((app.eventType === 'bazaar') && app.eventId) {
            map[app.eventId] = { applicationId: app._id, status: app.status };
          }
        }
        setAppliedByBazaar(map);
      }
    } catch (err) {
      console.error(err);
      setActionMessage("❌ Failed to cancel application.");
    } finally {
      setTimeout(() => setActionMessage(""), 3000);
    }
  }

  return (
    <PageContainer>
      {loading ? (
        <Alert severity="info">Loading bazaars...</Alert>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : bazaars.length === 0 ? (
        <Alert severity="warning">No upcoming bazaars found. Check back later.</Alert>
      ) : (
        <Stack spacing={3}>
          <Typography variant="body2" color="text.secondary">
            Discover upcoming bazaars and apply to showcase your products.
          </Typography>
          <Grid container spacing={3}>
            {bazaars.map((bazaar, index) => {
              const deadlinePassed = new Date(bazaar.registrationDeadline) < new Date();
              return (
                <Grid key={bazaar._id} item xs={12} sm={6} md={4}>
                  <Card
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      backdropFilter: 'blur(16px)',
                      background: (theme) => theme.palette.mode === 'dark'
                        ? 'rgba(30, 20, 50, 0.45)'
                        : 'rgba(255, 255, 255, 0.85)',
                      border: (theme) => `1px solid ${theme.palette.mode === 'dark'
                        ? 'rgba(167, 139, 250, 0.25)'
                        : 'rgba(124, 58, 237, 0.2)'}`,
                      borderRadius: 3,
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: (theme) => theme.palette.mode === 'dark'
                        ? '0 8px 32px rgba(0,0,0,0.45)'
                        : '0 8px 32px rgba(124,58,237,0.12)',
                      '&:hover': {
                        transform: 'translateY(-8px)',
                        borderColor: 'primary.main',
                        borderWidth: '2px',
                        boxShadow: (theme) => theme.palette.mode === 'dark'
                          ? `0 16px 56px ${alpha(theme.palette.primary.main, 0.5)}`
                          : `0 16px 56px ${alpha(theme.palette.primary.main, 0.25)}`,
                      },
                    }}
                  >
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        width: 120,
                        height: 120,
                        borderRadius: '0 0 0 100%',
                        background: (theme) => `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.15)}, ${alpha(theme.palette.primary.dark, 0.05)})`,
                        zIndex: 0,
                      }}
                    />
                    <CardContent sx={{ flexGrow: 1, position: 'relative', zIndex: 1 }}>
                      <Stack spacing={2}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <StorefrontIcon sx={{ color: 'primary.main', fontSize: 28 }} />
                            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                              {bazaar.eventName}
                            </Typography>
                          </Box>
                        </Box>
                        
                        <Typography variant="body2" color="text.secondary" sx={{ minHeight: 48, lineHeight: 1.6 }}>
                          {bazaar.description}
                        </Typography>
                        
                        <Stack spacing={1.2} sx={{ mt: 1.5 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <PlaceIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                            <Typography variant="body2" color="text.secondary">
                              {bazaar.location}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <EventIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                            <Typography variant="body2" color="text.secondary">
                              {new Date(bazaar.startTime).toLocaleDateString()} - {new Date(bazaar.endTime).toLocaleDateString()}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <AccessTimeIcon sx={{ fontSize: 18, color: deadlinePassed ? 'error.main' : 'warning.main' }} />
                            <Typography variant="body2" color={deadlinePassed ? 'error.main' : 'warning.main'} sx={{ fontWeight: 600 }}>
                              Deadline: {new Date(bazaar.registrationDeadline).toLocaleDateString()}
                            </Typography>
                          </Box>
                        </Stack>
                        
                        <Box sx={{ mt: 1.5, display: 'flex', gap: 1 }}>
                          <Chip 
                            size="small" 
                            label={bazaar.eventType.toUpperCase()} 
                            sx={{
                              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.15),
                              color: 'primary.main',
                              fontWeight: 600,
                              borderRadius: 2,
                            }}
                          />
                        </Box>
                        
                        {actionMessage && (
                          <Alert severity={actionMessage.startsWith('✅') ? 'success' : 'error'} sx={{ mt: 1 }}>
                            {actionMessage}
                          </Alert>
                        )}

                        {deadlinePassed ? (
                          <Button 
                            disabled 
                            fullWidth 
                            variant="outlined" 
                            color="error" 
                            sx={{ 
                              mt: 2,
                              py: 1.2,
                              borderRadius: 2,
                              fontWeight: 600,
                            }}
                          >
                            Deadline Passed
                          </Button>
                        ) : (() => {
                          const applied = appliedByBazaar[bazaar._id];
                          if (applied && ['pending','accepted'].includes(applied.status)) {
                            return (
                              <Button
                                fullWidth
                                variant="outlined"
                                color="warning"
                                onClick={() => handleCancel(bazaar._id)}
                                sx={{ 
                                  mt: 2,
                                  py: 1.2,
                                  borderRadius: 2,
                                  fontWeight: 600,
                                }}
                              >
                                Cancel Application
                              </Button>
                            );
                          }
                          return (
                            <Button
                              fullWidth
                              variant="contained"
                              onClick={() => handleApply(bazaar._id)}
                              sx={{ 
                                mt: 2,
                                py: 1.2,
                                borderRadius: 2,
                                fontWeight: 600,
                                background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
                                boxShadow: 'none',
                                '&:hover': {
                                  boxShadow: (theme) => `0 4px 16px ${alpha(theme.palette.primary.main, 0.4)}`,
                                },
                              }}
                            >
                              Apply Now
                            </Button>
                          );
                        })()}
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Stack>
      )}
    </PageContainer>
  );
}