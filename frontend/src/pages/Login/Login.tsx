import * as React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MuiCard from '@mui/material/Card';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import AutoFixHighRoundedIcon from '@mui/icons-material/AutoFixHighRounded';
import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded';
import SettingsSuggestRoundedIcon from '@mui/icons-material/SettingsSuggestRounded';
import ThumbUpAltRoundedIcon from '@mui/icons-material/ThumbUpAltRounded';
import { styled } from '@mui/material/styles';
import { login as apiLogin } from '../../api/auth';
import ColorModeIconDropdown from '../../shared-theme/ColorModeIconDropdown';
import { SitemarkIcon } from '../../components/sign-in/CustomIcons';

const Card = styled(MuiCard)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  maxWidth: 440,
  padding: theme.spacing(4),
  gap: theme.spacing(2),
  [theme.breakpoints.up('sm')]: {
    maxWidth: 460,
  },
  boxShadow:
    'hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',
  ...theme.applyStyles('dark', {
    boxShadow:
      'hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
  }),
}));

const PageContainer = styled(Stack)(({ theme }) => ({
  height: '100dvh',
  minHeight: '100dvh',
  marginTop: 0,
  overflow: 'hidden',
  position: 'relative',
  '&::before': {
    content: '""',
    display: 'block',
    position: 'absolute',
    zIndex: -1,
    inset: 0,
    backgroundImage:
      'radial-gradient(ellipse at 50% 50%, hsl(210, 100%, 97%), hsl(0, 0%, 100%))',
    backgroundRepeat: 'no-repeat',
    ...theme.applyStyles('dark', {
      backgroundImage:
        'radial-gradient(at 50% 50%, hsla(210, 100%, 16%, 0.5), hsl(220, 30%, 5%))',
    }),
  },
}));

const InspirationPanel = styled(Box)(({ theme }) => ({
  position: 'relative',
  flex: 1,
  minHeight: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.spacing(6),
  color: theme.palette.common.white,
  overflow: 'hidden',
  '&::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    backgroundImage: 'url(/Graduation.png)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    filter: 'blur(10px)',
    transform: 'scale(1.05)',
    zIndex: 0,
  },
  '&::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    zIndex: 0,
  },
}));

const featureItems = [
  {
    icon: <SettingsSuggestRoundedIcon sx={{ color: 'common.white' }} />,
    title: 'Adaptable performance',
    description:
      'Stay efficient with tooling that adapts to every tournament and vendor workflow.',
  },
  {
    icon: <ConstructionRoundedIcon sx={{ color: 'common.white' }} />,
    title: 'Built to scale',
    description:
      'Handle new events, attendees, and partners without reworking your stack.',
  },
  {
    icon: <ThumbUpAltRoundedIcon sx={{ color: 'common.white' }} />,
    title: 'Clear communication',
    description:
      'Centralize notifications so organizers, vendors, and students stay aligned.',
  },
  {
    icon: <AutoFixHighRoundedIcon sx={{ color: 'common.white' }} />,
    title: 'Smart automation',
    description:
      'Automated reminders, loyalty perks, and analytics keep engagement high.',
  },
];

