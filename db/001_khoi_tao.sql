-- Lược đồ TunMoon English. Chạy bằng: npm run db:cai
-- 1. NGƯỜI DÙNG
CREATE TABLE accounts (                              -- phụ huynh, giáo viên, quản trị
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE,
  phone         VARCHAR(20)  UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'parent'
                CHECK (role IN ('parent','teacher','admin')),
  parent_pin_hash VARCHAR(255),                      -- mã mở Góc Phụ huynh
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

CREATE TABLE grades (
  id          SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 5),
  name        VARCHAR(50) NOT NULL,
  color_theme VARCHAR(20)
);

CREATE TABLE student_profiles (                      -- hồ sơ của bé, thuộc một phụ huynh
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  parent_id         BIGINT NOT NULL REFERENCES accounts(id),
  display_name      VARCHAR(50) NOT NULL,            -- nên dùng tên gọi ở nhà
  current_grade     SMALLINT NOT NULL DEFAULT 1 REFERENCES grades(id),
  stars             INT NOT NULL DEFAULT 0 CHECK (stars >= 0),
  streak_days       INT NOT NULL DEFAULT 0,
  last_study_date   DATE,
  session_limit_min SMALLINT NOT NULL DEFAULT 20,    -- nhắc nghỉ sau mỗi phiên
  daily_limit_min   SMALLINT NOT NULL DEFAULT 40,    -- tổng thời gian mỗi ngày
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at        TIMESTAMPTZ
);

CREATE TABLE consents (                              -- bằng chứng đồng ý của phụ huynh
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id     BIGINT NOT NULL REFERENCES accounts(id),
  student_id     BIGINT NOT NULL REFERENCES student_profiles(id),
  purpose        VARCHAR(30) NOT NULL
                 CHECK (purpose IN ('learning_data','voice_basic','voice_ai','voice_storage')),
  policy_version VARCHAR(20) NOT NULL,
  granted_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at     TIMESTAMPTZ
);

