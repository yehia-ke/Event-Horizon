import * as React from 'react';
import { useNavigate } from 'react-router-dom';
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
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import AutoFixHighRoundedIcon from '@mui/icons-material/AutoFixHighRounded';
import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded';
import SettingsSuggestRoundedIcon from '@mui/icons-material/SettingsSuggestRounded';
import ThumbUpAltRoundedIcon from '@mui/icons-material/ThumbUpAltRounded';
import { styled } from '@mui/material/styles';
import { registerWithoutLogin } from '../../api/auth';
import ColorModeIconDropdown from '../../shared-theme/ColorModeIconDropdown';
import { SitemarkIcon } from '../../components/sign-in/CustomIcons';

const Card = styled(MuiCard)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'center',
  width: '100%',
  padding: theme.spacing(2),
  gap: theme.spacing(2),
   margin: '1rem auto',
   maxHeight: 'calc(100vh - 2rem)',
   overflow: 'auto',
  boxShadow:
    'hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',
  [theme.breakpoints.up('sm')]: {
    maxWidth: '500px',
    padding: theme.spacing(4),
  },
  ...theme.applyStyles('dark', {
    boxShadow:
      'hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
  }),
}));

const PageContainer = styled(Stack)(({ theme }) => ({
  minHeight: '100vh',
  marginTop: 0,
  overflow: 'auto',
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

// Helper function to compress images and convert to base64
const compressImage = (file: File, maxSizeMB = 1): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Calculate new dimensions (max 1920px width)
        const maxWidth = 1920;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Start with quality 0.8 and reduce if needed
        let quality = 0.8;
        const tryCompress = () => {
          const base64 = canvas.toDataURL('image/jpeg', quality);
          const sizeMB = (base64.length * 3) / (4 * 1024 * 1024); // Approximate size in MB
          
          // If size is acceptable or quality is already very low, use this version
          if (sizeMB <= maxSizeMB || quality <= 0.3) {
            resolve(base64);
          } else {
            // Reduce quality and try again
            quality -= 0.1;
            tryCompress();
          }
        };
        
        tryCompress();
      };
      img.onerror = () => reject(new Error('Failed to load image'));
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
  });
};

