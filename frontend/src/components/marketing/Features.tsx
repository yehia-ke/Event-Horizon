import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import WorkRoundedIcon from '@mui/icons-material/WorkRounded';

const items = [
  {
    icon: <SchoolRoundedIcon />,
    title: 'Academic Workshops',
    description:
      'Enhance your skills and knowledge with workshops led by professors and industry experts.',
  },
  {
    icon: <GroupsRoundedIcon />,
    title: 'Social Gatherings',
    description:
      'Meet new people and make lasting connections at our various social events and mixers.',
  },
  {
    icon: <WorkRoundedIcon />,
    title: 'Career Fairs',
    description:
      'Connect with top employers and explore internship and job opportunities.',
  },
];

export default function Features() {
  return (
    <Container id="features" sx={{ py: { xs: 8, sm: 16 } }}>
      <Box sx={{ width: { sm: '100%', md: '60%' }, mb: { xs: 5, md: 8 } }}>
        <Typography
          component="h2"
          variant="h4"
          gutterBottom
          sx={{ color: 'text.primary' }}
        >
          Event Categories
        </Typography>
        <Typography
          variant="body1"
          sx={{ color: 'text.secondary' }}
        >
          Discover a wide range of events tailored to your interests. From academic excellence to social fun, we have something for everyone.
        </Typography>
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
          gap: 4,
        }}
      >
        {items.map(({ icon, title, description }, index) => (
          <Card
            key={index}
            variant="outlined"
            sx={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flexGrow: 1,
              p: 3,
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: (theme) => theme.shadows[4],
                borderColor: 'primary.main',
              },
            }}
          >
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'start',
                gap: 2,
              }}
            >
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 1.5,
                  bgcolor: 'primary.light',
                  color: 'primary.contrastText',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {icon}
              </Box>
              <Typography variant="h6" component="div">
                {title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {description}
              </Typography>
            </Box>
          </Card>
        ))}
      </Box>
    </Container>
  );
}
