import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import api from '../api';

const WorkerDashboard = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const loadAssignments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tickets/worker/assigned');
      setAssignments(res.data.assignments);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, []);

  const markDone = async (ticketId) => {
    setError('');
    setMessage('');
    try {
      setUpdatingId(ticketId);
      await api.post(`/tickets/worker/${ticketId}/mark-done`);
      setMessage('Ticket marked as done. Waiting for admin approval.');
      loadAssignments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ticket');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="page">
      <Navbar title="Worker Dashboard" />
      <div className="page-body">
        <div className="button-row">
          <button className="btn-primary" onClick={loadAssignments}>
            Assigned Work
          </button>
        </div>

        <div className="card">
          <h3>Assigned Tickets</h3>
          {message && <div className="alert-success">{message}</div>}
          {error && <div className="alert-error">{error}</div>}
          {loading ? (
            <p>Loading...</p>
          ) : assignments.length === 0 ? (
            <p>No tickets assigned.</p>
          ) : (
            <div className="ticket-list">
              {assignments.map((a) => (
                <div key={a.id} className="ticket-item">
                  <div className="ticket-header">
                    <span className="ticket-id">Ticket #{a.ticket.id}</span>
                    <span className="badge status-badge">{a.status.replace(/_/g, ' ')}</span>
                  </div>
                  <h4>{a.ticket.subject}</h4>
                  <p className="ticket-meta">
                    Student: {a.ticket.student.name} ({a.ticket.student.email})
                  </p>
                  <p className="ticket-meta">
                    Priority: {a.ticket.priority} • Location: {a.ticket.location}
                  </p>
                  <p className="ticket-message">{a.ticket.message}</p>
                  {a.status !== 'WORK_DONE' && a.ticket.status !== 'DONE' && (
                    <button
                      className="btn-primary"
                      onClick={() => markDone(a.ticket.id)}
                      disabled={updatingId === a.ticket.id}
                    >
                      {updatingId === a.ticket.id ? 'Updating...' : 'Mark as Done'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkerDashboard;

