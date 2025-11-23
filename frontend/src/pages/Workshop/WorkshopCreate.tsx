import React from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../../api/auth';
import { api } from '../../api/client';
import Dropdown from '../../components/Dropdown/Dropdown';
import { getAllProfessors, type Professor } from '../../api/users';

const facultyOptions = [
    { value: 'MET', label: 'MET' },
    { value: 'IET', label: 'IET' },
    { value: 'DMET', label: 'DMET' },
    { value: 'CE', label: 'CE' },
    { value: 'EE', label: 'EE' },
    { value: 'CS', label: 'CS' },
    { value: 'IS', label: 'IS' },
    { value: 'BA', label: 'BA' },
    { value: 'LAW', label: 'LAW' },
    { value: 'PHARMACY', label: 'PHARMACY' },
    { value: 'MEDICINE', label: 'MEDICINE' },
    { value: 'ARCHI', label: 'ARCHI' },
    { value: 'SURVEYING', label: 'SURVEYING' },
    { value: 'ARTS', label: 'ARTS' },
    { value: 'HUMANITIES', label: 'HUMANITIES' },
    { value: 'SOCIAL_SCIENCES', label: 'SOCIAL SCIENCES' },
    { value: 'BUSINESS_ADMINISTRATION', label: 'BUSINESS ADMINISTRATION' },
];

const fundingOptions = [
    { value: 'GUC', label: 'GUC' },
    { value: 'external', label: 'External' },
];

