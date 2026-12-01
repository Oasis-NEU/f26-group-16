-- Migration: remove the default cover pictures for event categories. Events
-- without their own picture show the category glyph instead. Run once in the
-- Supabase SQL editor after the 2026-11-19 files. Safe to run twice.
--
-- The app no longer reads this column, so it works before and after this runs.
ALTER TABLE event_categories DROP COLUMN IF EXISTS picture_data;