function Signup() {
  const navigate = useNavigate();
  const allowedRoles = ['student', 'staff', 'professor', 'ta', 'vendor'];
  
  const [role, setRole] = React.useState('student');
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [gucId, setGucId] = React.useState('');
  const [companyName, setCompanyName] = React.useState('');
  const [contactPhone, setContactPhone] = React.useState('');
  const [businessDescription, setBusinessDescription] = React.useState('');
  const [taxCard, setTaxCard] = React.useState<string | null>(null);
  const [taxCardName, setTaxCardName] = React.useState<string>('');
  const [logo, setLogo] = React.useState<string | null>(null);
  const [logoName, setLogoName] = React.useState<string>('');
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleTaxCardChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setTaxCardName(file.name);
    
    try {
      // If it's an image, compress it
      if (file.type.startsWith('image/')) {
        const compressed = await compressImage(file, 2); // Max 2MB
        setTaxCard(compressed);
      } else {
        // PDF files - convert to base64
        const reader = new FileReader();
        reader.onload = () => {
          setTaxCard(reader.result as string);
        };
        reader.onerror = () => {
          setError('Failed to read PDF file. Please try again.');
        };
        reader.readAsDataURL(file);
      }
    } catch (error) {
      console.error('Error processing tax card:', error);
      setError('Failed to process tax card file. Please try again.');
    }
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setLogoName(file.name);
    
    try {
      // Compress logo images to max 1MB
      const compressed = await compressImage(file, 1);
      setLogo(compressed);
    } catch (error) {
      console.error('Error compressing logo:', error);
      setError('Failed to process logo file. Please try again.');
    }
  };

  const validateFields = (): string | null => {
    if (!email) return 'Email is required';
    if (!password || password.length < 6) return 'Password must be at least 6 characters';
    
    if (role === 'vendor') {
      if (!companyName) return 'Company name is required';
      if (!firstName) return 'Vendor first name is required';
      if (!lastName) return 'Vendor last name is required';
      if (!taxCard) return 'Tax card is required to prove company validity';
      if (!logo) return 'Company logo is required';
    } else {
      const emailLower = email.toLowerCase();
      if (role === 'student') {
        if (!emailLower.endsWith('@student.guc.edu.eg')) {
          return 'Student accounts must use @student.guc.edu.eg email';
        }
      } else if (['staff', 'professor', 'ta'].includes(role)) {
        if (!emailLower.endsWith('@guc.edu.eg')) {
          return 'Staff, Professor, and TA accounts must use @guc.edu.eg email';
        }
      }
      if (!firstName) return 'First name is required';
      if (!lastName) return 'Last name is required';
      if (!gucId) return 'GUC ID is required';
    }
    return null;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    
    if (!allowedRoles.includes(role)) {
      setError('Selected role cannot be created from this signup page');
      return;
    }

    const missing = validateFields();
    if (missing) {
      setError(missing);
      return;
    }

    try {
      setIsSubmitting(true);

      if (role === 'vendor') {
        const payload: Record<string, unknown> = {
          email,
          password,
          role,
          companyName,
          firstName,
          lastName,
        };
        if (contactPhone) payload.contactPhone = contactPhone;
        if (businessDescription) payload.businessDescription = businessDescription;
        if (taxCard) payload.taxCard = taxCard;
        if (logo) payload.logo = logo;

        await registerWithoutLogin(payload);
      } else {
        const payload: Record<string, unknown> = { email, password, role };
        payload.firstName = firstName;
        payload.lastName = lastName;
        payload.gucId = gucId;

        const response = await registerWithoutLogin(payload) as { message?: string; requiresVerification?: boolean };
        
        if (response && response.requiresVerification) {
          navigate('/login', { 
            state: { 
              message: response.message || 'Registration successful! Please check your email to verify your account.'
            } 
          });
          return;
        }
      }
      
      let message: string;
      const rolesNeedingApproval = ['staff', 'ta', 'professor'];
      if (rolesNeedingApproval.includes(role)) {
        message = "You'll be sent a verification link once your account has been approved";
      } else {
        message = 'Account created successfully! Please log in to continue.';
      }
      
      navigate('/login', { state: { message } });
    } catch (err: unknown) {
      let bodyMessage: string | undefined;
      if (typeof err === 'object' && err !== null && Object.prototype.hasOwnProperty.call(err, 'body')) {
        const maybeBody = (err as unknown as { body?: unknown }).body;
        if (maybeBody && typeof maybeBody === 'object' && 'message' in maybeBody) {
          bodyMessage = (maybeBody as { message?: string }).message;
        }
      }
      const message = bodyMessage || (err instanceof Error ? err.message : String(err));
      setError(message || 'Signup failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer direction="row">
      <Box sx={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 1000, display: 'flex', gap: 1 }}>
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
        <ColorModeIconDropdown />
      </Box>
      
      <Box sx={{ display: { xs: 'none', md: 'flex' }, width: '50%' }}>
        <InspirationContent />
      </Box>
      
      <Stack
        sx={{
          width: { xs: '100%', md: '50%' },
          alignItems: 'center',
          justifyContent: 'center',
          padding: { xs: 2, sm: 3, md: 4 },
          overflow: 'auto',
          maxHeight: '100vh',
        }}
      >
        <Card variant="outlined">
          <SitemarkIcon />
          <Typography
            component="h1"
            variant="h4"
            sx={{ width: '100%', fontSize: 'clamp(2rem, 10vw, 2.15rem)' }}
          >
            Sign up
          </Typography>
        
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <FormControl fullWidth>
            <FormLabel htmlFor="role">Role</FormLabel>
            <Select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {allowedRoles.map((r) => (
                <MenuItem key={r} value={r}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {role === 'vendor' ? (
            <>
              <FormControl>
                <FormLabel htmlFor="companyName">Company Name</FormLabel>
                <TextField
                  id="companyName"
                  placeholder="Enter company name"
                  fullWidth
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="firstName">First Name</FormLabel>
                <TextField
                  id="firstName"
                  placeholder="Enter first name"
                  fullWidth
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="lastName">Last Name</FormLabel>
                <TextField
                  id="lastName"
                  placeholder="Enter last name"
                  fullWidth
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="contactPhone">Contact Phone (Optional)</FormLabel>
                <TextField
                  id="contactPhone"
                  placeholder="Enter contact phone"
                  fullWidth
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="businessDescription">Business Description (Optional)</FormLabel>
                <TextField
                  id="businessDescription"
                  placeholder="Describe your business"
                  multiline
                  rows={3}
                  fullWidth
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                />
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="taxCard">Tax Card (Required)</FormLabel>
                <Button variant="outlined" component="label">
                  Upload Tax Card
                  <input
                    type="file"
                    hidden
                    accept="image/*,.pdf"
                    onChange={handleTaxCardChange}
                  />
                </Button>
                {taxCard && <Typography variant="caption">{taxCardName}</Typography>}
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="logo">Company Logo (Required)</FormLabel>
                <Button variant="outlined" component="label">
                  Upload Logo
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={handleLogoChange}
                  />
                </Button>
                {logo && <Typography variant="caption">{logoName}</Typography>}
              </FormControl>
            </>
          ) : (
            <>
              <FormControl>
                <FormLabel htmlFor="firstName">First Name</FormLabel>
                <TextField
                  id="firstName"
                  placeholder="Enter first name"
                  fullWidth
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="lastName">Last Name</FormLabel>
                <TextField
                  id="lastName"
                  placeholder="Enter last name"
                  fullWidth
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="gucId">GUC ID</FormLabel>
                <TextField
                  id="gucId"
                  placeholder="Enter GUC ID"
                  fullWidth
                  value={gucId}
                  onChange={(e) => setGucId(e.target.value)}
                />
              </FormControl>
            </>
          )}

          <FormControl>
            <FormLabel htmlFor="email">Email</FormLabel>
            <TextField
              id="email"
              type="email"
              placeholder={role === 'student' ? 'name@student.guc.edu.eg' : 'name@guc.edu.eg'}
              fullWidth
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormControl>
          
          <FormControl>
            <FormLabel htmlFor="password">Password</FormLabel>
            <TextField
              id="password"
              type="password"
              placeholder="••••••"
              fullWidth
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormControl>

          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating account...' : 'Sign up'}
          </Button>
        </Box>
        
        <Typography sx={{ textAlign: 'center' }}>
          Already have an account?{' '}
          <Link
            component="button"
            type="button"
            onClick={() => navigate('/login')}
            variant="body2"
            sx={{ alignSelf: 'center', cursor: 'pointer' }}
          >
            Sign in
          </Link>
        </Typography>
      </Card>
      </Stack>
    </PageContainer>
  );
}

export default Signup;
