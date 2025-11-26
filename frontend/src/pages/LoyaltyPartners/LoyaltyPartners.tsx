import { useState, useEffect } from 'react';
import DashboardCard from '../../components/DashboardCard/DashboardCard'
import { useTheme } from '@mui/material/styles';
import { getAllActiveLoyaltyPrograms } from '../../api/loyaltyProgram';
import type { LoyaltyProgram } from '../../api/loyaltyProgram';
import './LoyaltyPartners.css';
import DashboardLayout from '../Student/components/DashboardLayout';

export default function LoyaltyPartners() {
  const theme = useTheme()
  const [partners, setPartners] = useState<LoyaltyProgram[]>([]);
  const [filteredPartners, setFilteredPartners] = useState<LoyaltyProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const categories = [
    'All',
    'Food & Beverage',
    'Fashion & Apparel',
    'Electronics',
    'Health & Beauty',
    'Education',
    'Entertainment',
    'Travel',
    'Services',
    'Other'
  ];

  useEffect(() => {
    loadPartners();
  }, []);

  useEffect(() => {
    filterPartners();
  }, [partners, selectedCategory, searchTerm]);

  async function loadPartners() {
    setLoading(true);
    try {
      const result = await getAllActiveLoyaltyPrograms();
      console.log('Loyalty programs API response:', result);
      console.log('Is array?', Array.isArray(result));
      console.log('Type:', typeof result);
      
      if (Array.isArray(result)) {
        setPartners(result);
        console.log('Set partners:', result.length, 'programs');
      } else {
        console.warn('Result is not an array:', result);
        setPartners([]);
      }
    } catch (error) {
      console.error('Error loading loyalty partners:', error);
      setPartners([]);
    } finally {
      setLoading(false);
    }
  }

  function filterPartners() {
    let filtered = [...partners];

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => p.category?.toLowerCase() === selectedCategory.toLowerCase());
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(p =>
        p.companyName?.toLowerCase().includes(search) ||
        p.promoCode?.toLowerCase().includes(search) ||
        p.brandDescription?.toLowerCase().includes(search)
      );
    }

    setFilteredPartners(filtered);
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto p-6">
        <div className="loyalty-partners-container">
          <div className="loyalty-partners-header">
          <h1 className="page-title" style={{ color: theme.palette.primary.main }}>🎁 GUC Loyalty Partners</h1>
        <p className="page-subtitle">
          Exclusive discounts and offers for GUC students and staff
        </p>
      </div>

      {/* Search and Filter */}
      <div className="search-filter-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search by company name, promo code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="category-filters">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category.toLowerCase())}
              className={`category-btn ${selectedCategory === category.toLowerCase() ? 'active' : ''}`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Partners Grid */}
      {loading ? (
        <div className="loading-state">
          <p>Loading loyalty partners...</p>
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="empty-state">
          <p>No loyalty partners found</p>
          <p className="text-sm text-gray-400 mt-2">
            {searchTerm || selectedCategory !== 'all' 
              ? 'Try adjusting your filters' 
              : 'Check back later for new partners'}
          </p>
        </div>
      ) : (
        <div className="partners-grid">
          {filteredPartners.map((partner) => (
            <DashboardCard key={partner._id} className="partner-card" sx={{ p: 3 }}>
              {partner.brandLogo && (
                <div className="partner-logo">
                  <img src={partner.brandLogo} alt={partner.companyName} />
                </div>
              )}

              <div className="partner-header">
                <h3 className="partner-name" style={{ color: theme.palette.text.primary }}>{partner.companyName}</h3>
                <span className="partner-category" style={{ color: theme.palette.secondary.main }}>{partner.category || 'Other'}</span>
              </div>

              <div className="discount-section">
                <div className="discount-badge">
                  <span className="discount-percentage" style={{ color: theme.palette.common.white }}>{partner.discountRate}%</span>
                  <span className="discount-label">OFF</span>
                </div>
                <div className="promo-code-box">
                  <span className="promo-label">Use Code:</span>
                  <span className="promo-code">{partner.promoCode}</span>
                </div>
              </div>

              {partner.brandDescription && (
                <p className="partner-description">{partner.brandDescription}</p>
              )}

              <div className="partner-contact">
                {partner.contactEmail && (
                  <div className="contact-item">
                    <span className="contact-icon">✉️</span>
                    <a href={`mailto:${partner.contactEmail}`} className="contact-link">
                      {partner.contactEmail}
                    </a>
                  </div>
                )}
                {partner.contactPhone && (
                  <div className="contact-item">
                    <span className="contact-icon">📞</span>
                    <span className="contact-text">{partner.contactPhone}</span>
                  </div>
                )}
                {partner.website && (
                  <div className="contact-item">
                    <span className="contact-icon">🌐</span>
                    <a 
                      href={partner.website} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="contact-link"
                    >
                      Visit Website
                    </a>
                  </div>
                )}
              </div>

              <div className="terms-section">
                <details>
                  <summary className="terms-header">Terms & Conditions</summary>
                  <p className="terms-content">{partner.termsAndConditions}</p>
                </details>
              </div>
            </DashboardCard>
          ))}
        </div>
      )}
        </div>
      </div>
    </DashboardLayout>
  );
}
