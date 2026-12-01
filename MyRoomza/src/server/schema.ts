/** Database schema (SQLite). All statements are idempotent. Tables use foreign keys with explicit delete behaviour. */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS provinces (slug TEXT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cities (
  slug TEXT PRIMARY KEY, name TEXT NOT NULL,
  province_slug TEXT NOT NULL REFERENCES provinces(slug),
  featured INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_cities_province ON cities(province_slug);
CREATE TABLE IF NOT EXISTS institutions (
  slug TEXT PRIMARY KEY, name TEXT NOT NULL, short_name TEXT, type TEXT NOT NULL,
  province_slug TEXT NOT NULL REFERENCES provinces(slug), website TEXT, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS campuses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  institution_slug TEXT NOT NULL REFERENCES institutions(slug) ON DELETE CASCADE,
  name TEXT NOT NULL, city_slug TEXT NOT NULL REFERENCES cities(slug),
  lat REAL NOT NULL CHECK (lat BETWEEN -90 AND 90), lng REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
  coordinates_verified INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
  UNIQUE (institution_slug, name)
);
CREATE INDEX IF NOT EXISTS idx_campuses_inst ON campuses(institution_slug);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL,
  name TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('student','provider','admin')),
  email_verified_at TEXT, disabled_at TEXT, deletion_requested_at TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS tokens (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify_email','reset_password')),
  expires_at TEXT NOT NULL, used_at TEXT
);
CREATE TABLE IF NOT EXISTS student_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone TEXT, institution_slug TEXT REFERENCES institutions(slug) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS provider_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL, contact_person TEXT NOT NULL, phone TEXT NOT NULL,
  provider_type TEXT NOT NULL, terms_accepted_at TEXT NOT NULL, created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS residences (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
  provider_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
  accommodation_type TEXT, provider_type TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending','published','rejected','paused','expired')),
  is_demo INTEGER NOT NULL DEFAULT 0, featured INTEGER NOT NULL DEFAULT 0,
  province_slug TEXT REFERENCES provinces(slug), city_slug TEXT REFERENCES cities(slug),
  suburb TEXT, general_area TEXT,
  lat REAL CHECK (lat IS NULL OR lat BETWEEN -90 AND 90), lng REAL CHECK (lng IS NULL OR lng BETWEEN -180 AND 180),
  location_precision TEXT NOT NULL DEFAULT 'approximate' CHECK (location_precision IN ('exact','approximate')),
  amenities TEXT NOT NULL DEFAULT '{}', bathroom TEXT, utilities_included INTEGER,
  deposit_zar INTEGER, other_costs TEXT, inclusions TEXT,
  available_from TEXT, rules TEXT, requirements TEXT,
  contact_phone TEXT, contact_whatsapp TEXT, contact_email TEXT, contact_website TEXT,
  review_note TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, published_at TEXT, expires_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_res_status ON residences(status);
CREATE INDEX IF NOT EXISTS idx_res_city ON residences(city_slug);
CREATE INDEX IF NOT EXISTS idx_res_province ON residences(province_slug);
CREATE INDEX IF NOT EXISTS idx_res_provider ON residences(provider_user_id);
CREATE TABLE IF NOT EXISTS room_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT, residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  type TEXT NOT NULL, label TEXT NOT NULL, price_zar INTEGER NOT NULL CHECK (price_zar > 0),
  billing_period TEXT NOT NULL DEFAULT 'month', occupancy INTEGER, available INTEGER
);
CREATE INDEX IF NOT EXISTS idx_rooms_res ON room_types(residence_id);
CREATE TABLE IF NOT EXISTS residence_images (
  id TEXT PRIMARY KEY, residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  file TEXT NOT NULL, alt TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_img_res ON residence_images(residence_id, position);
CREATE TABLE IF NOT EXISTS residence_institutions (
  residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  institution_slug TEXT NOT NULL REFERENCES institutions(slug) ON DELETE CASCADE,
  PRIMARY KEY (residence_id, institution_slug)
);
CREATE TABLE IF NOT EXISTS favourites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL, PRIMARY KEY (user_id, residence_id)
);
CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY, residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, message TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_enq_res ON enquiries(residence_id);
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY, residence_id TEXT REFERENCES residences(id) ON DELETE SET NULL,
  reporter_email TEXT, reason TEXT NOT NULL, details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved','dismissed')),
  resolution_note TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT, actor_email TEXT, action TEXT NOT NULL,
  target_type TEXT, target_id TEXT, detail TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS email_outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT, to_email TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY, count INTEGER NOT NULL, window_start INTEGER NOT NULL
);

