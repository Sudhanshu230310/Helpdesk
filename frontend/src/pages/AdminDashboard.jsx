import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import DashboardCard from '../components/DashboardCard';
import api from '../api';

const AdminDashboard = () => {
  const [view, setView] = useState('none'); // 'pending' | 'addWorker' | 'allWorkers'
  const [pendingTickets, setPendingTickets] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingWorkers, setLoadingWorkers] = useState(false);
  const [assigningId, setAssigningId] = useState(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [workerForm, setWorkerForm] = useState({
    name: '',
    email: '',
    password: '',
    contactNo: '',
    fieldOfWork: 'GENERAL',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadPendingTickets = async () => {
    setLoadingTickets(true);
    try {
      const res = await api.get('/tickets/admin/pending');
      setPendingTickets(res.data.tickets);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTickets(false);
    }
  };

  const loadWorkers = async () => {
    setLoadingWorkers(true);
    try {
      const res = await api.get('/admin/workers');
      setWorkers(res.data.workers);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingWorkers(false);
    }
  };

  useEffect(() => {
    if (view === 'pending') loadPendingTickets();
    if (view === 'allWorkers' || view === 'pending') loadWorkers();
  }, [view]);

  const handleAssign = async (ticketId) => {
    if (!selectedWorkerId) {
      setError('Select a worker to assign');
      return;
    }
    setError('');
    try {
      setAssigningId(ticketId);
      await api.post(`/tickets/admin/${ticketId}/assign`, {
        workerId: Number(selectedWorkerId),
      });
      setMessage('Ticket assigned successfully');
      setSelectedWorkerId('');
      loadPendingTickets();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign ticket');
    } finally {
      setAssigningId(null);
    }
  };

  const handleApprove = async (ticketId) => {
    setError('');
    setMessage('');
    try {
      await api.post(`/tickets/admin/${ticketId}/approve`);
      setMessage('Work approved and OTP sent to student.');
      loadPendingTickets();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve ticket');
    }
  };

  const handleWorkerFormChange = (e) => {
    setWorkerForm({ ...workerForm, [e.target.name]: e.target.value });
  };

  const handleAddWorker = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/admin/workers', workerForm);
      setMessage('Worker added successfully');
      setWorkerForm({
        name: '',
        email: '',
        password: '',
        contactNo: '',
        fieldOfWork: 'GENERAL',
      });
      loadWorkers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add worker');
    }
  };

  return (
    <div className="page">
      <Navbar title="Admin Dashboard" />
      <div className="page-body">
        <div className="card-grid">
          <DashboardCard
            title="Pending Tickets"
            description="View and manage all pending tickets"
            onClick={() => setView('pending')}
          />
          <DashboardCard
            title="Add Workers"
            description="Create new worker accounts"
            onClick={() => setView('addWorker')}
          />
          <DashboardCard
            title="All Workers"
            description="View all registered workers"
            onClick={() => setView('allWorkers')}
          />
        </div>

        {view === 'pending' && (
          <div className="card">
            <h3>Pending Tickets</h3>
            {message && <div className="alert-success">{message}</div>}
            {error && <div className="alert-error">{error}</div>}
            {loadingTickets ? (
              <p>Loading tickets...</p>
            ) : pendingTickets.length === 0 ? (
              <p>No pending tickets.</p>
            ) : (
              <div className="ticket-list">
                {pendingTickets.map((t) => (
                  <div key={t.id} className="ticket-item">
                    <div className="ticket-header">
                      <span className="ticket-id">#{t.id}</span>
                      <span className="badge status-badge">
                        {t.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h4>{t.subject}</h4>
                    <p className="ticket-meta">
                      Student: {t.student.name} ({t.student.email})
                    </p>
                    <p className="ticket-meta">
                      Priority: {t.priority} • Dept: {t.department}
                    </p>
                    <p className="ticket-message">{t.message}</p>

                    <div className="admin-actions">
                      <div>
                        <label>
                          Assign to worker
                          <select
                            value={selectedWorkerId}
                            onChange={(e) => setSelectedWorkerId(e.target.value)}
                          >
                            <option value="">Select worker</option>
                            {workers.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.name} ({w.fieldOfWork || 'GENERAL'})
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          className="btn-secondary"
                          onClick={() => handleAssign(t.id)}
                          disabled={assigningId === t.id}
                        >
                          {assigningId === t.id ? 'Assigning...' : 'Assign'}
                        </button>
                      </div>

                      {t.status === 'WORK_DONE' && (
                        <button
                          className="btn-primary"
                          onClick={() => handleApprove(t.id)}
                        >
                          Approve & Send OTP
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'addWorker' && (
          <div className="card form-card">
            <h3>Add Worker</h3>
            {message && <div className="alert-success">{message}</div>}
            {error && <div className="alert-error">{error}</div>}
            <form className="form" onSubmit={handleAddWorker}>
              <div className="form-grid">
                <label>
                  Name
                  <input
                    name="name"
                    value={workerForm.name}
                    onChange={handleWorkerFormChange}
                    required
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    value={workerForm.email}
                    onChange={handleWorkerFormChange}
                    required
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    name="password"
                    value={workerForm.password}
                    onChange={handleWorkerFormChange}
                    required
                  />
                </label>
                <label>
                  Contact Number
                  <input
                    name="contactNo"
                    value={workerForm.contactNo}
                    onChange={handleWorkerFormChange}
                  />
                </label>
                <label>
                  Field of Work
                  <select
                    name="fieldOfWork"
                    value={workerForm.fieldOfWork}
                    onChange={workerForm}
                  >
                    <option value="GENERAL">General</option>
                    <option value="ELECTRICAL">Electrical</option>
                    <option value="CIVIL">Civil</option>
                    <option value="IT">IT</option>
                    <option value="PLUMBING">Plumbing</option>
                    <option value="HVAC">HVAC</option>
                    <option value="PEST_CONTROL">Pest Control</option>
                    <option value="LIFT">Lift</option>
                    <option value="NETWORK">Network</option>
                  </select>
                </label>
              </div>
              <button className="btn-primary" type="submit">
                Save Worker
              </button>
            </form>
          </div>
        )}

        {view === 'allWorkers' && (
          <div className="card">
            <h3>All Workers</h3>
            {loadingWorkers ? (
              <p>Loading workers...</p>
            ) : workers.length === 0 ? (
              <p>No workers registered.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Contact</th>
                    <th>Field of Work</th>
                  </tr>
                </thead>
                <tbody>
                  {workers.map((w) => (
                    <tr key={w.id}>
                      <td>{w.name}</td>
                      <td>{w.email}</td>
                      <td>{w.contactNo}</td>
                      <td>{w.fieldOfWork || 'GENERAL'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;

