import React, { useEffect, useState } from 'react';
import { TriagedEmail } from '../types/email';

interface ApprovalCardProps {
  email: TriagedEmail | null;
  onApprove: (emailId: string, editedReply: string) => Promise<void> | void;
  onReject: (emailId: string) => Promise<void> | void;
}

export const ApprovalCard: React.FC<ApprovalCardProps> = ({ email, onApprove, onReject }) => {
  const [draftReply, setDraftReply] = useState('');

  useEffect(() => {
    setDraftReply(email?.suggested_reply ?? '');
  }, [email]);

  if (!email) {
    return <div style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8 }}>Select an email to inspect AI triage and approve actions.</div>;
  }

  return (
    <div style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8 }}>
      <h3>{email.subject}</h3>
      <p><strong>From:</strong> {email.sender}</p>
      <p><strong>Summary:</strong> {email.summary}</p>
      <p><strong>Action Tag:</strong> {email.action_tag}</p>
      <div>
        <strong>Extracted Entities:</strong>
        <pre style={{ background: '#f9fafb', padding: 10, borderRadius: 6, overflowX: 'auto' }}>
          {JSON.stringify(email.extracted_entities, null, 2)}
        </pre>
      </div>
      <label style={{ display: 'block', marginTop: 12 }}>
        <strong>Editable Draft Reply:</strong>
        <textarea
          rows={5}
          value={draftReply}
          onChange={(e) => setDraftReply(e.target.value)}
          style={{ width: '100%', marginTop: 6 }}
        />
      </label>
      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
        <button type="button" onClick={() => onApprove(email.id, draftReply)}>
          Approve & Execute
        </button>
        <button type="button" onClick={() => onReject(email.id)}>
          Reject
        </button>
      </div>
    </div>
  );
};
