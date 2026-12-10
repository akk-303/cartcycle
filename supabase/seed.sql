-- Seed data for development/testing
-- Run this after migrations are applied

-- Insert default categories
insert into categories (household_id, name, icon, sort_order) values
  ('00000000-0000-0000-0000-000000000000', 'Vegetables', 'carrot', 1),
  ('00000000-0000-0000-0000-000000000000', 'Fruits', 'apple', 2),
  ('00000000-0000-0000-0000-000000000000', 'Meat & Fish', 'fish', 3),
  ('00000000-0000-0000-0000-000000000000', 'Dairy & Eggs', 'milk', 4),
  ('00000000-0000-0000-0000-000000000000', 'Pantry Staples', 'package', 4),
  ('00000000-0000-0000-0000-000000000000', 'Snacks', 'cookie', 5),
  ('00000000-0000-0000-0000-000000000000', 'Beverages', 'coffee', 6),
  ('00000000-0000-0000-0000-000000000000', 'Cleaning', 'spray-can', 7),
  ('00000000-0000-0000-0000-000000000000', 'Personal Care', 'soap', 8),
  ('00000000-0000-0000-0000-000000000000', 'Other', 'box', 99;

-- Insert default stores
insert into stores (household_id, name, type, color, is_default) values
  ('00000000-0000-0000-0000-000000000000', 'Local Supermarket', 'supermarket', '#3b82f6', true),
  ('00000000-0000-0000-0000-000000000000', 'Wet Market', 'wet_market', '#10b981', false),
  ('00000000-0000-0000-0000-000000000000', 'Online Grocery', 'online', '#8b5cf6', false);

-- Default budget alerts
insert into budget_alerts (household_id, cycle_type, threshold_percent, notify_via, enabled) values
  ('00000000-0000-0000-0000-000000000000', 'monthly', 80, array['push','in_app'], true),
  ('00000000-0000-0000-0000-000000000000', 'weekly', 85, array['push','in_app'], true);

-- Default shopping reminders
-- Monthly: 1st of month at 9:00 AM
-- Weekly: Friday at 10:00 AM
insert into shopping_reminders (household_id, cycle_type, day_of_week, time_of_day, message, enabled) values
  ('00000000-0000-0000-0000-000000000000', 'monthly', 5, '09:00:00', 'Monthly grocery shopping day!', true),
  ('00000000-0000-0000-0000-000000000000', 'weekly', 5, '10:00:00', 'Weekly vegetable shopping day!', true);