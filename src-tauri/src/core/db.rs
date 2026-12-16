use std::path::Path;
use std::sync::Mutex;

use chrono::{DateTime, Duration, Utc};
use rusqlite::{params, Connection, OptionalExtension};
use uuid::Uuid;

use crate::error::AppError;
use crate::models::{AppSettings, AppSettingsPatch, NotePatch};

pub const TRASH_RETENTION_DAYS: i64 = 30;
const WELCOME_NOTE_ID: &str = "note-welcome";
const LEGACY_WELCOME_TITLE: &str = "Welcome to Kagoz / কাগজে স্বাগতম";
const WELCOME_TITLE: &str = "Welcome to Chirkut / চিরকুটে স্বাগতম";
const WELCOME_HTML: &str = r#"<p>Welcome to <strong>Chirkut</strong> — your local-first, AES-256-GCM encrypted sticky notes workspace.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><div><p>All notes are stored locally in SQLite (WAL mode)</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Click the <strong>Lock</strong> icon in the toolbar to protect any note with a password, Master Password, or Touch ID</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Click <strong>Sticky</strong> to float this note in its own native window on your desktop</p></div></li></ul><blockquote>বাংলা, ইংরেজি ও আরবি তিন ভাষাতেই লিখতে পারেন — <code>EN / বাং / عربي</code> বাটনে ক্লিক করে ভাষা পরিবর্তন করুন।</blockquote>"#;

#[derive(Debug, Clone)]
pub struct RawNoteRow {
    pub id: String,
    pub title: String,
    pub content_plain: String,
    pub content_cipher: Option<Vec<u8>>,
    pub content_nonce: Option<Vec<u8>>,
    pub is_encrypted: bool,
    pub wrapped_dek: Option<Vec<u8>>,
    pub dek_nonce: Option<Vec<u8>>,
    pub kdf_salt: Option<Vec<u8>>,
    pub color: String,
    pub font_family: String,
    pub font_size: String,
    pub lock_mode: String,
    pub password_hint: Option<String>,
    pub is_pinned: bool,
    pub created_at: String,
    pub updated_at: String,
    pub deleted_at: Option<String>,
}

pub struct Database {
    conn: Mutex<Connection>,
}

