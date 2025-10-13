import React, { useState, type ChangeEvent, type FormEvent } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';


interface BazaarForm {
  name: string;
  startDate: string;
  endDate: string;
  location: string;
  description: string;
  registrationDeadline: string;
}

const CreateBazaar: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<BazaarForm>({
    name: '',
    startDate: '',
    endDate: '',
    location: '',
    description: '',
    registrationDeadline: ''
  });
  const [message, setMessage] = useState<string>('');

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) {
      setMessage('⚠️ You must be logged in.');
      return;
    }

    try {
      const res = await axios.post(
        'http://localhost:5000/api/bazaars',
        form,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage('✅ Bazaar created successfully!');
      setTimeout(() => navigate('/bazaars'), 1500); // Redirect after success
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'An error occurred.';
      setMessage('❌ ' + errorMsg);
    }
  };

  return (
    <div style={{
      maxWidth: '600px',
      margin: '40px auto',
      padding: '20px',
      border: '1px solid #ddd',
      borderRadius: '12px',
      boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
    }}>
      <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>Create Bazaar</h2>
      
      <form onSubmit={handleSubmit}>
        <label>Bazaar Name</label>
        <input
          type="text"
          name="name"
          value={form.name}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        />

        <label>Start Date & Time</label>
        <input
          type="datetime-local"
          name="startDate"
          value={form.startDate}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        />

        <label>End Date & Time</label>
        <input
          type="datetime-local"
          name="endDate"
          value={form.endDate}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        />

        <label>Location</label>
        <input
          type="text"
          name="location"
          value={form.location}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        />

        <label>Short Description</label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        />

        <label>Registration Deadline</label>
        <input
          type="datetime-local"
          name="registrationDeadline"
          value={form.registrationDeadline}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        />

        <button
          type="submit"
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: '#0066cc',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          Create Bazaar
        </button>
      </form>

      {message && (
        <p style={{ textAlign: 'center', marginTop: '15px', color: '#333' }}>{message}</p>
      )}
    </div>
  );
};

export default CreateBazaar;
