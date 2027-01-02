-- Let creators classify their public creator profile with up to three interests.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS creator_categories text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_creator_categories_valid;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_creator_categories_valid
  CHECK (
    cardinality(creator_categories) <= 3
    AND creator_categories <@ ARRAY[
      'Entertainment', 'Gaming', 'Music', 'Education', 'Technology', 'Sports',
      'Comedy', 'Lifestyle', 'News', 'Art & Design', 'Travel & Food', 'Fitness'
    ]::text[]
  );

COMMENT ON COLUMN public.profiles.creator_categories IS
  'Creator-selected discovery categories; maximum three values from the THRONES category taxonomy.';