function InspirationContent() {
  return (
    <InspirationPanel>
      <Stack
        sx={{
          position: 'relative',
          zIndex: 1,
          gap: 2,
          width: '100%',
          maxWidth: 420,
        }}
      >
        <Box sx={{ display: { xs: 'none', md: 'flex' } }}>
          <SitemarkIcon />
        </Box>
        <Typography variant="overline" sx={{ letterSpacing: 2, opacity: 0.9 }}>
          Event Horizon
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          Build unforgettable student experiences.
        </Typography>
        <Typography variant="body1" sx={{ opacity: 0.9 }}>
          Empower organizers with instant insights, automate reminders, and keep every attendee engaged at each milestone.
        </Typography>
        <Stack sx={{ gap: 2, mt: 2 }}>
          {featureItems.map((item, index) => (
            <Stack key={item.title + index} direction="row" sx={{ gap: 2 }}>
              {item.icon}
              <div>
                <Typography sx={{ fontWeight: 'medium' }}>{item.title}</Typography>
                <Typography variant="body2" sx={{ opacity: 0.85 }}>
                  {item.description}
                </Typography>
              </div>
            </Stack>
          ))}
        </Stack>
      </Stack>
    </InspirationPanel>
  );
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [emailError, setEmailError] = React.useState(false);
  const [emailErrorMessage, setEmailErrorMessage] = React.useState('');
  const [passwordError, setPasswordError] = React.useState(false);
  const [passwordErrorMessage, setPasswordErrorMessage] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (location.state && typeof location.state === 'object' && 'message' in location.state) {
      const message = (location.state as { message?: unknown }).message;
      if (typeof message === 'string') {
        setSuccessMessage(message);
        window.history.replaceState({}, '', location.pathname);
      }
    }
  }, [location]);

  const validateInputs = () => {
    let isValid = true;

    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      setEmailError(true);
      setEmailErrorMessage('Please enter a valid email address.');
      isValid = false;
    } else {
      setEmailError(false);
      setEmailErrorMessage('');
    }

    if (!password || password.length < 6) {
      setPasswordError(true);
      setPasswordErrorMessage('Password must be at least 6 characters long.');
      isValid = false;
    } else {
      setPasswordError(false);
      setPasswordErrorMessage('');
    }

    return isValid;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateInputs()) {
      return;
    }
    setError(null);
    try {
      const res = await apiLogin({ email, password });
      if (res && res.token) {
        localStorage.setItem('token', res.token);
        navigate('/dashboard');
      } else {
        throw new Error('Login failed: No token received');
      }
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'message' in err ? (err as { message?: unknown }).message : String(err);
      setError(typeof msg === 'string' ? msg : String(msg) || 'Login failed');
    }
  };

  return (
    <PageContainer component="main">
      <Box
        sx={(theme) => ({
          position: 'fixed',
          top: '1rem',
          right: '1rem',
          zIndex: theme.zIndex.appBar,
          display: 'flex',
          gap: 1,
        })}
      >
        <IconButton
          onClick={() => navigate('/')}
          sx={{
            backgroundColor: 'background.paper',
            boxShadow: 1,
            '&:hover': {
              backgroundColor: 'action.hover',
            },
          }}
        >
          <HomeRoundedIcon />
        </IconButton>
        <ColorModeIconDropdown size="small" />
      </Box>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        sx={{
          position: 'relative',
          width: '100%',
          height: '100%',
        }}
      >
        <Box
          sx={{
            width: { xs: '100%', md: '50%' },
            height: '100%',
          }}
        >
          <InspirationContent />
        </Box>
        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            width: { xs: '100%', md: '50%' },
            height: '100%',
            p: { xs: 3, md: 6 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Card variant="outlined">
            <SitemarkIcon />
            <Typography
              component="h1"
              variant="h4"
              sx={{ width: '100%', fontSize: 'clamp(2rem, 10vw, 2.15rem)' }}
            >
              Sign in
            </Typography>
            {successMessage && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {successMessage}
              </Alert>
            )}

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box
              component="form"
              onSubmit={handleSubmit}
              noValidate
              sx={{
                display: 'flex',
                flexDirection: 'column',
                width: '100%',
                gap: 2,
              }}
            >
              <FormControl>
                <FormLabel htmlFor="email">Email</FormLabel>
                <TextField
                  error={emailError}
                  helperText={emailErrorMessage}
                  id="email"
                  type="email"
                  name="email"
                  placeholder="student@student.guc.edu.eg"
                  autoComplete="email"
                  autoFocus
                  required
                  fullWidth
                  variant="outlined"
                  color={emailError ? 'error' : 'primary'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="password">Password</FormLabel>
                <TextField
                  error={passwordError}
                  helperText={passwordErrorMessage}
                  name="password"
                  placeholder="••••••"
                  type="password"
                  id="password"
                  autoComplete="current-password"
                  required
                  fullWidth
                  variant="outlined"
                  color={passwordError ? 'error' : 'primary'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </FormControl>
              <Button type="submit" fullWidth variant="contained">
                Sign in
              </Button>
            </Box>
            <Typography sx={{ textAlign: 'center' }}>
              Don&apos;t have an account?{' '}
              <Link
                component="button"
                type="button"
                onClick={() => navigate('/signup')}
                variant="body2"
                sx={{ alignSelf: 'center', cursor: 'pointer' }}
              >
                Sign up
              </Link>
            </Typography>
          </Card>
        </Box>
      </Stack>
    </PageContainer>
  );
}

export default Login;
