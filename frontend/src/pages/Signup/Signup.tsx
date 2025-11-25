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
import { styled } from '@mui/material/styles';
import { registerWithoutLogin } from '../../api/auth';
import ColorModeSelect from '../../shared-theme/ColorModeSelect';
import { SitemarkIcon } from '../../components/sign-up/CustomIcons';

const Card = styled(MuiCard)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'center',
  width: '100%',
  padding: theme.spacing(4),
  gap: theme.spacing(2),
  margin: 'auto',
  boxShadow:
    'hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',
  [theme.breakpoints.up('sm')]: {
    maxWidth: '500px',
  },
  ...theme.applyStyles('dark', {
    boxShadow:
      'hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
  }),
}));

const SignUpContainer = styled(Stack)(({ theme }) => ({
  height: 'calc((1 - var(--template-frame-height, 0)) * 100dvh)',
  minHeight: '100%',
  padding: theme.spacing(2),
  [theme.breakpoints.up('sm')]: {
    padding: theme.spacing(4),
  },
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
  const [taxCard, setTaxCard] = React.useState<File | null>(null);
  const [logo, setLogo] = React.useState<File | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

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
        const formData = new FormData();
        formData.append('email', email);
        formData.append('password', password);
        formData.append('role', role);
        formData.append('companyName', companyName);
        formData.append('firstName', firstName);
        formData.append('lastName', lastName);
        if (contactPhone) formData.append('contactPhone', contactPhone);
        if (businessDescription) formData.append('businessDescription', businessDescription);
        if (taxCard) formData.append('taxCard', taxCard);
        if (logo) formData.append('logo', logo);

        await registerWithoutLogin(formData);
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
    <SignUpContainer direction="column" justifyContent="space-between">
      <ColorModeSelect sx={{ position: 'fixed', top: '1rem', right: '1rem' }} />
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
                    onChange={(e) => setTaxCard(e.target.files?.[0] || null)}
                  />
                </Button>
                {taxCard && <Typography variant="caption">{taxCard.name}</Typography>}
              </FormControl>
              <FormControl>
                <FormLabel htmlFor="logo">Company Logo (Required)</FormLabel>
                <Button variant="outlined" component="label">
                  Upload Logo
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={(e) => setLogo(e.target.files?.[0] || null)}
                  />
                </Button>
                {logo && <Typography variant="caption">{logo.name}</Typography>}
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
    </SignUpContainer>
  );
}

export default Signup;
