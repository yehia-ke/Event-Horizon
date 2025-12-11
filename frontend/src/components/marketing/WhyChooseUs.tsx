import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import InsightsIcon from '@mui/icons-material/Insights';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import AssessmentIcon from '@mui/icons-material/Assessment';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import { motion } from 'framer-motion';

const features = [
    {
        icon: <InsightsIcon fontSize="large" />,
        title: 'Curated Experiences',
        description: 'Hand-picked events to ensure quality and fun. We bring you the best of what your city has to offer.',
    },
    {
        icon: <LightbulbIcon fontSize="large" />,
        title: 'Vibrant Community',
        description: 'Connect with like-minded people, make new friends, and share unforgettable moments together.',
    },
    {
        icon: <AssessmentIcon fontSize="large" />,
        title: 'Seamless Booking',
        description: 'Easy registration, secure payments, and instant ticket management all in one place.',
    },
];

export default function WhyChooseUs() {
    return (
        <Box sx={{ py: 10, bgcolor: 'background.paper' }}>
            <Container>
                <Stack spacing={2} alignItems="center" textAlign="center" sx={{ mb: 8 }}>
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        viewport={{ once: true }}
                    >
                        <Stack direction="row" alignItems="center" spacing={1} justifyContent="center" sx={{ color: '#FFD700' }}>
                            <RadioButtonCheckedIcon fontSize="small" />
                            <Typography variant="subtitle2" fontWeight="bold" textTransform="uppercase">
                                Why Choose Event Horizon Media
                            </Typography>
                        </Stack>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        viewport={{ once: true }}
                    >
                        <Typography variant="h2" fontWeight="bold">
                            More Than Just Events
                        </Typography>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.4 }}
                        viewport={{ once: true }}
                    >
                        <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 700 }}>
                            We are building a community where people come together to celebrate life, learn new things, and create lasting memories.
                        </Typography>
                    </motion.div>
                </Stack>

                <Grid container spacing={4}>
                    {features.map((feature, index) => (
                        <Grid item xs={12} md={4} key={index}>
                            <motion.div
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.8, delay: index * 0.2 }}
                                viewport={{ once: true }}
                            >
                                <Box
                                    sx={{
                                        p: 4,
                                        height: '100%',
                                        bgcolor: 'background.default',
                                        borderRadius: 4,
                                        transition: 'all 0.3s ease',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        '&:hover': {
                                            transform: 'translateY(-10px)',
                                            borderColor: '#FFD700',
                                            boxShadow: '0 10px 30px rgba(255, 215, 0, 0.1)',
                                        },
                                    }}
                                >
                                    <Box
                                        sx={{
                                            width: 60,
                                            height: 60,
                                            borderRadius: '50%',
                                            bgcolor: 'rgba(255, 215, 0, 0.1)',
                                            color: '#FFD700',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            mb: 3,
                                        }}
                                    >
                                        {feature.icon}
                                    </Box>
                                    <Typography variant="h5" fontWeight="bold" gutterBottom>
                                        {feature.title}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" paragraph>
                                        {feature.description}
                                    </Typography>
                                    <Button
                                        endIcon={<ArrowForwardIcon />}
                                        sx={{
                                            color: '#FFD700',
                                            fontWeight: 'bold',
                                            textTransform: 'none',
                                            p: 0,
                                            '&:hover': {
                                                bgcolor: 'transparent',
                                                textDecoration: 'underline',
                                            },
                                        }}
                                    >
                                        Read More
                                    </Button>
                                </Box>
                            </motion.div>
                        </Grid>
                    ))}
                </Grid>
            </Container>
        </Box>
    );
}
