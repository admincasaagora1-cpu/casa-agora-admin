CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID REFERENCES profiles(id),
  recipient_role TEXT,
  type TEXT NOT NULL,
  payload JSONB,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_recipient ON notifications(recipient_id, read_at);
CREATE INDEX idx_notifications_role ON notifications(recipient_role, read_at);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read_own_notifications" ON notifications FOR SELECT USING (
  recipient_id = auth.uid() OR recipient_role = get_user_role()
);
CREATE POLICY "insert_notifications" ON notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE USING (
  recipient_id = auth.uid()
);