impl Database {
    pub fn open(path: &Path) -> Result<Self, AppError> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|e| AppError::Db(format!("Failed to create db directory: {e}")))?;
        }
        let conn = Connection::open(path)?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.init()?;
        Ok(db)
    }

    pub fn open_in_memory() -> Result<Self, AppError> {
        let conn = Connection::open_in_memory()?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.init()?;
        Ok(db)
    }

    fn init(&self) -> Result<(), AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;

        conn.execute_batch(
            r#"
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA busy_timeout = 5000;

            CREATE TABLE IF NOT EXISTS notes (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL DEFAULT '',
                content_plain TEXT NOT NULL DEFAULT '',
                content_cipher BLOB,
                content_nonce BLOB,
                is_encrypted INTEGER NOT NULL DEFAULT 0,
                wrapped_dek BLOB,
                dek_nonce BLOB,
                kdf_salt BLOB,
                color TEXT NOT NULL DEFAULT 'butter',
                font_family TEXT NOT NULL DEFAULT 'sans',
                font_size TEXT NOT NULL DEFAULT 'md',
                lock_mode TEXT NOT NULL DEFAULT 'none',
                password_hint TEXT,
                is_pinned INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                deleted_at TEXT
            );

            CREATE TABLE IF NOT EXISTS settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                last_selected_note_id TEXT,
                language TEXT NOT NULL DEFAULT 'en',
                theme TEXT NOT NULL DEFAULT 'light',
                default_color TEXT NOT NULL DEFAULT 'butter',
                default_font_family TEXT NOT NULL DEFAULT 'sans',
                default_font_size TEXT NOT NULL DEFAULT 'md'
            );

            CREATE TABLE IF NOT EXISTS app_meta (
                key TEXT PRIMARY KEY,
                value BLOB NOT NULL
            );
            "#,
        )?;

        // Migrate existing databases created before soft-delete Trash support
        let mut has_deleted_at = false;
        {
            let mut stmt = conn.prepare("PRAGMA table_info(notes)")?;
            let cols = stmt.query_map([], |row| row.get::<_, String>(1))?;
            for col in cols {
                if col? == "deleted_at" {
                    has_deleted_at = true;
                    break;
                }
            }
        }
        if !has_deleted_at {
            conn.execute("ALTER TABLE notes ADD COLUMN deleted_at TEXT", [])?;
        }
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_notes_deleted_at ON notes(deleted_at)",
            [],
        )?;

        conn.execute(
            r#"
            INSERT OR IGNORE INTO settings (
                id, last_selected_note_id, language, theme, default_color, default_font_family, default_font_size
            ) VALUES (1, NULL, 'en', 'light', 'butter', 'sans', 'md')
            "#,
            [],
        )?;

        let seeded: Option<Vec<u8>> = conn
            .query_row(
                "SELECT value FROM app_meta WHERE key = 'seeded_v1'",
                [],
                |row| row.get(0),
            )
            .optional()?;

        if seeded.is_none() {
            let count: i64 =
                conn.query_row("SELECT COUNT(*) FROM notes", [], |row| row.get(0))?;
            if count == 0 {
                let now = Utc::now().to_rfc3339();

                conn.execute(
                    r#"
                    INSERT INTO notes (
                        id, title, content_plain, is_encrypted, color, font_family, font_size,
                        lock_mode, is_pinned, created_at, updated_at
                    ) VALUES (?1, ?2, ?3, 0, 'butter', 'sans', 'md', 'none', 1, ?4, ?5)
                    "#,
                    params![
                        WELCOME_NOTE_ID,
                        WELCOME_TITLE,
                        WELCOME_HTML,
                        &now,
                        &now
                    ],
                )?;

                conn.execute(
                    "UPDATE settings SET last_selected_note_id = ?1 WHERE id = 1",
                    params![WELCOME_NOTE_ID],
                )?;
            }

            conn.execute(
                "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_v1', X'01')",
                [],
            )?;
        }

        let rebranded: Option<Vec<u8>> = conn
            .query_row(
                "SELECT value FROM app_meta WHERE key = 'rebrand_welcome_v1'",
                [],
                |row| row.get(0),
            )
            .optional()?;

        if rebranded.is_none() {
            conn.execute(
                "UPDATE notes SET title = ?1, content_plain = ?2 WHERE id = ?3 AND title = ?4 AND is_encrypted = 0",
                params![
                    WELCOME_TITLE,
                    WELCOME_HTML,
                    WELCOME_NOTE_ID,
                    LEGACY_WELCOME_TITLE
                ],
            )?;

            conn.execute(
                "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('rebrand_welcome_v1', X'01')",
                [],
            )?;
        }

        Ok(())
    }

    fn map_raw_note(row: &rusqlite::Row<'_>) -> Result<RawNoteRow, rusqlite::Error> {
        Ok(RawNoteRow {
            id: row.get(0)?,
            title: row.get(1)?,
            content_plain: row.get(2)?,
            content_cipher: row.get(3)?,
            content_nonce: row.get(4)?,
            is_encrypted: row.get::<_, i64>(5)? != 0,
            wrapped_dek: row.get(6)?,
            dek_nonce: row.get(7)?,
            kdf_salt: row.get(8)?,
            color: row.get(9)?,
            font_family: row.get(10)?,
            font_size: row.get(11)?,
            lock_mode: row.get(12)?,
            password_hint: row.get(13)?,
            is_pinned: row.get::<_, i64>(14)? != 0,
            created_at: row.get(15)?,
            updated_at: row.get(16)?,
            deleted_at: row.get(17)?,
        })
    }

    pub fn list_raw_notes(&self) -> Result<Vec<RawNoteRow>, AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;

        let mut stmt = conn.prepare(
            r#"
            SELECT
                id, title, content_plain, content_cipher, content_nonce, is_encrypted,
                wrapped_dek, dek_nonce, kdf_salt, color, font_family, font_size,
                lock_mode, password_hint, is_pinned, created_at, updated_at, deleted_at
            FROM notes
            WHERE deleted_at IS NULL
            ORDER BY is_pinned DESC, updated_at DESC
            "#,
        )?;

        let rows = stmt.query_map([], Self::map_raw_note)?;
        let mut notes = Vec::new();
        for row in rows {
            notes.push(row?);
        }
        Ok(notes)
    }

    pub fn list_trashed_raw_notes(&self) -> Result<Vec<RawNoteRow>, AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;

        let mut stmt = conn.prepare(
            r#"
            SELECT
                id, title, content_plain, content_cipher, content_nonce, is_encrypted,
                wrapped_dek, dek_nonce, kdf_salt, color, font_family, font_size,
                lock_mode, password_hint, is_pinned, created_at, updated_at, deleted_at
            FROM notes
            WHERE deleted_at IS NOT NULL
            ORDER BY deleted_at DESC
            "#,
        )?;

        let rows = stmt.query_map([], Self::map_raw_note)?;
        let mut notes = Vec::new();
        for row in rows {
            notes.push(row?);
        }
        Ok(notes)
    }

    pub fn list_all_raw_notes(&self) -> Result<Vec<RawNoteRow>, AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;

        let mut stmt = conn.prepare(
            r#"
            SELECT
                id, title, content_plain, content_cipher, content_nonce, is_encrypted,
                wrapped_dek, dek_nonce, kdf_salt, color, font_family, font_size,
                lock_mode, password_hint, is_pinned, created_at, updated_at, deleted_at
            FROM notes
            ORDER BY is_pinned DESC, updated_at DESC
            "#,
        )?;

        let rows = stmt.query_map([], Self::map_raw_note)?;
        let mut notes = Vec::new();
        for row in rows {
            notes.push(row?);
        }
        Ok(notes)
    }

    pub fn get_raw_note(&self, id: &str) -> Result<RawNoteRow, AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;

        conn.query_row(
            r#"
            SELECT
                id, title, content_plain, content_cipher, content_nonce, is_encrypted,
                wrapped_dek, dek_nonce, kdf_salt, color, font_family, font_size,
                lock_mode, password_hint, is_pinned, created_at, updated_at, deleted_at
            FROM notes
            WHERE id = ?1
            "#,
            params![id],
            Self::map_raw_note,
        )
        .optional()?
        .ok_or_else(|| AppError::NotFound(format!("Note {id}")))
    }

    pub fn insert_plain_note(
        &self,
        title: &str,
        content: &str,
        color: &str,
        font_family: &str,
        font_size: &str,
        is_pinned: bool,
    ) -> Result<RawNoteRow, AppError> {
        let id = format!("note-{}", &Uuid::new_v4().to_string()[..8]);
        let now = Utc::now().to_rfc3339();
        {
            let conn = self
                .conn
                .lock()
                .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
            conn.execute(
                r#"
                INSERT INTO notes (
                    id, title, content_plain, is_encrypted, color, font_family, font_size,
                    lock_mode, is_pinned, created_at, updated_at
                ) VALUES (?1, ?2, ?3, 0, ?4, ?5, ?6, 'none', ?7, ?8, ?9)
                "#,
                params![
                    &id,
                    title,
                    content,
                    color,
                    font_family,
                    font_size,
                    if is_pinned { 1 } else { 0 },
                    &now,
                    &now
                ],
            )?;
        }
        self.get_raw_note(&id)
    }

    pub fn update_note_plain_and_meta(&self, id: &str, patch: &NotePatch) -> Result<RawNoteRow, AppError> {
        let existing = self.get_raw_note(id)?;
        let now = Utc::now().to_rfc3339();
        let next_title = patch.title.as_deref().unwrap_or(&existing.title);
        let next_content = patch.content.as_deref().unwrap_or(&existing.content_plain);
        let next_color = patch.color.as_deref().unwrap_or(&existing.color);
        let next_font = patch.font_family.as_deref().unwrap_or(&existing.font_family);
        let next_size = patch.font_size.as_deref().unwrap_or(&existing.font_size);
        let next_pinned = patch.is_pinned.unwrap_or(existing.is_pinned);

        {
            let conn = self
                .conn
                .lock()
                .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
            conn.execute(
                r#"
                UPDATE notes
                SET title = ?2,
                    content_plain = ?3,
                    color = ?4,
                    font_family = ?5,
                    font_size = ?6,
                    is_pinned = ?7,
                    updated_at = ?8
                WHERE id = ?1
                "#,
                params![
                    id,
                    next_title,
                    next_content,
                    next_color,
                    next_font,
                    next_size,
                    if next_pinned { 1 } else { 0 },
                    &now
                ],
            )?;
        }
        self.get_raw_note(id)
    }

    pub fn update_note_encrypted_and_meta(
        &self,
        id: &str,
        patch: &NotePatch,
        cipher_and_nonce: Option<(Vec<u8>, [u8; 12])>,
    ) -> Result<RawNoteRow, AppError> {
        let existing = self.get_raw_note(id)?;
        let now = Utc::now().to_rfc3339();
        let next_title = patch.title.as_deref().unwrap_or(&existing.title);
        let next_color = patch.color.as_deref().unwrap_or(&existing.color);
        let next_font = patch.font_family.as_deref().unwrap_or(&existing.font_family);
        let next_size = patch.font_size.as_deref().unwrap_or(&existing.font_size);
        let next_pinned = patch.is_pinned.unwrap_or(existing.is_pinned);

        {
            let conn = self
                .conn
                .lock()
                .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;

            if let Some((cipher, nonce)) = cipher_and_nonce {
                conn.execute(
                    r#"
                    UPDATE notes
                    SET title = ?2,
                        content_plain = '',
                        content_cipher = ?3,
                        content_nonce = ?4,
                        color = ?5,
                        font_family = ?6,
                        font_size = ?7,
                        is_pinned = ?8,
                        updated_at = ?9
                    WHERE id = ?1
                    "#,
                    params![
                        id,
                        next_title,
                        cipher,
                        nonce.to_vec(),
                        next_color,
                        next_font,
                        next_size,
                        if next_pinned { 1 } else { 0 },
                        &now
                    ],
                )?;
            } else {
                conn.execute(
                    r#"
                    UPDATE notes
                    SET title = ?2,
                        color = ?3,
                        font_family = ?4,
                        font_size = ?5,
                        is_pinned = ?6,
                        updated_at = ?7
                    WHERE id = ?1
                    "#,
                    params![
                        id,
                        next_title,
                        next_color,
                        next_font,
                        next_size,
                        if next_pinned { 1 } else { 0 },
                        &now
                    ],
                )?;
            }
        }
        self.get_raw_note(id)
    }

    pub fn set_note_unlocked_storage(&self, id: &str, plain_content: &str) -> Result<RawNoteRow, AppError> {
        let now = Utc::now().to_rfc3339();
        {
            let conn = self
                .conn
                .lock()
                .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
            let changed = conn.execute(
                r#"
                UPDATE notes
                SET content_plain = ?2,
                    content_cipher = NULL,
                    content_nonce = NULL,
                    is_encrypted = 0,
                    wrapped_dek = NULL,
                    dek_nonce = NULL,
                    kdf_salt = NULL,
                    lock_mode = 'none',
                    password_hint = NULL,
                    updated_at = ?3
                WHERE id = ?1
                "#,
                params![id, plain_content, &now],
            )?;
            if changed == 0 {
                return Err(AppError::NotFound(format!("Note {id}")));
            }
        }
        self.get_raw_note(id)
    }

    #[allow(clippy::too_many_arguments)]
    pub fn set_note_encrypted_storage(
        &self,
        id: &str,
        lock_mode: &str,
        content_cipher: &[u8],
        content_nonce: &[u8],
        wrapped_dek: Option<&[u8]>,
        dek_nonce: Option<&[u8]>,
        kdf_salt: Option<&[u8]>,
        password_hint: Option<&str>,
    ) -> Result<RawNoteRow, AppError> {
        let now = Utc::now().to_rfc3339();
        {
            let conn = self
                .conn
                .lock()
                .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
            let changed = conn.execute(
                r#"
                UPDATE notes
                SET content_plain = '',
                    content_cipher = ?2,
                    content_nonce = ?3,
                    is_encrypted = 1,
                    wrapped_dek = ?4,
                    dek_nonce = ?5,
                    kdf_salt = ?6,
                    lock_mode = ?7,
                    password_hint = ?8,
                    updated_at = ?9
                WHERE id = ?1
                "#,
                params![
                    id,
                    content_cipher,
                    content_nonce,
                    wrapped_dek,
                    dek_nonce,
                    kdf_salt,
                    lock_mode,
                    password_hint,
                    &now
                ],
            )?;
            if changed == 0 {
                return Err(AppError::NotFound(format!("Note {id}")));
            }
        }
        self.get_raw_note(id)
    }

    pub fn soft_delete_note(&self, id: &str) -> Result<(), AppError> {
        let now = Utc::now().to_rfc3339();
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
        let changed = conn.execute(
            "UPDATE notes SET deleted_at = ?2 WHERE id = ?1 AND deleted_at IS NULL",
            params![id, &now],
        )?;
        if changed == 0 {
            return Err(AppError::NotFound(format!("Note {id}")));
        }
        Ok(())
    }

    pub fn restore_note(&self, id: &str) -> Result<RawNoteRow, AppError> {
        let now = Utc::now().to_rfc3339();
        {
            let conn = self
                .conn
                .lock()
                .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
            let changed = conn.execute(
                "UPDATE notes SET deleted_at = NULL, updated_at = ?2 WHERE id = ?1 AND deleted_at IS NOT NULL",
                params![id, &now],
            )?;
            if changed == 0 {
                return Err(AppError::NotFound(format!("Trashed note {id}")));
            }
        }
        self.get_raw_note(id)
    }

    pub fn delete_note(&self, id: &str) -> Result<(), AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
        let changed = conn.execute("DELETE FROM notes WHERE id = ?1", params![id])?;
        if changed == 0 {
            return Err(AppError::NotFound(format!("Note {id}")));
        }
        Ok(())
    }

    /// Empties unlocked trashed notes only so password/biometric-protected notes
    /// cannot bypass per-note verification. Returns `(deleted_count, skipped_locked_count)`.
    pub fn empty_unlocked_trash(&self) -> Result<(usize, usize), AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
        let skipped_locked: usize = conn.query_row(
            "SELECT COUNT(*) FROM notes WHERE deleted_at IS NOT NULL AND is_encrypted != 0",
            [],
            |row| row.get::<_, i64>(0),
        )? as usize;
        let deleted = conn.execute(
            "DELETE FROM notes WHERE deleted_at IS NOT NULL AND is_encrypted = 0",
            [],
        )?;
        Ok((deleted, skipped_locked))
    }

    /// Permanently removes trashed notes whose `deleted_at` is older than `retention_days`.
    /// Returns `(id, lock_mode)` pairs so callers can clean up OS keyring entries and DEK caches.
    pub fn purge_expired_trash(&self, retention_days: i64) -> Result<Vec<(String, String)>, AppError> {
        let cutoff = Utc::now() - Duration::days(retention_days);
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;

        let mut stmt = conn.prepare(
            "SELECT id, lock_mode, deleted_at FROM notes WHERE deleted_at IS NOT NULL",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
            ))
        })?;

        let mut expired = Vec::new();
        for row in rows {
            let (id, lock_mode, deleted_at_str) = row?;
            if let Ok(parsed) = DateTime::parse_from_rfc3339(&deleted_at_str) {
                if parsed.with_timezone(&Utc) <= cutoff {
                    expired.push((id, lock_mode));
                }
            }
        }
        drop(stmt);

        for (id, _) in &expired {
            conn.execute("DELETE FROM notes WHERE id = ?1", params![id])?;
        }
        Ok(expired)
    }

    pub fn get_settings(&self) -> Result<AppSettings, AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
        conn.query_row(
            r#"
            SELECT
                last_selected_note_id, language, theme,
                default_color, default_font_family, default_font_size
            FROM settings
            WHERE id = 1
            "#,
            [],
            |row| {
                Ok(AppSettings {
                    last_selected_note_id: row.get(0)?,
                    language: row.get(1)?,
                    theme: row.get(2)?,
                    default_color: row.get(3)?,
                    default_font_family: row.get(4)?,
                    default_font_size: row.get(5)?,
                })
            },
        )
        .map_err(AppError::from)
    }

    pub fn update_settings(&self, patch: &AppSettingsPatch) -> Result<AppSettings, AppError> {
        let current = self.get_settings()?;
        let next_last_selected = match &patch.last_selected_note_id {
            Some(opt) => opt.clone(),
            None => current.last_selected_note_id,
        };
        let next_language = patch.language.as_deref().unwrap_or(&current.language);
        let next_theme = patch.theme.as_deref().unwrap_or(&current.theme);
        let next_color = patch
            .default_color
            .as_deref()
            .unwrap_or(&current.default_color);
        let next_font = patch
            .default_font_family
            .as_deref()
            .unwrap_or(&current.default_font_family);
        let next_size = patch
            .default_font_size
            .as_deref()
            .unwrap_or(&current.default_font_size);

        {
            let conn = self
                .conn
                .lock()
                .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
            conn.execute(
                r#"
                UPDATE settings
                SET last_selected_note_id = ?1,
                    language = ?2,
                    theme = ?3,
                    default_color = ?4,
                    default_font_family = ?5,
                    default_font_size = ?6
                WHERE id = 1
                "#,
                params![
                    next_last_selected,
                    next_language,
                    next_theme,
                    next_color,
                    next_font,
                    next_size
                ],
            )?;
        }
        self.get_settings()
    }

    pub fn get_meta(&self, key: &str) -> Result<Option<Vec<u8>>, AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
        conn.query_row(
            "SELECT value FROM app_meta WHERE key = ?1",
            params![key],
            |row| row.get(0),
        )
        .optional()
        .map_err(AppError::from)
    }

    pub fn set_meta(&self, key: &str, value: &[u8]) -> Result<(), AppError> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::Db("DB mutex poisoned".to_string()))?;
        conn.execute(
            "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?1, ?2)",
            params![key, value],
        )?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::crypto::{decrypt_bytes, encrypt_bytes, generate_dek};

    #[test]
    fn crud_and_pin_ordering_work() {
        let db = Database::open_in_memory().expect("open db");
        let n1 = db
            .insert_plain_note("First", "<p>One</p>", "butter", "sans", "md", false)
            .expect("insert 1");
        let n2 = db
            .insert_plain_note("Pinned", "<p>Two</p>", "sage", "serif", "lg", true)
            .expect("insert 2");

        let list = db.list_raw_notes().expect("list");
        // Welcome note (pinned) + Pinned note + First note
        assert!(list.len() >= 3);
        let first_unpinned_idx = list.iter().position(|n| n.id == n1.id).unwrap();
        let pinned_idx = list.iter().position(|n| n.id == n2.id).unwrap();
        assert!(pinned_idx < first_unpinned_idx);

        db.update_note_plain_and_meta(
            &n1.id,
            &NotePatch {
                title: Some("First Edited".to_string()),
                ..Default::default()
            },
        )
        .expect("update");
        let fetched = db.get_raw_note(&n1.id).expect("get");
        assert_eq!(fetched.title, "First Edited");

        db.delete_note(&n1.id).expect("delete");
        assert!(db.get_raw_note(&n1.id).is_err());
    }

    #[test]
    fn encrypted_storage_clears_plaintext() {
        let db = Database::open_in_memory().expect("open db");
        let n = db
            .insert_plain_note("Secret", "<p>Top secret</p>", "mist", "mono", "sm", false)
            .expect("insert");

        let dek = generate_dek();
        let (cipher, nonce) = encrypt_bytes(&dek, b"<p>Top secret</p>").expect("enc");
        let salt = [7u8; 16];
        let wrapped = vec![1, 2, 3, 4];
        let dek_nonce = [9u8; 12];

        let locked = db
            .set_note_encrypted_storage(
                &n.id,
                "note_password",
                &cipher,
                &nonce,
                Some(&wrapped),
                Some(&dek_nonce),
                Some(&salt),
                Some("hint"),
            )
            .expect("lock");

        assert!(locked.is_encrypted);
        assert_eq!(locked.content_plain, "");
        let stored_cipher = locked.content_cipher.unwrap();
        let stored_nonce: [u8; 12] = locked.content_nonce.unwrap().try_into().unwrap();
        let plain = decrypt_bytes(&dek, &stored_nonce, &stored_cipher).expect("dec");
        assert_eq!(String::from_utf8(plain).unwrap(), "<p>Top secret</p>");
    }

    #[test]
    fn settings_round_trip_and_clear_selected() {
        let db = Database::open_in_memory().expect("open db");
        let updated = db
            .update_settings(&AppSettingsPatch {
                language: Some("bn".to_string()),
                theme: Some("dark".to_string()),
                last_selected_note_id: Some(None),
                ..Default::default()
            })
            .expect("update settings");

        assert_eq!(updated.language, "bn");
        assert_eq!(updated.theme, "dark");
        assert_eq!(updated.last_selected_note_id, None);
    }

    #[test]
    fn soft_delete_restore_and_permanent_delete_work() {
        let db = Database::open_in_memory().expect("open db");
        let n = db
            .insert_plain_note("Temp", "<p>Body</p>", "butter", "sans", "md", false)
            .expect("insert");

        db.soft_delete_note(&n.id).expect("soft delete");
        assert!(!db.list_raw_notes().expect("list active").iter().any(|r| r.id == n.id));
        let trashed = db.list_trashed_raw_notes().expect("list trashed");
        assert_eq!(trashed.len(), 1);
        assert!(trashed[0].deleted_at.is_some());

        let restored = db.restore_note(&n.id).expect("restore");
        assert!(restored.deleted_at.is_none());
        assert!(db.list_raw_notes().expect("list active").iter().any(|r| r.id == n.id));
        assert!(db.list_trashed_raw_notes().expect("list trashed").is_empty());

        db.soft_delete_note(&n.id).expect("soft delete again");
        db.delete_note(&n.id).expect("permanent delete");
        assert!(db.get_raw_note(&n.id).is_err());
    }

    #[test]
    fn purge_expired_trash_only_removes_notes_older_than_30_days() {
        let db = Database::open_in_memory().expect("open db");
        let old_note = db
            .insert_plain_note("Old", "<p>31d</p>", "butter", "sans", "md", false)
            .expect("insert old");
        let recent_note = db
            .insert_plain_note("Recent", "<p>5d</p>", "sage", "sans", "md", false)
            .expect("insert recent");

        let old_ts = (Utc::now() - Duration::days(31)).to_rfc3339();
        let recent_ts = (Utc::now() - Duration::days(5)).to_rfc3339();
        {
            let conn = db.conn.lock().unwrap();
            conn.execute(
                "UPDATE notes SET deleted_at = ?2 WHERE id = ?1",
                params![&old_note.id, &old_ts],
            )
            .unwrap();
            conn.execute(
                "UPDATE notes SET deleted_at = ?2 WHERE id = ?1",
                params![&recent_note.id, &recent_ts],
            )
            .unwrap();
        }

        let purged = db
            .purge_expired_trash(TRASH_RETENTION_DAYS)
            .expect("purge expired");
        assert_eq!(purged.len(), 1);
        assert_eq!(purged[0].0, old_note.id);
        assert!(db.get_raw_note(&old_note.id).is_err());
        assert!(db.get_raw_note(&recent_note.id).is_ok());
    }

    #[test]
    fn empty_unlocked_trash_preserves_encrypted_notes() {
        let db = Database::open_in_memory().expect("open db");
        let plain_note = db
            .insert_plain_note("Plain", "<p>Open</p>", "butter", "sans", "md", false)
            .expect("insert plain");
        let locked_note = db
            .insert_plain_note("Locked", "<p>Secret</p>", "mist", "sans", "md", false)
            .expect("insert locked");

        let dek = generate_dek();
        let (cipher, nonce) = encrypt_bytes(&dek, b"<p>Secret</p>").expect("enc");
        let salt = [3u8; 16];
        let wrapped = vec![9, 8, 7];
        let dek_nonce = [4u8; 12];
        db.set_note_encrypted_storage(
            &locked_note.id,
            "note_password",
            &cipher,
            &nonce,
            Some(&wrapped),
            Some(&dek_nonce),
            Some(&salt),
            None,
        )
        .expect("lock");

        db.soft_delete_note(&plain_note.id).expect("trash plain");
        db.soft_delete_note(&locked_note.id).expect("trash locked");

        let (deleted_count, skipped_locked) = db.empty_unlocked_trash().expect("empty trash");
        assert_eq!(deleted_count, 1);
        assert_eq!(skipped_locked, 1);
        assert!(db.get_raw_note(&plain_note.id).is_err());
        assert!(db.get_raw_note(&locked_note.id).is_ok());
    }

    #[test]
    fn migrates_legacy_kagoz_welcome_note() {
        let dir = std::env::temp_dir().join(format!("chirkut-test-{}", Uuid::new_v4()));
        let db_path = dir.join("kagoz.db");

        {
            let db = Database::open(&db_path).expect("open db");
            let conn = db.conn.lock().unwrap();
            conn.execute(
                "UPDATE notes SET title = ?1, content_plain = '<p>Old Kagoz body</p>' WHERE id = ?2",
                params![LEGACY_WELCOME_TITLE, WELCOME_NOTE_ID],
            )
            .unwrap();
            conn.execute("DELETE FROM app_meta WHERE key = 'rebrand_welcome_v1'", [])
                .unwrap();
        }

        let reopened = Database::open(&db_path).expect("reopen db");
        let note = reopened.get_raw_note(WELCOME_NOTE_ID).expect("welcome note");
        assert_eq!(note.title, WELCOME_TITLE);
        assert!(note.content_plain.contains("Chirkut"));
        assert!(!note.title.contains("Kagoz"));

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn preserves_user_edited_welcome_note() {
        let dir = std::env::temp_dir().join(format!("chirkut-test-{}", Uuid::new_v4()));
        let db_path = dir.join("kagoz.db");
        let custom_title = "My Personal Scratchpad";
        let custom_body = "<p>Keep my notes safe</p>";

        {
            let db = Database::open(&db_path).expect("open db");
            let conn = db.conn.lock().unwrap();
            conn.execute(
                "UPDATE notes SET title = ?1, content_plain = ?2 WHERE id = ?3",
                params![custom_title, custom_body, WELCOME_NOTE_ID],
            )
            .unwrap();
            conn.execute("DELETE FROM app_meta WHERE key = 'rebrand_welcome_v1'", [])
                .unwrap();
        }

        let reopened = Database::open(&db_path).expect("reopen db");
        let note = reopened.get_raw_note(WELCOME_NOTE_ID).expect("welcome note");
        assert_eq!(note.title, custom_title);
        assert_eq!(note.content_plain, custom_body);

        let _ = std::fs::remove_dir_all(&dir);
    }
}
