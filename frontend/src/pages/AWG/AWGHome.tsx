import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import GroupIcon from '@mui/icons-material/Group';
import SchoolIcon from '@mui/icons-material/School';
import { getCurrentUser, type CurrentUser } from '../../api/user';
import { getUserById } from '../../api/users';
import CreateAWGEvent from './components/CreateAWGEvent';
import MyAWGEvents from './components/MyAWGEvents';

export default function AWGHome() {
  const [user, setUser] = React.useState<CurrentUser | null>(null);
  const [advisor, setAdvisor] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const userData = await getCurrentUser();
        console.log('AWG User Data:', userData);
        setUser(userData);

        // Fetch academic advisor details if available
        if ((userData as any).academicAdvisor) {
          try {
            const advisorData = await getUserById((userData as any).academicAdvisor);
            setAdvisor(advisorData);
          } catch (err) {
            console.error('Failed to fetch advisor data:', err);
            // Don't fail if advisor can't be fetched
          }
        }
      } catch (err) {
        console.error('Error fetching AWG data:', err);
        // Check if it's an authentication error
        if ((err as any)?.status === 401 || (err as any)?.status === 403) {
          setError('Please log in to access AWG information');
        } else {
          setError(`Failed to load AWG information: ${(err as Error).message}`);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  const awgName = (user as any)?.awgName || 'AWG';
  const visionMission = (user as any)?.visionMission;

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: 3 }}>
      <Stack spacing={3}>
        {/* Hero Section with Background */}
        <Box
          sx={{
            position: 'relative',
            borderRadius: 4,
            overflow: 'hidden',
            minHeight: 280,
            background: 'linear-gradient(135deg, rgba(0, 91, 65, 0.9) 0%, rgba(0, 77, 53, 0.95) 100%), url("https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop") center/cover',
            color: 'common.white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <Stack spacing={2} sx={{ p: 4, maxWidth: 700, position: 'relative', zIndex: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 2 }}>
              <GroupIcon sx={{ fontSize: 48 }} />
            </Box>
            <Typography variant="h3" sx={{ fontWeight: 700 }}>
              {awgName}
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.9 }}>
              Active Working Group Dashboard
            </Typography>
          </Stack>
        </Box>

        {/* Welcome Card - First */}
        <Card>
          <CardContent>
            <Typography variant="h5" gutterBottom sx={{ fontWeight: 600 }}>
              Welcome to Event Horizon
            </Typography>
            <Typography variant="body1" paragraph>
              As an Active Working Group (AWG), you have access to the Event Horizon platform to manage your group activities
              and engage with the campus community.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Create events for your AWG and they will be visible to all users once approved by the Events Office.
            </Typography>
          </CardContent>
        </Card>

        {/* Account Information - Second */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Account Information
            </Typography>
            <Stack spacing={1}>
              <Typography variant="body2" color="text.secondary">
                <strong>Email:</strong> {user?.email}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Role:</strong> AWG (Active Working Group)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Status:</strong> Active
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        {/* Vision & Mission Card */}
        {visionMission && (
          <Card>
            <CardContent>
              <Typography variant="h5" gutterBottom sx={{ fontWeight: 600 }}>
                Vision & Mission
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {visionMission}
              </Typography>
            </CardContent>
          </Card>
        )}

        {/* Academic Advisor Card */}
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <SchoolIcon color="primary" />
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                Academic Advisor
              </Typography>
            </Box>
            {advisor ? (
              <Stack spacing={1}>
                <Typography variant="body1">
                  <strong>Name:</strong>{' '}
                  {advisor.firstName && advisor.lastName
                    ? `${advisor.firstName} ${advisor.lastName}`
                    : 'Not available'}
                </Typography>
                <Typography variant="body1">
                  <strong>Email:</strong> {advisor.email}
                </Typography>
                {advisor.gucId && (
                  <Typography variant="body1">
                    <strong>GUC ID:</strong> {advisor.gucId}
                  </Typography>
                )}
              </Stack>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Academic advisor information not available
              </Typography>
            )}
          </CardContent>
        </Card>

        {/* Create Event Section */}
        <Box>
          <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, mb: 2 }}>
            Create Event
          </Typography>
          <CreateAWGEvent />
        </Box>

        {/* My Events Section */}
        <Box>
          <MyAWGEvents />
        </Box>
      </Stack>
    </Box>
  );
}
