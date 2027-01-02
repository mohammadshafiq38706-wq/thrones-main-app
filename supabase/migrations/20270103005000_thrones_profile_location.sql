-- Allow each user to optionally choose a public profile location.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_location_length_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_location_length_check CHECK (location IS NULL OR char_length(btrim(location)) <= 100);
COMMENT ON COLUMN public.profiles.location IS 'User-selected public profile location, entered manually; no precise GPS location is collected.';
