import React from 'react';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import AppAppBar from '../../components/marketing/AppAppBar';
import Hero from '../../components/marketing/Hero';
import LogoCollection from '../../components/marketing/LogoCollection';
import Highlights from '../../components/marketing/Highlights';
import Pricing from '../../components/marketing/Pricing';
import Features from '../../components/marketing/Features';
import Testimonials from '../../components/marketing/Testimonials';
import FAQ from '../../components/marketing/FAQ';
import Footer from '../../components/marketing/Footer';

const Home: React.FC = () => {
  return (
    <Box>
      <AppAppBar />
      <Hero />
      <Box>
        <LogoCollection />
        <Features />
        <Divider />
        <Testimonials />
        <Divider />
        <Highlights />
        <Divider />
        <Pricing />
        <Divider />
        <FAQ />
        <Divider />
        <Footer />
      </Box>
    </Box>
  );
}

export default Home;
