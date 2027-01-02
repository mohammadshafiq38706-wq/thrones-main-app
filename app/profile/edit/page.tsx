"use client";


import PageBuilderScreenContent from "../../components/PageBuilderScreenContent";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import "./edit.css";

type Profile = {
  id: string;
  username: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  followers_count: number;
  following_count: number;
  creator_categories: string[] | null;
  location: string | null;
  country: string | null;
  state_province: string | null;
  district: string | null;
  city: string | null;
  area_locality: string | null;
  postal_code: string | null;
};

const COUNTRY_CODES = ("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BG BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW").split(" ");
const COUNTRY_NAMES = new Intl.DisplayNames(["en"], { type: "region" });
type PlaceOption = { name: string; code?: string };
function listFromApi(body: any): any[] {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.states)) return body.states;
  if (Array.isArray(body?.results)) return body.results;
  return [];
}
const CREATOR_CATEGORIES = [
  "Entertainment", "Gaming", "Music", "Education", "Technology", "Sports",
  "Comedy", "Lifestyle", "News", "Art & Design", "Travel & Food", "Fitness",
] as const;

export default function EditProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState("");
  const [stateProvince, setStateProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("");
  const [areaLocality, setAreaLocality] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [postalLookup, setPostalLookup] = useState("");
  const [states, setStates] = useState<PlaceOption[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationStatus, setLocationStatus] = useState("");
  const [locationDataLoading, setLocationDataLoading] = useState(false);
  const [creatorCategories, setCreatorCategories] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState("");
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) { window.location.replace("/login"); return; }
      const { data, error } = await supabase.from("profiles").select("id,username,display_name,bio,avatar_url,followers_count,following_count,creator_categories,location,country,state_province,district,city,area_locality,postal_code").eq("id", authData.user.id).single();
      if (!active) return;
      if (error) { setMessage(error.message); setLoading(false); return; }
      setProfile(data);
      setUsername(data.username || "");
      setDisplayName(data.display_name || "");
      setBio(data.bio || "");
      setCountry(COUNTRY_CODES.find((code) => COUNTRY_NAMES.of(code) === data.country) || "");
      setStateProvince(data.state_province || "");
      setDistrict(data.district || "");
      setCity(data.city || "");
      setAreaLocality(data.area_locality || "");
      setPostalCode(data.postal_code || "");
      setCreatorCategories(Array.isArray(data.creator_categories) ? data.creator_categories : []);
      setAvatarUrl(data.avatar_url || "");
      setLoading(false);
    }
    loadProfile();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!country) { setStates([]); return; }
    const controller = new AbortController();
    setLocationDataLoading(true);
    fetch(`https://api.geocoded.me/countries/${country}/states?fields=name,iso2`, { signal: controller.signal })
      .then((r) => r.ok ? r.json() : Promise.reject(new Error("State list unavailable")))
      .then((body) => setStates(listFromApi(body).map((x: any) => ({ name: String(x.name || x.label || ""), code: x.iso2 || x.code })).filter((x: PlaceOption) => x.name).sort((a: PlaceOption,b: PlaceOption) => a.name.localeCompare(b.name))))
      .catch(() => { if (!controller.signal.aborted) setStates([]); })
      .finally(() => { if (!controller.signal.aborted) setLocationDataLoading(false); });
    return () => controller.abort();
  }, [country]);

  useEffect(() => {
    if (country !== "IN" || !stateProvince) { setDistricts([]); return; }
    const controller = new AbortController();
    const slug = stateProvince.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    fetch(`https://aniket-thapa.github.io/india-pincode-api/states/${slug}.json`, { signal: controller.signal })
      .then((r) => r.ok ? r.json() : Promise.reject(new Error("District list unavailable")))
      .then((body) => setDistricts((Array.isArray(body?.districts) ? body.districts : []).map((x: any) => String(x.name || x)).filter(Boolean).sort()))
      .catch(() => { if (!controller.signal.aborted) setDistricts([]); });
    return () => controller.abort();
  }, [country, stateProvince]);

  useEffect(() => {
    if (!country || !stateProvince) { setCities([]); return; }
    const selectedState = states.find((x) => x.name.toLowerCase() === stateProvince.toLowerCase());
    if (!selectedState?.code) { setCities([]); return; }
    const controller = new AbortController();
    fetch(`https://api.geocoded.me/countries/${country}/states/${selectedState.code}/cities?fields=name`, { signal: controller.signal })
      .then((r) => r.ok ? r.json() : Promise.reject(new Error("City list unavailable")))
      .then((body) => setCities(listFromApi(body).map((x: any) => String(x.name || x.label || x)).filter(Boolean).sort((a: string,b: string) => a.localeCompare(b))))
      .catch(() => { if (!controller.signal.aborted) setCities([]); });
    return () => controller.abort();
  }, [country, stateProvince, states]);

  async function useCurrentLocation() {
    if (!navigator.geolocation) { setLocationStatus("GPS is not supported by this device or browser."); return; }
    setGpsLoading(true); setLocationStatus("Requesting your location permission…");
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const params = new URLSearchParams({ latitude: String(position.coords.latitude), longitude: String(position.coords.longitude), localityLanguage: "en" });
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`);
        if (!response.ok) throw new Error("Location lookup unavailable");
        const place = await response.json();
        const code = String(place.countryCode || "").toUpperCase();
        setCountry(COUNTRY_CODES.includes(code) ? code : "");
        setStateProvince(place.principalSubdivision || "");
        setCity(place.city || place.locality || "");
        setPostalCode(place.postcode || "");
        const admin = Array.isArray(place.localityInfo?.administrative) ? place.localityInfo.administrative : [];
        const districtName = admin.find((x: any) => /district|county/i.test(String(x.description || x.order || "")))?.name || "";
        setDistrict(districtName);
        setAreaLocality(place.locality || "");
        setLocationStatus("Location detected. Review the suggested details before saving.");
      } catch {
        setLocationStatus("Could not identify the address. Please choose your location manually.");
      } finally { setGpsLoading(false); }
    }, (error) => {
      setGpsLoading(false);
      setLocationStatus(error.code === error.PERMISSION_DENIED ? "Location permission was denied. You can choose your location manually." : "GPS could not determine your location. Please try again or choose manually.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 });
  }

  useEffect(() => {
    if (!photo) { setPreview(""); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    const pin = postalCode.trim();
    if (country !== "IN" || !/^\d{6}$/.test(pin)) { setPostalLookup(""); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setPostalLookup("Looking up PIN code…");
      try {
        const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Postal lookup unavailable");
        const result = await response.json();
        const office = result?.[0]?.Status === "Success" ? result[0]?.PostOffice?.[0] : null;
        if (!office) { setPostalLookup("PIN code not found. You can enter the details manually."); return; }
        setStateProvince((current) => current || office.State || "");
        setDistrict((current) => current || office.District || "");
        setCity((current) => current || (office.Block && office.Block !== "NA" ? office.Block : office.District) || "");
        setAreaLocality((current) => current || office.Name || "");
        setPostalLookup("PIN code found — city, district and state suggestions filled. You can edit them.");
      } catch {
        if (!controller.signal.aborted) setPostalLookup("Could not look up this PIN. Please enter the details manually.");
      }
    }, 500);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [country, postalCode]);

  useEffect(() => {
    if (!profile || username.trim().toLowerCase() === (profile.username || "").toLowerCase()) { setUsernameStatus(""); return; }
    const value = username.trim().toLowerCase();
    if (!/^[a-z0-9._]{3,30}$/.test(value)) { setUsernameStatus("Use 3–30 letters, numbers, dots or underscores."); return; }
    setCheckingUsername(true);
    const timer = window.setTimeout(async () => {
      const { data, error } = await supabase.from("profiles").select("id").eq("username", value).neq("id", profile.id).maybeSingle();
      setCheckingUsername(false);
      if (error) setUsernameStatus("Could not check username right now.");
      else setUsernameStatus(data ? "This username is already taken." : "Username is available ✓");
    }, 450);
    return () => window.clearTimeout(timer);
  }, [username, profile]);

  async function saveProfile() {
    if (!profile || saving) return;
    const cleanUsername = username.trim().toLowerCase();
    const cleanName = displayName.trim();
    if (cleanName.length < 2) { setMessage("Display name must contain at least 2 characters."); return; }
    if (!/^[a-z0-9._]{3,30}$/.test(cleanUsername)) { setMessage("Username must be 3–30 characters: letters, numbers, dots or underscores."); return; }
    if (usernameStatus.includes("taken")) { setMessage("Please choose an available username."); return; }
    if (creatorCategories.length < 1 || creatorCategories.length > 3) { setMessage("Choose 1 to 3 creator categories."); return; }
    setSaving(true); setMessage("");
    try {
      let uploadedAvatar = avatarUrl;
      if (photo) {
        if (!photo.type.startsWith("image/")) throw new Error("Please select an image.");
        if (photo.size > 5 * 1024 * 1024) throw new Error("Profile photo must be under 5 MB.");
        const ext = photo.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
        const filePath = `${profile.id}/avatar-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("thrones-avatars").upload(filePath, photo, { upsert: true, contentType: photo.type });
        if (uploadError) throw uploadError;
        uploadedAvatar = supabase.storage.from("thrones-avatars").getPublicUrl(filePath).data.publicUrl;
      }
      const { data, error } = await supabase.from("profiles").update({
        username: cleanUsername, display_name: cleanName, bio: bio.trim().slice(0,160),
        avatar_url: uploadedAvatar, creator_categories: creatorCategories, location: [city.trim(), stateProvince.trim(), country ? COUNTRY_NAMES.of(country) : ""].filter(Boolean).join(", ") || null, country: country ? COUNTRY_NAMES.of(country) : null, state_province: stateProvince.trim().slice(0, 100) || null, district: district.trim().slice(0, 100) || null, city: city.trim().slice(0, 100) || null, area_locality: areaLocality.trim().slice(0, 120) || null, postal_code: postalCode.trim().slice(0, 20) || null, updated_at: new Date().toISOString(),
      }).eq("id", profile.id).select("id,username,display_name,bio,avatar_url,followers_count,following_count,creator_categories,location,country,state_province,district,city,area_locality,postal_code").single();
      if (error) throw error;
      setProfile(data); setAvatarUrl(data.avatar_url || ""); setPhoto(null);
      setMessage("Your profile has been updated successfully.");
      setUsernameStatus("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save profile. Please try again.");
    } finally { setSaving(false); }
  }

  function onPhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0];
    if (!next) return;
    if (!next.type.startsWith("image/")) { setMessage("Choose an image file."); return; }
    if (next.size > 5 * 1024 * 1024) { setMessage("Image must be smaller than 5 MB."); return; }
    setPhoto(next); setMessage("");
  }

  if (loading) return <main className="edit-profile-page">
      <div className="edit-profile-loading">Preparing your creator profile…</div></main>;

  const shownAvatar = preview || avatarUrl;

  return (
    <main className="edit-profile-page">
      <PageBuilderScreenContent screen="profile-edit" />
      <header className="edit-profile-header">
        <Link href="/profile" aria-label="Back to profile" className="edit-profile-back">←</Link>
        <div><span>CREATOR STUDIO</span><h1>Edit profile</h1></div>
        <Link href="/profile/settings" className="edit-profile-settings">⚙</Link>
      </header>

      <section className="edit-profile-layout">
        <div className="edit-profile-intro">
          <span className="edit-profile-eyebrow">YOUR IDENTITY · YOUR WORLD</span>
          <h2>Make your profile <em>yours.</em></h2>
          <p>Build a creator identity people recognise. Your changes appear on your public THRONES profile.</p>
        </div>

        <section className="edit-profile-card">
          <div className="edit-profile-card-title"><div><h3>Profile photo</h3><p>Use a clear image so your community recognises you.</p></div><span className="edit-profile-step">01</span></div>
          <div className="edit-profile-avatar-row">
            <button type="button" className="edit-profile-avatar" onClick={() => fileInput.current?.click()} aria-label="Change profile photo">
              {shownAvatar ? <img src={shownAvatar} alt="Profile preview" /> : <span>{(displayName || "T").charAt(0).toUpperCase()}</span>}
              <i>＋</i>
            </button>
            <div><strong>{displayName || "Your creator name"}</strong><small>@{username || "username"}</small><button type="button" className="edit-profile-upload" onClick={() => fileInput.current?.click()}>Change photo</button><small>JPG or PNG · Maximum 5 MB</small></div>
          </div>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={onPhotoChange} />
        </section>

        <section className="edit-profile-card">
          <div className="edit-profile-card-title"><div><h3>Public information</h3><p>These details help people find and connect with you.</p></div><span className="edit-profile-step">02</span></div>
          <label className="edit-profile-field"><span>Display name</span><input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Your name" maxLength={50} /><small>{displayName.length}/50</small></label>
          <label className="edit-profile-field"><span>Username</span><div className="edit-profile-username"><b>@</b><input value={username} onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))} placeholder="yourname" maxLength={30} /></div><small>{checkingUsername ? "Checking availability…" : usernameStatus || "3–30 characters · letters, numbers, . and _"}</small></label>
          <div className="edit-profile-gps-row">
            <button type="button" className="edit-profile-gps-button" onClick={useCurrentLocation} disabled={gpsLoading}>{gpsLoading ? "◌ Detecting location…" : "⌖ Use my current location"}</button>
            <span>GPS is used only after you tap and allow permission.</span>
          </div>
          {locationStatus && <p className="edit-profile-location-status" role="status">{locationStatus}</p>}
          <div className="edit-profile-location-fields">
            <label className="edit-profile-field"><span>Country</span><select value={country} onChange={(e) => { setCountry(e.target.value); setStateProvince(""); setDistrict(""); setCity(""); setAreaLocality(""); setPostalCode(""); setPostalLookup(""); }}><option value="">Select country…</option>{COUNTRY_CODES.map((code) => <option key={code} value={code}>{COUNTRY_NAMES.of(code)}</option>)}</select></label>
            <label className="edit-profile-field"><span>State / Province</span><select value={stateProvince} onChange={(e) => { setStateProvince(e.target.value); setDistrict(""); setCity(""); }} disabled={!country}><option value="">{locationDataLoading ? "Loading states…" : "Select state / province…"}</option>{states.map((item) => <option key={item.code || item.name} value={item.name}>{item.name}</option>)}{stateProvince && !states.some((x) => x.name.toLowerCase() === stateProvince.toLowerCase()) && <option value={stateProvince}>{stateProvince}</option>}</select></label>
            <label className="edit-profile-field"><span>District <small className="edit-profile-inline-optional">Optional</small></span>{country === "IN" && districts.length > 0 ? <select value={district} onChange={(e) => setDistrict(e.target.value)}><option value="">Select district…</option>{districts.map((item) => <option key={item} value={item}>{item}</option>)}{district && !districts.includes(district) && <option value={district}>{district}</option>}</select> : <input value={district} onChange={(e) => setDistrict(e.target.value.slice(0, 100))} placeholder="District (if available)" maxLength={100} />}</label>
            <label className="edit-profile-field"><span>City</span>{cities.length > 0 ? <select value={city} onChange={(e) => setCity(e.target.value)}><option value="">Select city…</option>{cities.map((item) => <option key={item} value={item}>{item}</option>)}{city && !cities.includes(city) && <option value={city}>{city}</option>}</select> : <input value={city} onChange={(e) => setCity(e.target.value.slice(0, 100))} placeholder="City" maxLength={100} />}</label>
            <label className="edit-profile-field"><span>Area / Locality <small className="edit-profile-inline-optional">Optional</small></span><input value={areaLocality} onChange={(e) => setAreaLocality(e.target.value.slice(0, 120))} placeholder="Area / Locality" maxLength={120} /></label>
            <label className="edit-profile-field"><span>Pincode / Postal Code</span><input value={postalCode} onChange={(e) => setPostalCode(e.target.value.slice(0, 20))} placeholder="Postal code" maxLength={20} autoComplete="postal-code" /><small>{country === "IN" ? (postalLookup || "Enter your 6-digit PIN to suggest city, district and state.") : "Enter your postal code."}</small></label>
          </div>
          <small className="edit-profile-location-privacy">Exact GPS coordinates are not saved. Only the location details you review and save are stored. Public profiles show city, state and country only.</small>
          <label className="edit-profile-field"><span>Bio</span><textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell the world what you create…" maxLength={160} rows={4} /><small>{bio.length}/160</small></label>
          <div className="edit-profile-public-preview"><span>PUBLIC PROFILE PREVIEW</span><strong>{displayName || "Your name"}</strong><small>@{username || "username"}</small><p>{bio || "Your bio will appear here."}</p></div>
        </section>

        <section className="edit-profile-card creator-category-card">
          <div className="edit-profile-card-title"><div><h3>Your creator categories</h3><p>Choose up to 3 topics that best describe your content. These help THRONES organise and recommend your creator profile.</p></div><span className="edit-profile-step">04</span></div>
          <div className="creator-category-grid" role="group" aria-label="Choose creator categories">
            {CREATOR_CATEGORIES.map((item) => {
              const selected = creatorCategories.includes(item);
              return <button key={item} type="button" className={`creator-category-option ${selected ? "selected" : ""}`} aria-pressed={selected} onClick={() => setCreatorCategories((current) => selected ? current.filter((value) => value !== item) : current.length < 3 ? [...current, item] : current)}><span>{selected ? "✓" : "+"}</span>{item}</button>;
            })}
          </div>
          <small className="creator-category-count">{creatorCategories.length}/3 selected · Choose at least 1 category</small>
        </section>

        <section className="edit-profile-card edit-profile-stats">
          <div><strong>{profile?.followers_count || 0}</strong><span>Followers</span></div>
          <div><strong>{profile?.following_count || 0}</strong><span>Following</span></div>
          <Link href="/profile">View public profile ↗</Link>
        </section>

        {message && <div className={message.includes("successfully") ? "edit-profile-message success" : "edit-profile-message"} role="status">{message}</div>}
        <div className="edit-profile-savebar"><Link href="/profile">Cancel</Link><button type="button" onClick={saveProfile} disabled={saving || checkingUsername || usernameStatus.includes("taken")}>{saving ? "Saving…" : "Save changes"}</button></div>
      </section>
    </main>
  );
}
