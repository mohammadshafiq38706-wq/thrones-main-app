-- Structured, optional user-selected location fields for THRONES profiles.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS country text,
  ADD COLUMN IF NOT EXISTS state_province text,
  ADD COLUMN IF NOT EXISTS district text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS area_locality text,
  ADD COLUMN IF NOT EXISTS postal_code text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_structured_location_lengths_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_structured_location_lengths_check CHECK (
    (country IS NULL OR char_length(btrim(country)) <= 100) AND
    (state_province IS NULL OR char_length(btrim(state_province)) <= 100) AND
    (district IS NULL OR char_length(btrim(district)) <= 100) AND
    (city IS NULL OR char_length(btrim(city)) <= 100) AND
    (area_locality IS NULL OR char_length(btrim(area_locality)) <= 120) AND
    (postal_code IS NULL OR char_length(btrim(postal_code)) <= 20)
  );

COMMENT ON COLUMN public.profiles.country IS 'User-selected public profile country.';
COMMENT ON COLUMN public.profiles.state_province IS 'User-entered public profile state or province.';
COMMENT ON COLUMN public.profiles.district IS 'Optional user-entered public profile district.';
COMMENT ON COLUMN public.profiles.city IS 'User-entered public profile city.';
COMMENT ON COLUMN public.profiles.area_locality IS 'Optional user-entered public profile area or locality.';
COMMENT ON COLUMN public.profiles.postal_code IS 'User-entered public profile postal code; not used as precise GPS location.';