-- 2. NGUỒN THAM CHIẾU
CREATE TABLE source_documents (
  id           INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  grade_id     SMALLINT NOT NULL REFERENCES grades(id),
  title        VARCHAR(200) NOT NULL,
  doc_type     VARCHAR(15) NOT NULL DEFAULT 'textbook'
               CHECK (doc_type IN ('textbook','workbook','teacher_book','own_material')),
  official_url VARCHAR(500),                         -- link đọc trên trang NXB
  file_url     VARCHAR(500),                         -- chỉ lưu tệp khi đã được phép
  permission_status VARCHAR(10) NOT NULL DEFAULT 'none'
               CHECK (permission_status IN ('none','requested','granted')),
  permission_ref VARCHAR(200),                       -- số, ngày văn bản cho phép
  total_pages  INT,
  uploaded_by  BIGINT REFERENCES accounts(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (permission_status <> 'granted' OR permission_ref IS NOT NULL),
  CHECK (file_url IS NULL OR permission_status = 'granted')
);

CREATE TABLE pdf_import_jobs (
  id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_doc_id      INT NOT NULL REFERENCES source_documents(id),
  page_range         VARCHAR(50),
  parser_engine      VARCHAR(15) NOT NULL DEFAULT 'ocr_ai'
                     CHECK (parser_engine IN ('text_extract','ocr_ai')),
  status             VARCHAR(15) NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','processing','review','completed','failed')),
  raw_extracted_json JSONB,
  error_log          TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. NỘI DUNG HỌC (ext_id = id trong tệp lop-N.json, giúp nạp lại không bị trùng)
CREATE TABLE units (
  id                 INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ext_id             VARCHAR(20) UNIQUE NOT NULL,    -- vd: l3-u05
  grade_id           SMALLINT NOT NULL REFERENCES grades(id),
  unit_number        SMALLINT NOT NULL,
  title              VARCHAR(150) NOT NULL,
  title_vi           VARCHAR(150) NOT NULL,
  is_extra           BOOLEAN NOT NULL DEFAULT FALSE,
  curriculum_version VARCHAR(20) NOT NULL DEFAULT 'GS-2026',
  book_ref           VARCHAR(100),                   -- vd: Tiếng Anh 3, Unit 5
  content_origin     VARCHAR(15) NOT NULL DEFAULT 'own'
                     CHECK (content_origin IN ('own','book_licensed')),
  source_doc_id      INT REFERENCES source_documents(id),
  page_start         SMALLINT,
  page_end           SMALLINT,
  pronunciation_focus VARCHAR(100),
  activity_vi        TEXT,
  value_en           TEXT,
  value_vi           TEXT,
  thumbnail_url      VARCHAR(500),
  status             VARCHAR(10) NOT NULL DEFAULT 'draft'
                     CHECK (status IN ('draft','published')),
  reviewed_by        BIGINT REFERENCES accounts(id),
  reviewed_at        TIMESTAMPTZ,
  UNIQUE (grade_id, unit_number, curriculum_version)
);

CREATE TABLE vocabularies (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ext_id        VARCHAR(25) UNIQUE NOT NULL,         -- vd: l3-u05-w02
  unit_id       INT NOT NULL REFERENCES units(id),
  order_index   SMALLINT NOT NULL,
  word          VARCHAR(100) NOT NULL,
  ipa           VARCHAR(100),
  meaning_vi    VARCHAR(150) NOT NULL,
  example_en    VARCHAR(255),
  example_vi    VARCHAR(255),
  emoji         VARCHAR(20),                         -- hình tạm
  image_url     VARCHAR(500),
  audio_normal  VARCHAR(500),
  audio_slow    VARCHAR(500),
  source_page   SMALLINT,
  review_status VARCHAR(10) NOT NULL DEFAULT 'draft'
                CHECK (review_status IN ('draft','approved'))
);

CREATE TABLE sentence_patterns (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  unit_id     INT NOT NULL REFERENCES units(id),
  order_index SMALLINT NOT NULL,
  pattern_en  VARCHAR(255) NOT NULL,
  pattern_vi  VARCHAR(255) NOT NULL,
  UNIQUE (unit_id, order_index)
);

CREATE TABLE dialogue_lines (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  unit_id       INT NOT NULL REFERENCES units(id),
  dialogue_no   SMALLINT NOT NULL DEFAULT 1,         -- một Unit có thể có nhiều hội thoại
  order_index   SMALLINT NOT NULL,
  speaker_name  VARCHAR(50) NOT NULL,
  content_en    TEXT NOT NULL,
  content_vi    TEXT,
  audio_url     VARCHAR(500),
  review_status VARCHAR(10) NOT NULL DEFAULT 'draft'
                CHECK (review_status IN ('draft','approved')),
  UNIQUE (unit_id, dialogue_no, order_index)
);

CREATE TABLE exercises (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ext_id        VARCHAR(25) UNIQUE NOT NULL,         -- vd: l3-u05-e07
  unit_id       INT NOT NULL REFERENCES units(id),
  vocab_id      INT REFERENCES vocabularies(id),     -- từ được luyện, để ghi sổ tay
  order_index   SMALLINT NOT NULL,
  type          VARCHAR(20) NOT NULL CHECK (type IN
                ('listen_choose','choose_meaning','match','fill_blank',
                 'order_words','spell','choose_reply')),
  skill         VARCHAR(15) NOT NULL,
  prompt_vi     VARCHAR(255) NOT NULL,
  payload       JSONB NOT NULL,                      -- options, answer, pairs, tokens...
  review_status VARCHAR(10) NOT NULL DEFAULT 'draft'
                CHECK (review_status IN ('draft','approved'))
);

-- 4. TIẾN ĐỘ
CREATE TABLE vocab_progress (
  student_id     BIGINT NOT NULL REFERENCES student_profiles(id),
  vocab_id       INT    NOT NULL REFERENCES vocabularies(id),
  status         VARCHAR(10) NOT NULL DEFAULT 'learning'
                 CHECK (status IN ('learning','review','mastered')),
  box            SMALLINT NOT NULL DEFAULT 1 CHECK (box BETWEEN 1 AND 5),
  correct_count  INT NOT NULL DEFAULT 0,
  wrong_count    INT NOT NULL DEFAULT 0,
  next_review_at TIMESTAMPTZ,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, vocab_id)
);

CREATE TABLE exercise_attempts (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id  BIGINT NOT NULL REFERENCES student_profiles(id),
  exercise_id INT    NOT NULL REFERENCES exercises(id),
  is_correct  BOOLEAN NOT NULL,
  answer      JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE speaking_attempts (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id       BIGINT NOT NULL REFERENCES student_profiles(id),
  vocab_id         INT REFERENCES vocabularies(id),
  dialogue_line_id INT REFERENCES dialogue_lines(id),
  target_kind      VARCHAR(10) NOT NULL CHECK (target_kind IN ('word','example','dialogue')),
  mode             VARCHAR(10) NOT NULL CHECK (mode IN ('basic','ai')),
  recognized_text  VARCHAR(500),
  accuracy_score   SMALLINT CHECK (accuracy_score BETWEEN 0 AND 100), -- NULL nếu bé tự nghe lại
  ai_feedback_json JSONB,
  audio_record_url VARCHAR(500),                     -- chỉ có khi phụ huynh cho phép lưu
  audio_expires_at TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(vocab_id, dialogue_line_id) = 1),
  CHECK (audio_record_url IS NULL OR audio_expires_at IS NOT NULL)
);

CREATE TABLE study_logs (
  student_id       BIGINT NOT NULL REFERENCES student_profiles(id),
  study_date       DATE   NOT NULL,                  -- theo giờ Việt Nam
  duration_seconds INT NOT NULL DEFAULT 0,
  stars_gained     INT NOT NULL DEFAULT 0,
  PRIMARY KEY (student_id, study_date)
);

-- 5. SAO VÀ CỬA HÀNG
CREATE TABLE star_transactions (                     -- sổ cái: mọi lần cộng/trừ sao
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES student_profiles(id),
  amount     INT NOT NULL CHECK (amount <> 0),
  reason     VARCHAR(20) NOT NULL
             CHECK (reason IN ('exercise','speaking','lesson','streak','shop','adjust')),
  ref_key    VARCHAR(100) NOT NULL,                  -- vd: exercise:120:2026-12-30
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, ref_key)                       -- chống cộng sao hai lần
);

