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

  // 📝 Navigate to vendor application page
  function handleApply(bazaarId: string) {
    navigate(`/vendor/apply/${bazaarId}`);
  }

  return (
    <PageContainer
      title="Available Bazaars"
      breadcrumbs={[{ title: 'Dashboard', path: '/vendor' }, { title: 'Bazaars' }]}
      actions={
        <Button variant="outlined" onClick={() => navigate('/vendor')}>
          Back
        </Button>
      }
    >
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
            {bazaars.map((bazaar) => {
              const deadlinePassed = new Date(bazaar.registrationDeadline) < new Date();
              return (
                <Grid key={bazaar._id} item xs={12} sm={6} md={4}>
                  <Card
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      cursor: 'default',
                      backdropFilter: 'blur(16px)',
                      background: (theme) => theme.palette.mode === 'dark'
                        ? 'rgba(30, 20, 50, 0.40)'
                        : 'rgba(255, 255, 255, 0.85)',
                      border: (theme) => `1px solid ${theme.palette.mode === 'dark'
                        ? 'rgba(167, 139, 250, 0.25)'
                        : 'rgba(124, 58, 237, 0.25)'}`,
                      borderRadius: 3,
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.3s ease',
                      boxShadow: (theme) => theme.palette.mode === 'dark'
                        ? '0 8px 32px rgba(0,0,0,0.45)'
                        : '0 8px 32px rgba(124,58,237,0.15)',
                      '&:hover': {
                        transform: 'translateY(-6px)',
                        borderColor: 'primary.main',
                        boxShadow: (theme) => theme.palette.mode === 'dark'
                          ? `0 12px 48px ${theme.palette.primary.main}50`
                          : `0 12px 48px ${theme.palette.primary.main}30`,
                      },
                    }}
                  >
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Stack spacing={1.2}>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          {bazaar.eventName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ minHeight: 56 }}>
                          {bazaar.description}
                        </Typography>
                        <Stack spacing={0.75} sx={{ mt: 1 }}>
                          <Typography variant="caption" color="text.secondary">
                            Location: <Typography component="span" variant="caption" color="text.primary">{bazaar.location}</Typography>
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Start: <Typography component="span" variant="caption" color="text.primary">{new Date(bazaar.startTime).toLocaleDateString()}</Typography>
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            End: <Typography component="span" variant="caption" color="text.primary">{new Date(bazaar.endTime).toLocaleDateString()}</Typography>
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Deadline: <Typography component="span" variant="caption" color={deadlinePassed ? 'error.main' : 'warning.main'}>{new Date(bazaar.registrationDeadline).toLocaleDateString()}</Typography>
                          </Typography>
                        </Stack>
                        <Box sx={{ mt: 1 }}>
                          <Chip size="small" label={bazaar.eventType} color="primary" />
                        </Box>
                        {deadlinePassed ? (
                          <Button disabled fullWidth variant="outlined" color="error" sx={{ mt: 1 }}>
                            Deadline Passed
                          </Button>
                        ) : (
                          <Button
                            fullWidth
                            variant="contained"
                            onClick={() => handleApply(bazaar._id)}
                            sx={{ mt: 1 }}
                          >
                            Apply Now
                          </Button>
                        )}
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