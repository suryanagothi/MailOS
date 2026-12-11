import React from 'react';
import { TriagedEmail } from '../types/email';

interface EmailQueueProps {
  emails: TriagedEmail[];
  selectedId: string | null;
  onSelect: (email: TriagedEmail) => void;
}

export const EmailQueue: React.FC<EmailQueueProps> = ({ emails, selectedId, onSelect }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {emails.map((email) => {
        const isSelected = email.id === selectedId;
        return (
          <div
            key={email.id}
            onClick={() => onSelect(email)}
            style={{
              padding: 14,
              borderRadius: 8,
              cursor: 'pointer',
              border: isSelected ? '2px solid #2563eb' : '1px solid #e5e7eb',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong>{email.subject}</strong>
              <span>{email.urgency_score}</span>
            </div>
            <div style={{ fontSize: 13, marginTop: 4 }}>{email.sender}</div>
            <div style={{ fontSize: 12, marginTop: 6 }}>
              {email.category} • {email.action_tag} • {email.status}
            </div>
          </div>
        );
      })}
    </div>
  );
};