CREATE TABLE shop_items (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  slot          VARCHAR(20) NOT NULL,                -- head, eyes, side...
  icon_or_image VARCHAR(500) NOT NULL,
  star_cost     INT NOT NULL CHECK (star_cost > 0),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE student_inventory (
  student_id   BIGINT NOT NULL REFERENCES student_profiles(id),
  item_id      INT    NOT NULL REFERENCES shop_items(id),
  is_equipped  BOOLEAN NOT NULL DEFAULT FALSE,
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, item_id)
);

-- 6. CHỈ MỤC
CREATE INDEX ON student_profiles (parent_id);
CREATE INDEX ON vocabularies (unit_id, order_index);
CREATE INDEX ON exercises (unit_id, order_index);
CREATE INDEX ON vocab_progress (student_id, next_review_at);
CREATE INDEX ON exercise_attempts (student_id, created_at);
CREATE INDEX ON speaking_attempts (student_id, created_at);
CREATE INDEX ON speaking_attempts (audio_expires_at) WHERE audio_record_url IS NOT NULL;

-- 7. BỔ SUNG KHI XÂY DỰNG APP
ALTER TABLE student_profiles ADD COLUMN streak_rest_date DATE;         -- ngày nghỉ gần nhất được bỏ qua trong chuỗi
ALTER TABLE units ADD COLUMN extra_content JSONB NOT NULL DEFAULT '{}';  -- phát âm, vần điệu, hoạt động cùng bố mẹ

CREATE TABLE sessions (                              -- phiên đăng nhập, chỉ lưu mã băm
  token_hash     CHAR(64) PRIMARY KEY,
  account_id     BIGINT NOT NULL REFERENCES accounts(id),
  student_id     BIGINT REFERENCES student_profiles(id),
  parent_until   TIMESTAMPTZ,                        -- Góc Phụ huynh đang mở đến lúc nào
  expires_at     TIMESTAMPTZ NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON sessions (account_id);

CREATE TABLE login_fails (                           -- đếm lần nhập sai mật khẩu, mã PIN
  key_hash CHAR(64) PRIMARY KEY,
  n        INT NOT NULL,
  until    TIMESTAMPTZ NOT NULL
);

CREATE TABLE activity_rounds (                       -- mỗi lượt học; id do máy của bé tạo để gửi lại không bị tính hai lần
  id         UUID PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES student_profiles(id),
  unit_id    INT REFERENCES units(id),               -- NULL khi ôn từ khó
  kind       VARCHAR(20) NOT NULL,
  correct    SMALLINT NOT NULL DEFAULT 0,
  total      SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON activity_rounds (student_id, unit_id, kind);
ALTER TABLE shop_items ADD CONSTRAINT shop_items_name_key UNIQUE (name);
