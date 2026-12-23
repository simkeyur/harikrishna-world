(function (global) {
  const USER_IDB_NAME = 'shikshapatri-user-db';
  const USER_IDB_STORE = 'files';
  const USER_IDB_KEY = 'user.sqlite';

  const USER_SCHEMA = `
    CREATE TABLE IF NOT EXISTS user_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS quiz_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      stars_earned INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS quiz_responses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER,
      quiz_id INTEGER,
      shloka_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      selected_option_id INTEGER,
      is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
      answered_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_user_sessions_quiz ON quiz_sessions(quiz_id);
    CREATE INDEX IF NOT EXISTS idx_user_responses_shloka ON quiz_responses(shloka_id);
    CREATE INDEX IF NOT EXISTS idx_user_responses_question ON quiz_responses(question_id);
  `;

  let SQL = null;
  let contentDb = null;
  let userDb = null;
  let readyPromise = null;

  function queryAll(db, sql, params) {
    const stmt = db.prepare(sql);
    const rows = [];
    try {
      if (params) stmt.bind(params);
      while (stmt.step()) rows.push(stmt.getAsObject());
    } finally {
      stmt.free();
    }
    return rows;
  }

  function migrateUserSchema(db) {
    db.run(USER_SCHEMA);
    // Safely upgrade older user.sqlite databases that lacked session_id / quiz_id columns
    const cols = new Set(queryAll(db, 'PRAGMA table_info(quiz_responses)').map(r => r.name));
    if (!cols.has('session_id')) db.run('ALTER TABLE quiz_responses ADD COLUMN session_id INTEGER');
    if (!cols.has('quiz_id')) db.run('ALTER TABLE quiz_responses ADD COLUMN quiz_id INTEGER');
    db.run('CREATE INDEX IF NOT EXISTS idx_user_responses_session ON quiz_responses(session_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_user_responses_quiz ON quiz_responses(quiz_id)');
  }

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(USER_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(USER_IDB_STORE)) {
          req.result.createObjectStore(USER_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function readUserDbBytes() {
    try {
      const idb = await openIdb();
      return await new Promise((resolve, reject) => {
        const tx = idb.transaction(USER_IDB_STORE, 'readonly');
        const req = tx.objectStore(USER_IDB_STORE).get(USER_IDB_KEY);
        req.onsuccess = () => resolve(req.result ? new Uint8Array(req.result) : null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  async function saveUserDb(silent = false) {
    if (!userDb) return;
    try {
      const bytes = userDb.export();
      const idb = await openIdb();
      await new Promise((resolve, reject) => {
        const tx = idb.transaction(USER_IDB_STORE, 'readwrite');
        tx.objectStore(USER_IDB_STORE).put(bytes, USER_IDB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      if (!silent) global.dispatchEvent(new CustomEvent('sp-quiz-saved'));
    } catch (err) {
      console.warn('Could not persist quiz DB locally:', err);
    }
  }

  function ready() {
    if (readyPromise) return readyPromise;
    readyPromise = (async () => {
      SQL = await initSqlJs({ locateFile: f => 'lib/' + f });
      const res = await fetch('shikshapatri.db');
      if (!res.ok) throw new Error('Failed to load shikshapatri.db (' + res.status + ')');
      contentDb = new SQL.Database(new Uint8Array(await res.arrayBuffer()));

      const savedBytes = await readUserDbBytes();
      userDb = savedBytes ? new SQL.Database(savedBytes) : new SQL.Database();
      migrateUserSchema(userDb);
      if (!savedBytes) {
        userDb.run("INSERT OR IGNORE INTO user_meta (key, value) VALUES ('schema_version', '2')");
        await saveUserDb(true);
      }
      return api;
    })();
    return readyPromise;
  }

  function starsForScore(correct, total) {
    if (!total || correct <= 0) return 0;
    const pct = correct / total;
    if (pct >= 0.8) return 3;
    if (pct >= 0.5) return 2;
    return 1;
  }

  const api = {
    ready,
    starsForScore,
    getTopics() {
      return queryAll(
        contentDb,
        `SELECT id, start_shloka, end_shloka, title_en, title_gu, color, default_prompt_en, default_prompt_gu
         FROM topics ORDER BY id ASC`
      );
    },
    getShlokas() {
      return queryAll(
        contentDb,
        `SELECT id, topic_id, kids_en, kids_gu, sanskrit, orig_en, orig_gu,
                alt_en, alt_gu, prompt_en, prompt_gu, is_adult_rule, image_path
         FROM shlokas ORDER BY id ASC`
      );
    },
    getShloka(id) {
      const rows = queryAll(
        contentDb,
        `SELECT id, topic_id, kids_en, kids_gu, sanskrit, orig_en, orig_gu,
                alt_en, alt_gu, prompt_en, prompt_gu, is_adult_rule, image_path
         FROM shlokas WHERE id = ?`,
        [id]
      );
      return rows[0] || null;
    },
    getQuizzes() {
      return queryAll(
        contentDb,
        `SELECT q.id, q.sort_order, q.topic_id, q.start_shloka, q.end_shloka,
                q.title_en, q.title_gu, q.desc_en, q.desc_gu, q.color,
                COUNT(qq.id) AS question_count
         FROM quizzes q
         LEFT JOIN quiz_questions qq ON qq.quiz_id = q.id AND qq.is_active = 1
         GROUP BY q.id
         ORDER BY q.sort_order ASC`
      );
    },
    getQuizQuestions(quizId) {
      const questions = queryAll(
        contentDb,
        `SELECT id, quiz_id, shloka_id, question_en, question_gu,
                explanation_en, explanation_gu, difficulty
         FROM quiz_questions
         WHERE quiz_id = ? AND is_active = 1
         ORDER BY id ASC`,
        [quizId]
      );
      return questions.map(q => ({
        ...q,
        options: queryAll(
          contentDb,
          `SELECT id, sort_order, text_en, text_gu, is_correct
           FROM quiz_options WHERE question_id = ? ORDER BY sort_order ASC`,
          [q.id]
        )
      }));
    },
    getQuizForShloka(shlokaId) {
      const questions = queryAll(
        contentDb,
        `SELECT id, quiz_id, shloka_id, question_en, question_gu,
                explanation_en, explanation_gu, difficulty
         FROM quiz_questions WHERE shloka_id = ? AND is_active = 1 ORDER BY id ASC`,
        [shlokaId]
      );
      return questions.map(q => ({
        ...q,
        options: queryAll(
          contentDb,
          `SELECT id, sort_order, text_en, text_gu, is_correct
           FROM quiz_options WHERE question_id = ? ORDER BY sort_order ASC`,
          [q.id]
        )
      }));
    },
    async startQuizSession(quizId, totalQuestions) {
      await ready();
      // Existing databases require a non-null timestamp. Leave it empty until completion.
      userDb.run(
        `INSERT INTO quiz_sessions (quiz_id, total_questions, correct_count, stars_earned, completed_at)
         VALUES (?, ?, 0, 0, '')`,
        [quizId, totalQuestions]
      );
      const id = userDb.exec('SELECT last_insert_rowid()')[0].values[0][0];
      await saveUserDb();
      return id;
    },
    async recordQuizResponse({ sessionId = null, quizId = null, shlokaId, questionId, selectedOptionId = null, isCorrect }) {
      await ready();
      userDb.run(
        `INSERT INTO quiz_responses (session_id, quiz_id, shloka_id, question_id, selected_option_id, is_correct)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [sessionId, quizId, shlokaId, questionId, selectedOptionId, isCorrect ? 1 : 0]
      );
      await saveUserDb();
    },
    async completeQuizSession(sessionId, correctCount, totalQuestions) {
      await ready();
      const stars = starsForScore(correctCount, totalQuestions);
      userDb.run(
        `UPDATE quiz_sessions
         SET correct_count = ?, total_questions = ?, stars_earned = ?, completed_at = datetime('now')
         WHERE id = ?`,
        [correctCount, totalQuestions, stars, sessionId]
      );
      await saveUserDb();
      return stars;
    },
    getQuizProgress() {
      const sessions = queryAll(
        userDb,
        `SELECT id, quiz_id, total_questions, correct_count, stars_earned, completed_at
         FROM quiz_sessions
         WHERE completed_at <> ''
         ORDER BY id DESC`
      );
      const byQuiz = {};
      for (const s of sessions) {
        const cur = byQuiz[s.quiz_id] || {
          attempts: 0,
          bestCorrect: 0,
          bestTotal: s.total_questions,
          bestPct: 0,
          bestStars: 0,
          lastPct: Math.round((s.correct_count / Math.max(1, s.total_questions)) * 100),
          lastAt: s.completed_at
        };
        cur.attempts += 1;
        const pct = Math.round((s.correct_count / Math.max(1, s.total_questions)) * 100);
        if (pct > cur.bestPct || (pct === cur.bestPct && s.correct_count > cur.bestCorrect)) {
          cur.bestPct = pct;
          cur.bestCorrect = s.correct_count;
          cur.bestTotal = s.total_questions;
        }
        if (s.stars_earned > cur.bestStars) cur.bestStars = s.stars_earned;
        byQuiz[s.quiz_id] = cur;
      }
      const responseStats = queryAll(
        userDb,
        `SELECT COUNT(*) AS total_answered,
                SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS total_correct
         FROM quiz_responses`
      )[0] || { total_answered: 0, total_correct: 0 };
      const totalAnswered = responseStats.total_answered || 0;
      const totalCorrect = responseStats.total_correct || 0;
      const totalStars = Object.values(byQuiz).reduce((sum, q) => sum + q.bestStars, 0);
      const completedCount = Object.keys(byQuiz).length;
      return {
        byQuiz,
        totalStars,
        completedCount,
        totalAnswered,
        totalCorrect,
        accuracy: totalAnswered ? Math.round((totalCorrect / totalAnswered) * 100) : 0,
        recentSessions: sessions.slice(0, 6)
      };
    },
    getQuizResponses(shlokaId) {
      if (shlokaId != null) {
        return queryAll(
          userDb,
          `SELECT id, session_id, quiz_id, shloka_id, question_id, selected_option_id, is_correct, answered_at
           FROM quiz_responses WHERE shloka_id = ? ORDER BY id DESC`,
          [shlokaId]
        );
      }
      return queryAll(
        userDb,
        `SELECT id, session_id, quiz_id, shloka_id, question_id, selected_option_id, is_correct, answered_at
         FROM quiz_responses ORDER BY id DESC`
      );
    },
    getEarnedStars() {
      const rows = queryAll(
        userDb,
        `SELECT DISTINCT shloka_id FROM quiz_responses WHERE is_correct = 1`
      );
      return new Set(rows.map(r => r.shloka_id));
    },
    exportUserDb() {
      return userDb ? userDb.export() : null;
    },
    async exportQuizData() {
      await ready();
      const sessions = queryAll(
        userDb,
        `SELECT quiz_id, total_questions, correct_count, stars_earned, completed_at
         FROM quiz_sessions
         WHERE completed_at <> ''
         ORDER BY completed_at ASC, id ASC`
      );
      const responses = queryAll(
        userDb,
        `SELECT quiz_id, shloka_id, question_id, selected_option_id, is_correct, answered_at
         FROM quiz_responses
         ORDER BY answered_at ASC, id ASC`
      );
      return { sessions, responses };
    },
    async mergeQuizData(remote) {
      if (!remote || typeof remote !== 'object') return false;
      await ready();
      let changed = false;
      const sessionKey = s => [s.quiz_id, s.total_questions, s.correct_count, s.stars_earned, s.completed_at].join('|');
      const responseKey = r => [r.quiz_id ?? '', r.shloka_id, r.question_id, r.selected_option_id ?? '', r.is_correct ? 1 : 0, r.answered_at || ''].join('|');

      if (Array.isArray(remote.sessions) && remote.sessions.length) {
        const existing = new Set(queryAll(
          userDb,
          `SELECT quiz_id, total_questions, correct_count, stars_earned, completed_at FROM quiz_sessions WHERE completed_at <> ''`
        ).map(sessionKey));
        for (const s of remote.sessions) {
          if (!s || !s.completed_at || !Number.isFinite(Number(s.quiz_id))) continue;
          const k = sessionKey(s);
          if (existing.has(k)) continue;
          existing.add(k);
          userDb.run(
            `INSERT INTO quiz_sessions (quiz_id, total_questions, correct_count, stars_earned, completed_at)
             VALUES (?, ?, ?, ?, ?)`,
            [Number(s.quiz_id), Number(s.total_questions) || 0, Number(s.correct_count) || 0, Number(s.stars_earned) || 0, String(s.completed_at)]
          );
          changed = true;
        }
      }

      if (Array.isArray(remote.responses) && remote.responses.length) {
        const existing = new Set(queryAll(
          userDb,
          `SELECT quiz_id, shloka_id, question_id, selected_option_id, is_correct, answered_at FROM quiz_responses`
        ).map(responseKey));
        for (const r of remote.responses) {
          if (!r || !Number.isFinite(Number(r.shloka_id)) || !Number.isFinite(Number(r.question_id))) continue;
          const k = responseKey(r);
          if (existing.has(k)) continue;
          existing.add(k);
          userDb.run(
            `INSERT INTO quiz_responses (session_id, quiz_id, shloka_id, question_id, selected_option_id, is_correct, answered_at)
             VALUES (NULL, ?, ?, ?, ?, ?, ?)`,
            [
              r.quiz_id == null ? null : Number(r.quiz_id),
              Number(r.shloka_id),
              Number(r.question_id),
              r.selected_option_id == null ? null : Number(r.selected_option_id),
              r.is_correct ? 1 : 0,
              String(r.answered_at || '')
            ]
          );
          changed = true;
        }
      }

      if (changed) await saveUserDb(true);
      return changed;
    },
    async clearUserData() {
      await ready();
      userDb.run('DELETE FROM quiz_responses');
      userDb.run('DELETE FROM quiz_sessions');
      await saveUserDb(true);
    }
  };

  global.ShikshapatriDB = api;
})(window);
