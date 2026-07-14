CREATE TABLE zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  display_order INT DEFAULT 0
);

CREATE TABLE tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID REFERENCES zones(id),
  number TEXT NOT NULL,
  capacity INT NOT NULL DEFAULT 4,
  status TEXT NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'occupied', 'reserved')),
  active BOOLEAN DEFAULT true,
  UNIQUE(zone_id, number)
);

CREATE INDEX idx_tables_status ON tables(status);
CREATE INDEX idx_tables_zone ON tables(zone_id);

ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;

CREATE POLICY "all_read_zones" ON zones FOR SELECT USING (true);
CREATE POLICY "admin_all_zones" ON zones FOR ALL USING (is_admin());
CREATE POLICY "all_read_tables" ON tables FOR SELECT USING (true);
CREATE POLICY "admin_all_tables" ON tables FOR ALL USING (is_admin());
