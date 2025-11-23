import { useEffect, useState } from 'react';
import { getPendingLoyaltyPrograms, approveLoyaltyProgram, rejectLoyaltyProgram } from '../../api/loyaltyProgram';
import type { LoyaltyProgram } from '../../api/loyaltyProgram';
import './LoyaltyProgramRequests.css';

export default function LoyaltyProgramRequests() {
  const [requests, setRequests] = useState<LoyaltyProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LoyaltyProgram | null>(null);

  useEffect(() => {
    loadRequests();
  }, []);

  async function loadRequests() {
    setLoading(true);
    try {
      const result = await getPendingLoyaltyPrograms();
      if (Array.isArray(result)) {
        setRequests(result);
      }
    } catch (error) {
      console.error('Error loading loyalty program requests:', error);
      alert('Failed to load loyalty program requests');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(request: LoyaltyProgram) {
    if (!confirm(`Approve loyalty program for ${request.companyName}?`)) {
      return;
    }

    setProcessingId(request._id);
    try {
      await approveLoyaltyProgram(request._id);
      alert('Loyalty program approved successfully! All students and staff have been notified.');
      await loadRequests();
    } catch (error) {
      console.error('Error approving loyalty program:', error);
      alert('Failed to approve loyalty program');
    } finally {
      setProcessingId(null);
    }
  }

  function openRejectModal(request: LoyaltyProgram) {
    setSelectedRequest(request);
    setRejectionReason('');
    setShowRejectModal(true);
  }

  async function handleReject() {
    if (!selectedRequest) return;

    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    setProcessingId(selectedRequest._id);
    try {
      await rejectLoyaltyProgram(selectedRequest._id, rejectionReason);
      alert('Loyalty program rejected. Vendor has been notified.');
      setShowRejectModal(false);
      setSelectedRequest(null);
      setRejectionReason('');
      await loadRequests();
    } catch (error) {
      console.error('Error rejecting loyalty program:', error);
      alert('Failed to reject loyalty program');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="loyalty-requests-container">
      <div className="loyalty-requests-header">
        <h1 className="page-title">🎁 Loyalty Program Requests</h1>
        <p className="page-subtitle">Review and approve vendor loyalty program applications</p>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading requests...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎉</div>
          <h2>All Caught Up!</h2>
          <p>No pending loyalty program requests at the moment.</p>
        </div>
      ) : (
        <div className="requests-grid">
          {requests.map((request) => (
            <div key={request._id} className="request-card">
              <div className="request-header">
                <div>
                  <h3 className="company-name">{request.companyName}</h3>
                  <span className="category-badge">{request.category || 'Other'}</span>
                </div>
                <span className="status-badge pending">⏳ Pending Review</span>
              </div>

              {request.brandLogo && (
                <div className="brand-logo">
                  <img src={request.brandLogo} alt={request.companyName} />
                </div>
              )}

              <div className="discount-info">
                <div className="discount-box">
                  <div className="discount-percentage">{request.discountRate}%</div>
                  <div className="discount-label">DISCOUNT</div>
                </div>
                <div className="promo-box">
                  <div className="promo-label">Promo Code</div>
                  <div className="promo-code">{request.promoCode}</div>
                </div>
              </div>

              {request.brandDescription && (
                <div className="description-section">
                  <h4>Brand Description</h4>
                  <p>{request.brandDescription}</p>
                </div>
              )}

              <div className="contact-section">
                <h4>Contact Information</h4>
                <div className="contact-grid">
                  <div className="contact-item">
                    <span className="contact-icon">✉️</span>
                    <span className="contact-value">{request.contactEmail}</span>
                  </div>
                  {request.contactPhone && (
                    <div className="contact-item">
                      <span className="contact-icon">📞</span>
                      <span className="contact-value">{request.contactPhone}</span>
                    </div>
                  )}
                  {request.website && (
                    <div className="contact-item">
                      <span className="contact-icon">🌐</span>
                      <a href={request.website} target="_blank" rel="noopener noreferrer" className="contact-link">
                        {request.website}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="terms-section">
                <h4>Terms & Conditions</h4>
                <p className="terms-content">{request.termsAndConditions}</p>
              </div>

              <div className="request-meta">
                <span className="request-date">
                  Applied: {new Date(request.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="action-buttons">
                <button
                  onClick={() => handleApprove(request)}
                  disabled={processingId === request._id}
                  className="approve-btn"
                >
                  {processingId === request._id ? 'Processing...' : '✓ Approve'}
                </button>
                <button
                  onClick={() => openRejectModal(request)}
                  disabled={processingId === request._id}
                  className="reject-btn"
                >
                  ✗ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedRequest && (
        <>
          <div className="modal-backdrop" onClick={() => setShowRejectModal(false)} />
          <div className="modal">
            <div className="modal-header">
              <h3>Reject Loyalty Program</h3>
              <button onClick={() => setShowRejectModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <p className="modal-text">
                You are rejecting the loyalty program application from <strong>{selectedRequest.companyName}</strong>.
              </p>
              <label className="modal-label">
                Rejection Reason *
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please provide a clear reason for rejection..."
                className="rejection-textarea"
                rows={4}
              />
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowRejectModal(false)} className="cancel-btn">
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={!rejectionReason.trim() || processingId === selectedRequest._id}
                className="confirm-reject-btn"
              >
                {processingId === selectedRequest._id ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
