import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../api/auth';
import { getCurrentUser } from '../../api/user';
import type { Workshop } from '../../api/workshops';
import { getWorkshopsByProfessor, updateWorkshop } from '../../api/workshops';
import EventRegistration from '../../components/EventRegistration/EventRegistration'

export default function ProfessorHome() {
  const navigate = useNavigate();
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<Workshop | null>(null);

  useEffect(() => {
    (async () => {
      const user = await getCurrentUser();
      if (user) {
        const id = user._id ?? user.id ?? null;
        if (id) {
          setCurrentUserId(id);
        }
      }
    })();
  }, []);

  useEffect(() => {
    if (!currentUserId) return;
    (async () => {
      const res = await getWorkshopsByProfessor(currentUserId);
      // Filter to ensure only workshops are included
      const workshopsOnly = Array.isArray(res) ? res.filter(event => 
        event.type === 'workshop' || event.eventType === 'workshop'
      ) : [];
      setWorkshops(workshopsOnly);
    })();
  }, [currentUserId]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  function handleWorkshopCreation() {
    navigate('/workshops/create');
  }

  function handleOpenPopup(workshop: Workshop) {
    setSelectedWorkshop(workshop);
    setShowPopup(true);
    setEditMode(false);
    setEditData(null);
  }

  function handleClosePopup() {
    setShowPopup(false);
    setSelectedWorkshop(null);
    setEditMode(false);
    setEditData(null);
  }

  function handleEditClick() {
    setEditMode(true);
    setEditData(selectedWorkshop);
  }

  function handleEditChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (!editData) return;
    setEditData({ ...editData, [e.target.name]: e.target.value });
  }

  async function handleEditSave() {
    if (!editData?._id) return;

    try {
      const { _id, type, ...rawData } = editData;
      
      // Format dates properly
      const updateData = {
        ...rawData,
        startTime: rawData.startTime ? new Date(rawData.startTime).toISOString() : undefined,
        endTime: rawData.endTime ? new Date(rawData.endTime).toISOString() : undefined,
        registrationDeadline: rawData.registrationDeadline ? new Date(rawData.registrationDeadline).toISOString() : undefined,
        budget: rawData.budget ? Number(rawData.budget) : undefined,
        capacity: rawData.capacity ? Number(rawData.capacity) : undefined,
        type: 'workshop', // Add the type back to ensure it's recognized as a workshop
        eventType: 'workshop' // Add eventType for consistency with backend
      };

      console.log('Workshop ID:', _id);
      console.log('Updating workshop with data:', updateData);
      
      const updatedWorkshop = await updateWorkshop(_id, updateData);
      console.log('Workshop updated successfully:', updatedWorkshop);
      
      setSelectedWorkshop(editData);
      setEditMode(false);

      // Refresh workshops list
      if (currentUserId) {
        const res = await getWorkshopsByProfessor(currentUserId);
        setWorkshops(Array.isArray(res) ? res : []);
      }
    } catch (error: any) {
      console.error('Failed to update workshop. Error details:', {
        error,
        message: error.message,
        status: error.status,
        body: error.body
      });
      alert(`Failed to update workshop: ${error.message || 'Unknown error'}`);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-[#a78bfa]">Professor Dashboard</h1>
          <div className="flex gap-4">
            <button
              onClick={() => navigate('/events')}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              View Events
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium"
            >
              Logout
            </button>
          </div>
        </div>
        <div className="flex gap-8 items-start">
          <button
            onClick={handleWorkshopCreation}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium mb-4"
            style={{ alignSelf: 'flex-start' }}
          >
            Create Workshop
          </button>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-[#a78bfa] mb-4">My Workshops</h2>
            <ul className="space-y-4">
              {workshops.map((workshop) => (
                <li key={workshop._id} className="bg-[#1a1629] border border-[#271E37] rounded-lg p-4 flex justify-between items-center">
                  <div>
                    <div className="font-bold text-lg text-[#a78bfa]">{workshop.eventName}</div>
                    <div className="text-gray-400 text-sm">{workshop.location} | {new Date(workshop.startTime).toLocaleDateString()}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm"
                      onClick={() => handleOpenPopup(workshop)}
                    >
                      Details
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        
        <div className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-6 border border-[#271E37]">
          <h2 className="text-2xl font-semibold text-[#a78bfa] mb-6">Welcome, Professor!</h2>
          <p className="text-gray-300">
            This is your professor dashboard. Here you can view and register for events, 
            manage your registrations, and access professor-specific features.
          </p>
          <button 
            onClick={() => navigate("/gym-schedule")} 
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg mb-6 transition-colors duration-200 font-medium"
          >
            View Gym Schedule
          </button>
        </div>
        <EventRegistration userRole="professor" />
      </div>

      {/* Popup for details and edit */}
      {showPopup && selectedWorkshop && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
          <div className="bg-[#1a1629] p-8 rounded-xl shadow-xl border border-[#a78bfa] w-full max-w-lg relative">
            <button
              className="absolute top-2 right-2 text-white-400 hover:text-red-400 text-xl"
              onClick={handleClosePopup}
            >
              &times;
            </button>
            {!editMode ? (
              <>
                <h3 className="text-2xl font-bold text-[#a78bfa] mb-4">{selectedWorkshop.eventName}</h3>
                <div className="mb-2 text-gray-300"><b>Location:</b> {selectedWorkshop.location}</div>
                <div className="mb-2 text-gray-300"><b>Start:</b> {new Date(selectedWorkshop.startTime).toLocaleString()}</div>
                <div className="mb-2 text-gray-300"><b>End:</b> {new Date(selectedWorkshop.endTime).toLocaleString()}</div>
                <div className="mb-2 text-gray-300"><b>Description:</b> {selectedWorkshop.description}</div>
                <div className="mb-2 text-gray-300"><b>Agenda:</b> {selectedWorkshop.fullAgenda}</div>
                <div className="mb-2 text-gray-300"><b>Faculty:</b> {selectedWorkshop.faculty}</div>
                <div className="mb-2 text-gray-300"><b>Budget:</b> {selectedWorkshop.budget}</div>
                <div className="mb-2 text-gray-300"><b>Funding Source:</b> {selectedWorkshop.fundingSource}</div>
                <div className="mb-2 text-gray-300"><b>Extra Resources:</b> {selectedWorkshop.extraResources}</div>
                <div className="mb-2 text-gray-300"><b>Capacity:</b> {selectedWorkshop.capacity}</div>
                <div className="mb-2 text-gray-300"><b>Registration Deadline:</b> {new Date(selectedWorkshop.registrationDeadline).toLocaleString()}</div>
                <button
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg mt-4"
                  onClick={handleEditClick}
                >
                  Edit
                </button>
              </>
            ) : (
              <>
                <h3 className="text-2xl font-bold text-[#a78bfa] mb-4">Edit Workshop</h3>
                <div className="overflow-y-auto max-h-[60vh]">
                  <input
                    className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                    name="eventName"
                    value={editData?.eventName ?? ''}
                    onChange={handleEditChange}
                    placeholder="Workshop Name"
                  />
                  <input
                    className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                    name="location"
                    value={editData?.location ?? ''}
                    onChange={handleEditChange}
                    placeholder="Location"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                      type="datetime-local"
                      name="startTime"
                      value={editData?.startTime ? new Date(editData.startTime).toISOString().slice(0, 16) : ''}
                      onChange={handleEditChange}
                    />
                    <input
                      className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                      type="datetime-local"
                      name="endTime"
                      value={editData?.endTime ? new Date(editData.endTime).toISOString().slice(0, 16) : ''}
                      onChange={handleEditChange}
                    />
                  </div>
                  <textarea
                    className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                    name="description"
                    value={editData?.description ?? ''}
                    onChange={handleEditChange}
                    placeholder="Description"
                    rows={3}
                  />
                  <textarea
                    className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                    name="fullAgenda"
                    value={editData?.fullAgenda ?? ''}
                    onChange={handleEditChange}
                    placeholder="Full Agenda"
                    rows={3}
                  />
                  <input
                    className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                    name="faculty"
                    value={editData?.faculty ?? ''}
                    onChange={handleEditChange}
                    placeholder="Faculty"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                      type="number"
                      name="budget"
                      value={editData?.budget ?? ''}
                      onChange={handleEditChange}
                      placeholder="Budget"
                    />
                    <input
                      className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                      name="fundingSource"
                      value={editData?.fundingSource ?? ''}
                      onChange={handleEditChange}
                      placeholder="Funding Source"
                    />
                  </div>
                  <textarea
                    className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                    name="extraResources"
                    value={editData?.extraResources ?? ''}
                    onChange={handleEditChange}
                    placeholder="Extra Resources"
                    rows={2}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                      type="number"
                      name="capacity"
                      value={editData?.capacity ?? ''}
                      onChange={handleEditChange}
                      placeholder="Capacity"
                    />
                    <input
                      className="block w-full mb-2 p-2 rounded bg-[#271E37] text-white border border-gray-600"
                      type="datetime-local"
                      name="registrationDeadline"
                      value={editData?.registrationDeadline ? new Date(editData.registrationDeadline).toISOString().slice(0, 16) : ''}
                      onChange={handleEditChange}
                    />
                  </div>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg"
                    onClick={() => setEditMode(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
                    onClick={handleEditSave}
                  >
                    Save Changes
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
    </div>
  );
}