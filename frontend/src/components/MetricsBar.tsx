import React from 'react';
import { TriagedEmail } from '../types/email';

interface MetricsBarProps {
  emails: TriagedEmail[];
}

export const MetricsBar: React.FC<MetricsBarProps> = ({ emails }) => {
  const totalTriaged = emails.length;
  const criticalCount = emails.filter((e) => e.urgency_score === 'CRITICAL').length;
  const pendingApprovalCount = emails.filter((e) => e.status === 'pending_approval').length;
  const estimatedTimeSavedMins = totalTriaged * 4;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
      <div style={{ padding: 14, border: '1px solid #e5e7eb', borderRadius: 8 }}>
        <div>Total Triaged</div>
        <strong>{totalTriaged}</strong>
      </div>
      <div style={{ padding: 14, border: '1px solid #e5e7eb', borderRadius: 8 }}>
        <div>Critical Fires Flagged</div>
        <strong>{criticalCount}</strong>
      </div>
      <div style={{ padding: 14, border: '1px solid #e5e7eb', borderRadius: 8 }}>
        <div>Pending Human Approval</div>
        <strong>{pendingApprovalCount}</strong>
      </div>
      <div style={{ padding: 14, border: '1px solid #e5e7eb', borderRadius: 8 }}>
        <div>Est. Time Saved</div>
        <strong>{estimatedTimeSavedMins} mins</strong>
      </div>
    </div>
  );
};