-- Community features: reviews (both directions), comments with optional images, chat. The premium and referral tables are unused legacy, kept so existing databases still open.
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('student_to_host','host_to_student')),
  author_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  subject_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','hidden')),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reviews_res ON reviews(residence_id, direction, status);
CREATE INDEX IF NOT EXISTS idx_reviews_subject ON reviews(subject_user_id, direction, status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_review_once ON reviews(residence_id, direction, author_user_id, subject_user_id);
CREATE TABLE IF NOT EXISTS review_comments (
  id TEXT PRIMARY KEY,
  review_id TEXT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  author_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  image_file TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_comments_review ON review_comments(review_id, created_at);
CREATE TABLE IF NOT EXISTS user_uploads (
  file TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  student_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL, last_message_at TEXT NOT NULL,
  UNIQUE (residence_id, student_user_id)
);
CREATE INDEX IF NOT EXISTS idx_conv_student ON conversations(student_user_id, last_message_at);
CREATE INDEX IF NOT EXISTS idx_conv_provider ON conversations(provider_user_id, last_message_at);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL, created_at TEXT NOT NULL, read_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_msg_conv ON messages(conversation_id, created_at);
CREATE TABLE IF NOT EXISTS premium (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('student','host')),
  expires_at TEXT NOT NULL, source TEXT NOT NULL, created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, kind)
);
CREATE TABLE IF NOT EXISTS referral_codes (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS referrals (
  id TEXT PRIMARY KEY,
  referrer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('friend','host')),
  created_at TEXT NOT NULL, qualified_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_user_id);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  avatar_file TEXT, bio TEXT, course TEXT, year_of_study TEXT, average_marks INTEGER, show_marks INTEGER NOT NULL DEFAULT 0,
  city TEXT, updated_at TEXT NOT NULL
);
-- South African domain data. Kept in new tables (the schema is create-if-not-exists only, never altered).
CREATE TABLE IF NOT EXISTS residence_sa (
  residence_id TEXT PRIMARY KEY REFERENCES residences(id) ON DELETE CASCADE,
  campus TEXT, nsfas_accredited INTEGER NOT NULL DEFAULT 0, nsfas_number TEXT, nsfas_grade TEXT CHECK (nsfas_grade IS NULL OR nsfas_grade IN ('A','B','C')),
  funding_types TEXT NOT NULL DEFAULT '[]', nsfas_topup INTEGER, deposit_note TEXT,
  wifi TEXT, electricity TEXT, water TEXT, backup_power TEXT, security TEXT NOT NULL DEFAULT '[]',
  transit_mode TEXT, walking_minutes INTEGER, distance_km REAL, shuttle_stop_m INTEGER,
  gender_policy TEXT, room_kinds TEXT NOT NULL DEFAULT '[]', is_demo INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS manager_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  entity_type TEXT, registration_no TEXT, accreditation_note TEXT, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS beds (
  id TEXT PRIMARY KEY, residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  unit TEXT NOT NULL, label TEXT NOT NULL, room_kind TEXT, price_zar INTEGER,
  status TEXT NOT NULL DEFAULT 'vacant' CHECK (status IN ('vacant','reserved','occupied')),
  is_demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_beds_res ON beds(residence_id, status);
CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY, residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  student_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL, email TEXT, student_number TEXT, institution TEXT, campus TEXT, course TEXT, year_of_study TEXT,
  funding_source TEXT NOT NULL CHECK (funding_source IN ('NSFAS','Bursary','Cash/Parent')),
  nsfas_status TEXT, sponsor TEXT, affordability_note TEXT,
  gender TEXT, study_style TEXT, preferred_room TEXT, move_in TEXT,
  doc_id TEXT NOT NULL DEFAULT 'missing', doc_registration TEXT NOT NULL DEFAULT 'missing', doc_funding TEXT NOT NULL DEFAULT 'missing',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','docs_requested','waitlisted','approved','declined')),
  decline_reason TEXT, bed_id TEXT REFERENCES beds(id) ON DELETE SET NULL,
  is_demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_apps_res ON applications(residence_id, status);
CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY, residence_id TEXT NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  bed_id TEXT REFERENCES beds(id) ON DELETE SET NULL, application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL, student_number TEXT, funding_source TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Payment Pending',
  lease_signed INTEGER NOT NULL DEFAULT 0, deposit_paid INTEGER NOT NULL DEFAULT 0,
  lease_start TEXT, lease_end TEXT, next_of_kin TEXT, notes TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','ended')),
  is_demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tenants_res ON tenants(residence_id, status);
`;
