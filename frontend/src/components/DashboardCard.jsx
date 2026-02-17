import React from 'react';

const DashboardCard = ({ title, description, onClick }) => {
  return (
    <div className="card" onClick={onClick} role="button">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </div>
  );
};

export default DashboardCard;

