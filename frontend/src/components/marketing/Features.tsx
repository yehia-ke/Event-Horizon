import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import { motion } from 'framer-motion';

const servicesList = [
  'Music & Concerts',
  'Tech & Networking',
  'Food & Drink Festivals',
  'Sports & Outdoor Adventures',
  'Art & Culture Exhibitions',
  'Workshops & Masterclasses',
];

export default function Services() {
  return (
    <Box sx={{ py: 10, bgcolor: 'background.default' }}>
      <Container>
        <Grid container spacing={8}>
          {/* Left Column */}
          <Grid item xs={12} md={6}>
            <Stack spacing={3}>
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                viewport={{ once: true }}
              >
                <Stack direction="row" alignItems="center" spacing={1} sx={{ color: '#FFD700' }}>
                  <RadioButtonCheckedIcon fontSize="small" />
                  <Typography variant="subtitle2" fontWeight="bold" textTransform="uppercase">
                    Something for everyone
                  </Typography>
                </Stack>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                viewport={{ once: true }}
              >
                <Typography variant="h2" fontWeight="bold" gutterBottom>
                  Explore Your{' '}
                  <Box component="span" sx={{ color: '#FFD700' }}>
                    Passions
                  </Box>
                </Typography>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                viewport={{ once: true }}
              >
                <Typography variant="body1" color="text.secondary" sx={{ fontSize: '1.1rem' }}>
                  From intimate workshops to massive festivals, find the perfect event to connect with others and pursue your interests.
                </Typography>
              </motion.div>
            </Stack>
          </Grid>

          {/* Right Column */}
          <Grid item xs={12} md={6}>
            <Box
              sx={{
                bgcolor: 'background.paper',
                p: 5,
                borderRadius: 4,
                boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
              }}
            >
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                viewport={{ once: true }}
              >
                <Typography variant="h5" fontWeight="bold" gutterBottom sx={{ mb: 3 }}>
                  Discover Categories
                </Typography>
              </motion.div>

              <List>
                {servicesList.map((service, index) => (
                  <motion.div
                    key={service}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    viewport={{ once: true }}
                  >
                    <ListItem disableGutters sx={{ py: 1.5 }}>
                      <ListItemIcon sx={{ minWidth: 40, color: '#FFD700' }}>
                        <CheckCircleOutlineIcon />
                      </ListItemIcon>
                      <ListItemText
                        primary={service}
                        primaryTypographyProps={{
                          variant: 'h6',
                          fontWeight: 'medium',
                        }}
                      />
                    </ListItem>
                  </motion.div>
                ))}
              </List>
            </Box>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
