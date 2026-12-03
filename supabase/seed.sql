-- Default tags for Qbase.
--
-- Loaded automatically by `supabase db reset` (see [db.seed] in config.toml).
-- Safe to re-run: tags that already exist are left untouched.
-- Slugs match the output of slugify() in tag/schema/tag.ts.

insert into "qbase"."tags" ("name", "slug")
values
  -- subjects
  ('Biology', 'biology'),
  ('Chemistry', 'chemistry'),
  ('Physics', 'physics'),
  ('Mathematics', 'mathematics'),
  ('English', 'english'),
  ('History', 'history'),
  ('Geography', 'geography'),
  ('Computer Science', 'computer-science'),
  -- purpose
  ('Exam', 'exam'),
  ('Mock Test', 'mock-test'),
  ('Practice', 'practice'),
  ('Assignment', 'assignment'),
  ('Revision', 'revision'),
  -- question formats
  ('MCQ', 'mcq'),
  ('True or False', 'true-or-false'),
  ('Multiple Select', 'multiple-select'),
  ('Short Answer', 'short-answer'),
  ('Fill in the Blank', 'fill-in-the-blank'),
  ('Essay', 'essay'),
  -- difficulty
  ('Easy', 'easy'),
  ('Medium', 'medium'),
  ('Hard', 'hard'),
  -- level
  ('High School', 'high-school'),
  ('Undergraduate', 'undergraduate'),
  ('Competitive Exam', 'competitive-exam')
on conflict do nothing;
