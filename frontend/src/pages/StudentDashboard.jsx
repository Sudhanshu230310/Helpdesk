import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import api from '../api';

const priorityOptions = [
  { value: 'LOW', label: 'Low' },
  { value: 'MODERATE', label: 'Moderate' },
  { value: 'HIGH', label: 'High' },
];

const departmentOptions = [
  { value: 'WORKS_ESTATE', label: 'Works & Estate' },
  { value: 'IT', label: 'IT Helpdesk' },
];

const worksCategories = [
  { value: 'ELECTRICAL', label: 'Electrical Work' },
  { value: 'CIVIL', label: 'Civil Work' },
  { value: 'DRINKING_WATER', label: 'Drinking Water' },
  { value: 'PLUMBING_SEWERAGE', label: 'Plumbing & Sewerage Works' },
  { value: 'HVAC', label: 'HVAC (Air Conditioner)' },
  { value: 'PEST_CONTROL', label: 'Pest Control Works' },
  { value: 'LIFT', label: 'Lift Works' },
];

const itCategories = [
  { value: 'COMPUTER_SYSTEMS', label: 'Computer Systems' },
  { value: 'PRINTERS_SCANNERS', label: 'Printers & Scanners' },
  { value: 'WEBSITE', label: 'Website' },
  { value: 'AIMS', label: 'AIMS (Academic Information & Management System)' },
  { value: 'NETWORK', label: 'Network' },
  { value: 'LDAP', label: 'Central Authentication Service (LDAP)' },
  { value: 'VPN', label: 'VPN' },
  { value: 'NVIDIA_GPU_SERVERS', label: 'Nvidia GPU Servers' },
  { value: 'IP_TELEPHONE', label: 'IP Telephone' },
  { value: 'WORKSTATION', label: 'Computer Workstations (incl. RAM upgrades)' },
  { value: 'OTHER_IT', label: 'Other IT Related Issues' },
  { value: 'SERVERS_RACK', label: 'Servers (Rack Servers only)' },
  { value: 'AV_SUPPORT', label: 'AV Support' },
];

const TicketStatusBadge = ({ status }) => {
  return <span className={`badge status-${status.toLowerCase()}`}>{status.replace(/_/g, ' ')}</span>;
};

const StudentDashboard = () => {
  const [view, setView] = useState('none'); // 'raise' | 'existing'
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    priority: 'LOW',
    location: '',
    contactNo: '',
    department: 'WORKS_ESTATE',
    worksCategory: 'ELECTRICAL',
    itCategory: 'COMPUTER_SYSTEMS',
    subject: '',
    message: '',
  });
  const [otpTicketId, setOtpTicketId] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadTickets = async () => {
    setLoadingTickets(true);
    try {
      const res = await api.get('/tickets/mine');
      setTickets(res.data.tickets);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTickets(false);
    }
  };

  useEffect(() => {
    if (view === 'existing') {
      loadTickets();
    }
  }, [view]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const payload = {
        subject: form.subject,
        message: form.message,
        location: form.location,
        contactNo: form.contactNo,
        priority: form.priority,
        department: form.department,
        worksCategory: form.department === 'WORKS_ESTATE' ? form.worksCategory : null,
        itCategory: form.department === 'IT' ? form.itCategory : null,
      };
      await api.post('/tickets', payload);
      setMessage('Ticket raised successfully. Status: Pending.');
      setForm({
        ...form,
        subject: '',
        message: '',
        location: '',
        contactNo: '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to raise ticket');
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpTicketId) return;
    setError('');
    setMessage('');
    try {
      await api.post(`/tickets/student/${otpTicketId}/verify-otp`, { code: otpCode });
      setMessage('OTP verified. Ticket marked as Done.');
      setOtpTicketId(null);
      setOtpCode('');
      loadTickets();
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed');
    }
  };

  return (
    <div className="page">
      <Navbar title="Student Dashboard" />
      <div className="page-body">
        <div className="button-row">
          <button className="btn-primary" onClick={() => setView('raise')}>
            Raise Ticket
          </button>
          <button className="btn-secondary" onClick={() => setView('existing')}>
            Existing Tickets
          </button>
        </div>

        {view === 'raise' && (
          <div className="card form-card">
            <h3>Raise Ticket</h3>
            {message && <div className="alert-success">{message}</div>}
            {error && <div className="alert-error">{error}</div>}
            <form className="form" onSubmit={handleSubmitTicket}>
              <div className="form-grid">
                <label>
                  Name
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="your@iitrpr.ac.in"
                  />
                </label>
                <label>
                  Priority
                  <select name="priority" value={form.priority} onChange={handleChange}>
                    {priorityOptions.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Location (Room No.)
                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="e.g. Hostel A-305"
                    required
                  />
                </label>
                <label>
                  Contact Number
                  <input
                    name="contactNo"
                    value={form.contactNo}
                    onChange={handleChange}
                    placeholder="10-digit mobile"
                    required
                  />
                </label>
                <label>
                  Department
                  <select name="department" value={form.department} onChange={handleChange}>
                    {departmentOptions.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>
                {form.department === 'WORKS_ESTATE' && (
                  <label>
                    Category (Works & Estate)
                    <select
                      name="worksCategory"
                      value={form.worksCategory}
                      onChange={handleChange}
                    >
                      {worksCategories.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {form.department === 'IT' && (
                  <label>
                    Category (IT Helpdesk)
                    <select name="itCategory" value={form.itCategory} onChange={handleChange}>
                      {itCategories.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <label>
                Subject
                <input
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  placeholder="Short summary of issue"
                  required
                />
              </label>
              <label>
                Message
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Describe your issue in detail"
                  required
                />
              </label>
              <button className="btn-primary" type="submit">
                Submit Ticket
              </button>
            </form>
          </div>
        )}

        {view === 'existing' && (
          <div className="card">
            <h3>Existing Tickets</h3>
            {loadingTickets ? (
              <p>Loading tickets...</p>
            ) : tickets.length === 0 ? (
              <p>No tickets raised yet.</p>
            ) : (
              <div className="ticket-list">
                {tickets.map((t) => (
                  <div key={t.id} className="ticket-item">
                    <div className="ticket-header">
                      <span className="ticket-id">#{t.id}</span>
                      <TicketStatusBadge status={t.status} />
                    </div>
                    <h4>{t.subject}</h4>
                    <p className="ticket-meta">
                      Priority: {t.priority} • Location: {t.location}
                    </p>
                    <p className="ticket-message">{t.message}</p>
                    {t.assignments?.length > 0 && (
                      <p className="ticket-meta">
                        Assigned to:{' '}
                        {t.assignments
                          .map((a) => `${a.worker.name} (${a.worker.fieldOfWork || 'General'})`)
                          .join(', ')}
                      </p>
                    )}
                    {t.status === 'AWAITING_STUDENT_OTP' && (
                      <button
                        className="btn-secondary"
                        onClick={() => setOtpTicketId(t.id)}
                      >
                        Verify OTP
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {otpTicketId && (
              <div className="otp-section">
                <h4>Enter OTP for Ticket #{otpTicketId}</h4>
                {message && <div className="alert-success">{message}</div>}
                {error && <div className="alert-error">{error}</div>}
                <form className="form-inline" onSubmit={handleVerifyOtp}>
                  <input
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="6-digit OTP"
                    required
                  />
                  <button type="submit" className="btn-primary">
                    Verify
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      setOtpTicketId(null);
                      setOtpCode('');
                    }}
                  >
                    Cancel
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;

