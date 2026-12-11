export interface TriagedEmail {
  id: string;
  sender: string;
  subject: string;
  body: string;
  urgency_score: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  category: 'Billing' | 'VIP_Client' | 'Support' | 'Scheduling' | 'Noise';
  action_tag: 'flag_VIP' | 'log_sheet' | 'auto_draft' | 'ignore';
  summary: string;
  suggested_reply: string;
  extracted_entities: Record<string, string | number>;
  status: 'pending_approval' | 'approved' | 'rejected' | 'auto_logged';
  created_at: string;
}
