CREATE TABLE cash_registers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opened_by UUID NOT NULL REFERENCES profiles(id),
  opened_at TIMESTAMPTZ DEFAULT NOW(),
  opening_amount NUMERIC(12,2) NOT NULL,
  closed_by UUID REFERENCES profiles(id),
  closed_at TIMESTAMPTZ,
  closing_amount NUMERIC(12,2),
  expected_amount NUMERIC(12,2),
  difference NUMERIC(12,2),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  notes TEXT
);

CREATE INDEX idx_cash_registers_status ON cash_registers(status);
CREATE INDEX idx_cash_registers_opened ON cash_registers(opened_at DESC);

ALTER TABLE cash_registers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "all_read_cash_registers" ON cash_registers FOR SELECT USING (true);
CREATE POLICY "cajero_all_cash_registers" ON cash_registers FOR ALL USING (has_role('cajero'));
CREATE POLICY "admin_all_cash_registers" ON cash_registers FOR ALL USING (is_admin());