const WorkshopCreate = () => {
    const [formData, setFormData] = React.useState({
        workshopName: '',
        location: '',
        startDate: '',
        endDate: '',
        description: '',
        fullAgenda: '',
    facultyResponsible: 'MET',
        requiredBudget: '',
        fundingSource: 'internal',
        extraResources: '',
        capacity: '',
        price: '', // Optional price field - workshop is free if 0 or empty
        registrationDeadline: '',
        professorParticipants: [] as string[],
    });
    const [currentUserId, setCurrentUserId] = React.useState<string | null>(null);
    const [professors, setProfessors] = React.useState<Professor[]>([]);

    React.useEffect(() => {
        (async () => {
            try {
                const res = await getCurrentUser();
                // auth.getCurrentUser returns an object shaped { user }
                if (res && typeof res === 'object' && 'user' in res) {
                    const u = (res as { user?: { id?: string; _id?: string } }).user
                    const userId = u?.id || u?._id
                    if (userId) setCurrentUserId(userId)
                }
            } catch {
                setCurrentUserId(null);
            }
            
            // Fetch professors
            try {
                const data = await getAllProfessors();
                setProfessors(data.professors);
            } catch (error) {
                console.error('Failed to fetch professors:', error);
            }
        })();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleDropdownChange = (name: string, value: string) => {
        setFormData({ ...formData, [name]: value });
    };

    const handleProfessorToggle = (professorId: string) => {
        setFormData(prev => ({
            ...prev,
            professorParticipants: prev.professorParticipants.includes(professorId)
                ? prev.professorParticipants.filter(id => id !== professorId)
                : [...prev.professorParticipants, professorId]
        }));
    };


    const navigate = useNavigate()

    const [loading, setLoading] = React.useState(false);
    const [success, setSuccess] = React.useState<string | null>(null);
    const [error, setError] = React.useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setSuccess(null);
        setError(null);
        try {
            // Ensure logged in
            if (!currentUserId) {
                setError('You must be logged in to create a workshop.');
                setLoading(false);
                return;
            }
            
            // Validate professor participants
            if (formData.professorParticipants.length === 0) {
                setError('Please select at least one participating professor.');
                setLoading(false);
                return;
            }

                const payload = {
                eventType: 'workshop',
                eventName: formData.workshopName,
                location: formData.location,
                    description: formData.description,
                startTime: formData.startDate,
                endTime: formData.endDate,
                registrationDeadline: formData.registrationDeadline,
                fullAgenda: formData.fullAgenda,
                faculty: formData.facultyResponsible,
                professorParticipants: formData.professorParticipants,
                budget: Number(formData.requiredBudget),
                fundingSource: formData.fundingSource,
                extraResources: formData.extraResources,
                capacity: Number(formData.capacity),
                price: formData.price ? Number(formData.price) : 0 // Default to 0 (free) if empty
            }

            const res = await api<{ message?: string; event?: unknown }>('/api/events', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            const successMsg = (res && res.message) ? String(res.message) : 'Workshop created successfully!'
            setSuccess(successMsg)
            // redirect to professor dashboard after a short delay so the user sees the message
            setTimeout(() => navigate('/professor'), 1200)
            setFormData({
                workshopName: '',
                location: '',
                startDate: '',
                endDate: '',
                description: '',
                fullAgenda: '',
                facultyResponsible: 'MET',
                requiredBudget: '',
                fundingSource: 'internal',
                extraResources: '',
                capacity: '',
                price: '',
                registrationDeadline: '',
                professorParticipants: [],
            })
        } catch (err: unknown) {
            // Try to surface backend error details
            const error = err as { message?: string; body?: { message?: string; errors?: Array<{ message?: string }> } }
            let msg = error?.message || String(err)
            try {
                // api attaches raw body on the error as 'body'
                const body = error?.body
                if (body && typeof body === 'object') {
                    if (body.message) msg = String(body.message)
                    else if (Array.isArray(body.errors)) {
                        msg = body.errors.map((e) => e.message || String(e)).join('; ')
                    }
                }
            } catch {
                // ignore parsing problems
            }
            setError(msg)
        } finally {
            setLoading(false)
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#271E37] to-[#1a1629] flex flex-col">
            <div className="flex-1 flex items-center justify-center p-6">
                <div className="w-full max-w-2xl">
                    <form onSubmit={handleSubmit} className="bg-[#1a1629] bg-opacity-95 rounded-xl shadow-xl p-8 border border-[#271E37] space-y-6">
                        {success && <div className="text-green-400 text-center font-semibold">{success}</div>}
                        {error && <div className="text-red-400 text-center font-semibold">{error}</div>}
                        <h2 className="text-3xl font-bold text-[#a78bfa] mb-6 text-center">Create Workshop</h2>
                        <div className="space-y-4">
                            <label className="block">
                                <span className="text-sm font-medium text-gray-300">Workshop Name *</span>
                                <input
                                    type="text"
                                    name="workshopName"
                                    value={formData.workshopName}
                                    onChange={handleChange}
                                    required
                                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                    placeholder="Enter workshop name"
                                />
                            </label>
                            <label className="block">
                                <span className="text-sm font-medium text-gray-300">Location *</span>
                                <select
                                    name="location"
                                    value={formData.location}
                                    onChange={handleChange}
                                    required
                                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                >
                                    <option value="" disabled>Select campus location</option>
                                    <option value="GUC Cairo">GUC Cairo</option>
                                    <option value="GUC Berlin">GUC Berlin</option>
                                </select>
                            </label>
                            <div className="flex gap-4">
                                <label className="block flex-1">
                                    <span className="text-sm font-medium text-gray-300">Start Date & Time *</span>
                                    <input
                                        type="datetime-local"
                                        name="startDate"
                                        value={formData.startDate}
                                        onChange={handleChange}
                                        required
                                        className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                    />
                                </label>
                                <label className="block flex-1">
                                    <span className="text-sm font-medium text-gray-300">End Date & Time *</span>
                                    <input
                                        type="datetime-local"
                                        name="endDate"
                                        value={formData.endDate}
                                        onChange={handleChange}
                                        required
                                        className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                    />
                                </label>
                            </div>
                            <label className="block">
                                <span className="text-sm font-medium text-gray-300">Description *</span>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    required
                                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                    placeholder="Enter a short description"
                                />
                            </label>
                            <label className="block">
                                <span className="text-sm font-medium text-gray-300">Full Agenda *</span>
                                <textarea
                                    name="fullAgenda"
                                    value={formData.fullAgenda}
                                    onChange={handleChange}
                                    required
                                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                    placeholder="Enter the full agenda"
                                />
                            </label>
                            <label className="block">
                                <span className="text-sm font-medium text-gray-300">Faculty Responsible *</span>
                                <Dropdown
                                    ariaLabel="Faculty Responsible"
                                    value={formData.facultyResponsible}
                                    onChange={(val) => handleDropdownChange('facultyResponsible', val)}
                                    options={facultyOptions}
                                    className="mt-1"
                                />
                            </label>
                            <label className="block">
                                <span className="text-sm font-medium text-gray-300">Required Budget *</span>
                                <input
                                    type="number"
                                    name="requiredBudget"
                                    value={formData.requiredBudget}
                                    onChange={handleChange}
                                    required
                                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                    placeholder="Enter required budget"
                                />
                            </label>
                            <label className="block">
                                <span className="text-sm font-medium text-gray-300">Funding Source *</span>
                                <Dropdown
                                    ariaLabel="Funding Source"
                                    value={formData.fundingSource}
                                    onChange={(val) => handleDropdownChange('fundingSource', val)}
                                    options={fundingOptions}
                                    className="mt-1"
                                />
                            </label>
                            <label className="block">
                                <span className="text-sm font-medium text-gray-300">Extra Resources (Optional)</span>
                                <textarea
                                    name="extraResources"
                                    value={formData.extraResources}
                                    onChange={handleChange}
                                    className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                    placeholder="List any extra resources needed (optional)"
                                />
                            </label>
                            <div className="block">
                                <span className="text-sm font-medium text-gray-300">Participating Professors *</span>
                                <div className="mt-2 p-4 bg-[#271E37] bg-opacity-60 border border-gray-600 rounded-lg max-h-60 overflow-y-auto">
                                    {professors.length === 0 ? (
                                        <p className="text-gray-400 text-sm">Loading professors...</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {professors.map(professor => (
                                                <label
                                                    key={professor._id}
                                                    className="flex items-center gap-3 p-2 rounded hover:bg-[#1a1629] hover:bg-opacity-60 cursor-pointer transition-colors"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={formData.professorParticipants.includes(professor._id)}
                                                        onChange={() => handleProfessorToggle(professor._id)}
                                                        className="w-4 h-4 rounded border-gray-600 bg-[#1a1629] text-[#a78bfa] focus:ring-[#a78bfa] focus:ring-offset-0"
                                                    />
                                                    <span className="text-white text-sm">
                                                        {professor.fullName} ({professor.email})
                                                        {professor._id === currentUserId && (
                                                            <span className="text-[#a78bfa] font-semibold ml-2">(You)</span>
                                                        )}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {formData.professorParticipants.length === 0 && (
                                    <p className="text-red-400 text-xs mt-1">Please select at least one professor</p>
                                )}
                            </div>
                            <div className="flex gap-4">
                                <label className="block flex-1">
                                    <span className="text-sm font-medium text-gray-300">Capacity *</span>
                                    <input
                                        type="number"
                                        name="capacity"
                                        value={formData.capacity}
                                        onChange={handleChange}
                                        required
                                        className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                        placeholder="Enter capacity"
                                    />
                                </label>
                                <label className="block flex-1">
                                    <span className="text-sm font-medium text-gray-300">Price (USD)</span>
                                    <input
                                        type="number"
                                        name="price"
                                        value={formData.price}
                                        onChange={handleChange}
                                        min="0"
                                        max="999999.99"
                                        step="0.01"
                                        className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white placeholder-gray-400 focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                        placeholder="0.00 (free workshop)"
                                    />
                                    <p className="text-xs text-gray-400 mt-1">Leave as 0 for free workshop (Max: $999,999.99)</p>
                                </label>
                            </div>
                            <div className="flex gap-4">
                                <label className="block flex-1">
                                    <span className="text-sm font-medium text-gray-300">Registration Deadline *</span>
                                    <input
                                        type="datetime-local"
                                        name="registrationDeadline"
                                        value={formData.registrationDeadline}
                                        onChange={handleChange}
                                        required
                                        className="mt-1 block w-full rounded-lg p-3 bg-[#271E37] bg-opacity-60 border border-gray-600 text-white focus:border-[#a78bfa] focus:ring-1 focus:ring-[#a78bfa] focus:outline-none transition-colors"
                                    />
                                </label>
                            </div>
                        </div>
                        <button
                            type="submit"
                            className="w-full mt-6 bg-[#a78bfa] hover:bg-[#9333ea] text-[#271E37] font-semibold px-4 py-3 rounded-lg transition-colors duration-200 text-lg disabled:opacity-60"
                            disabled={loading}
                        >
                            {loading ? 'Creating...' : 'Create Workshop'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default WorkshopCreate;