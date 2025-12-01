import * as React from 'react';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import AppAppBar from '../../components/marketing/AppAppBar';
import Hero from '../../components/marketing/Hero';
import Stats from '../../components/marketing/Stats';
import Services from '../../components/marketing/Features';
import WhyChooseUs from '../../components/marketing/WhyChooseUs';
import Partners from '../../components/marketing/Partners';
import Footer from '../../components/marketing/Footer';

export default function Home() {
  return (
    <Box sx={{ bgcolor: 'background.default' }}>
      <AppAppBar />
      <Hero />
      <Stats />
      <Divider />
      <Services />
      <Divider />
      <WhyChooseUs />
      <Divider />
      <Partners />
      <Divider />
      <Footer />
    </Box>
  );
}
