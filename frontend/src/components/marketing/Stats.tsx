import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { motion } from 'framer-motion';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

const Counter = ({ from, to, duration }: { from: number; to: number; duration: number }) => {
    return (
        <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
        >
            {to}
        </motion.span>
    );
};

export default function Stats() {
    return (
        <Box sx={{ py: 10, bgcolor: 'background.paper' }}>
            <Container>
                <Grid container spacing={6} alignItems="center">
                    {/* Left Side - Image & Overlay */}
                    <Grid item xs={12} md={6}>
                        <Box sx={{ position: 'relative' }}>
                            <motion.div
                                initial={{ opacity: 0, y: 50 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.8 }}
                                viewport={{ once: true }}
                            >
                                <Box
                                    component="img"
                                    src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80"
                                    alt="Team working"
                                    sx={{
                                        width: '100%',
                                        borderRadius: 4,
                                        boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                                    }}
                                />
                            </motion.div>

                            {/* Overlay Card */}
                            <motion.div
                                initial={{ opacity: 0, x: -50 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.8, delay: 0.3 }}
                                viewport={{ once: true }}
                            >
                                <Box
                                    sx={{
                                        position: 'absolute',
                                        bottom: -40,
                                        right: -20,
                                        bgcolor: 'background.default',
                                        p: 4,
                                        borderRadius: 4,
                                        boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                                        maxWidth: 300,
                                        display: { xs: 'none', sm: 'block' },
                                        border: '1px solid',
                                        borderColor: 'divider',
                                    }}
                                >
                                    <Typography variant="h6" fontWeight="bold" gutterBottom>
                                        Ready for your next adventure?
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" paragraph>
                                        Discover what's happening near you.
                                    </Typography>
                                    <Button
                                        endIcon={<ArrowForwardIcon />}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 'bold',
                                            color: '#FFD700',
                                        }}
                                    >
                                        Join Now
                                    </Button>
                                </Box>
                            </motion.div>
                        </Box>
                    </Grid>

                    {/* Right Side - Stats */}
                    <Grid item xs={12} md={6}>
                        <Stack spacing={6}>
                            {/* Stat 1 */}
                            <motion.div
                                initial={{ opacity: 0, x: 50 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.8 }}
                                viewport={{ once: true }}
                            >
                                <Stack direction="row" alignItems="center" spacing={2}>
                                    <Box
                                        sx={{
                                            width: 60,
                                            height: 60,
                                            borderRadius: '50%',
                                            bgcolor: 'rgba(255, 215, 0, 0.1)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: '#FFD700',
                                        }}
                                    >
                                        <Typography variant="h4" fontWeight="bold">
                                            <Counter from={0} to={10} duration={2} />k+
                                        </Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="h5" fontWeight="bold">
                                            Active Members
                                        </Typography>
                                        <Typography variant="body1" color="text.secondary">
                                            Joining us every week
                                        </Typography>
                                    </Box>
                                </Stack>
                            </motion.div>

                            {/* Stat 2 */}
                            <motion.div
                                initial={{ opacity: 0, x: 50 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.8, delay: 0.2 }}
                                viewport={{ once: true }}
                            >
                                <Stack direction="row" alignItems="center" spacing={2}>
                                    <Box
                                        sx={{
                                            width: 60,
                                            height: 60,
                                            borderRadius: '50%',
                                            bgcolor: 'rgba(255, 215, 0, 0.1)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: '#FFD700',
                                        }}
                                    >
                                        <Typography variant="h4" fontWeight="bold">
                                            <Counter from={0} to={500} duration={2} />+
                                        </Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="h5" fontWeight="bold">
                                            Events Weekly
                                        </Typography>
                                        <Typography variant="body1" color="text.secondary">
                                            Across the City
                                        </Typography>
                                    </Box>
                                </Stack>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.8, delay: 0.4 }}
                                viewport={{ once: true }}
                            >
                                <Typography color="text.secondary">
                                    From local meetups to major festivals, our platform connects you with the experiences that matter most.
                                </Typography>
                            </motion.div>
                        </Stack>
                    </Grid>
                </Grid>
            </Container>
        </Box>
    );
}
