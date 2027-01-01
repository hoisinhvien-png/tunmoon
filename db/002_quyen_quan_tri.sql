-- Quyền quản trị và giáo viên. Chỉ thêm cột và bảng, không đổi hay xóa dữ liệu cũ.
ALTER TABLE accounts ADD COLUMN locked_at TIMESTAMPTZ;                 -- quản trị khóa tài khoản
ALTER TABLE accounts ADD COLUMN last_login_at TIMESTAMPTZ;

ALTER TABLE units ADD COLUMN access_mode VARCHAR(10) NOT NULL DEFAULT 'auto'
  CHECK (access_mode IN ('auto','locked','account','all'));            -- quản trị khóa hoặc mở riêng từng bài
ALTER TABLE units ADD COLUMN content_version INT NOT NULL DEFAULT 0;   -- tăng mỗi lần sửa, tránh hai người ghi đè nhau
ALTER TABLE units ADD COLUMN edited_at TIMESTAMPTZ;                    -- có giá trị: bài đã sửa trên web, tệp data/ không ghi đè
ALTER TABLE units ADD COLUMN edited_by BIGINT REFERENCES accounts(id) ON DELETE SET NULL;
ALTER TABLE units ADD COLUMN returned_at TIMESTAMPTZ;
ALTER TABLE units ADD COLUMN returned_by BIGINT REFERENCES accounts(id) ON DELETE SET NULL;
ALTER TABLE units ADD COLUMN review_note TEXT;

CREATE TABLE app_settings (                          -- cấu hình do quản trị chỉnh trên web
  key        VARCHAR(40) PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_by BIGINT REFERENCES accounts(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE traffic_daily (                         -- lượt truy cập cộng dồn, không gắn với người dùng
  day      DATE NOT NULL,                            -- theo giờ Việt Nam
  audience VARCHAR(10) NOT NULL CHECK (audience IN ('guest','account')),
  page     VARCHAR(30) NOT NULL,
  views    INT NOT NULL DEFAULT 0,
  visitors INT NOT NULL DEFAULT 0,                   -- số máy lần đầu vào trong ngày
  PRIMARY KEY (day, audience, page)
);
CREATE TABLE traffic_salt (day DATE PRIMARY KEY, salt VARCHAR(64) NOT NULL);
CREATE TABLE traffic_seen (                          -- mã băm chỉ dùng trong ngày để không đếm trùng máy, qua ngày thì xóa
  day  DATE NOT NULL,
  hash CHAR(64) NOT NULL,
  PRIMARY KEY (day, hash)
);
