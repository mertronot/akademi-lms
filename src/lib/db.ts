import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import {
  User,
  PublicUser,
  UserRole,
  Course,
  CourseWeek,
  DiscussionMessage,
  Enrollment,
  EnrollmentStatus,
  Assignment,
  Submission,
  Announcement,
} from "./types";
import { createInitialSeedData, SeedDatabaseShape } from "./seed-data";

const globalForDb = globalThis as unknown as {
  pgPool?: Pool;
  pgInitialized?: boolean;
  memoryStore?: SeedDatabaseShape;
};

function hasPostgresUrl(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(
    url &&
      (url.startsWith("postgres://") || url.startsWith("postgresql://")) &&
      !url.includes("kullanici:sifre@ep-ornek")
  );
}

function getPgPool(): Pool {
  if (!globalForDb.pgPool) {
    const connectionString = process.env.DATABASE_URL!.trim();
    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");
    globalForDb.pgPool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return globalForDb.pgPool;
}

function getLocalDbFilePath(): string {
  const cwdDataDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(cwdDataDir)) {
      fs.mkdirSync(cwdDataDir, { recursive: true });
    }
    return path.join(cwdDataDir, "db.json");
  } catch {
    return path.join("/tmp", "bto303-db.json");
  }
}

function ensureDemoAccountsInStore(store: SeedDatabaseShape): boolean {
  let changed = false;
  const seed = createInitialSeedData();

  if (!Array.isArray(store.courseWeeks)) {
    store.courseWeeks = seed.courseWeeks;
    changed = true;
  }

  if (!Array.isArray(store.discussionMessages)) {
    store.discussionMessages = seed.discussionMessages || [];
    changed = true;
  }

  if (!store.assignments.some((a) => a.id === "asg-critical-1")) {
    const criticalAsg = seed.assignments.find((a) => a.id === "asg-critical-1");
    if (criticalAsg) {
      store.assignments.unshift(criticalAsg);
      changed = true;
    }
  }

  const demoTeacherExists = store.users.some(
    (u) => u.email.toLowerCase() === "ogretmen@demo.com"
  );
  const demoStudentExists = store.users.some(
    (u) => u.email.toLowerCase() === "ogrenci@demo.com"
  );

  if (!demoTeacherExists) {
    store.users.unshift(seed.users[0]);
    changed = true;
  }
  if (!demoStudentExists) {
    store.users.push(seed.users[1]);
    changed = true;
  }
  return changed;
}

function loadLocalStore(): SeedDatabaseShape {
  const filePath = getLocalDbFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(raw) as SeedDatabaseShape;
      if (parsed && Array.isArray(parsed.users)) {
        if (ensureDemoAccountsInStore(parsed)) {
          saveLocalStore(parsed);
        }
        globalForDb.memoryStore = parsed;
        return parsed;
      }
    }
  } catch {
    if (globalForDb.memoryStore) {
      return globalForDb.memoryStore;
    }
  }

  const initial = createInitialSeedData();
  globalForDb.memoryStore = initial;
  saveLocalStore(initial);
  return initial;
}

function saveLocalStore(store: SeedDatabaseShape): void {
  globalForDb.memoryStore = store;
  try {
    const filePath = getLocalDbFilePath();
    fs.writeFileSync(filePath, JSON.stringify(store, null, 2), "utf-8");
  } catch {
    // Salt okunur dosya sisteminde bellekte devam et
  }
}

async function ensurePostgresInitialized(): Promise<void> {
  if (globalForDb.pgInitialized) return;
  const pool = getPgPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bto303_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      about TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bto303_courses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      short_description TEXT NOT NULL,
      content TEXT NOT NULL,
      teacher_id TEXT NOT NULL REFERENCES bto303_users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bto303_course_weeks (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES bto303_courses(id) ON DELETE CASCADE,
      week_number INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      notes TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bto303_enrollments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES bto303_courses(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES bto303_users(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(course_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS bto303_assignments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES bto303_courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      due_date TEXT NOT NULL,
      max_score INTEGER NOT NULL DEFAULT 100,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bto303_submissions (
      id TEXT PRIMARY KEY,
      assignment_id TEXT NOT NULL REFERENCES bto303_assignments(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES bto303_users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      score INTEGER,
      feedback TEXT NOT NULL DEFAULT '',
      submitted_at TEXT NOT NULL,
      graded_at TEXT,
      UNIQUE(assignment_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS bto303_announcements (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES bto303_courses(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES bto303_users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bto303_discussions (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES bto303_courses(id) ON DELETE CASCADE,
      week_id TEXT,
      author_id TEXT NOT NULL REFERENCES bto303_users(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      content TEXT NOT NULL,
      parent_id TEXT,
      is_visible BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TEXT NOT NULL
    );
  `);

  const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM bto303_users`);
  const count = countRes.rows[0]?.cnt ?? 0;

  if (count === 0) {
    const seed = createInitialSeedData();
    for (const u of seed.users) {
      await pool.query(
        `INSERT INTO bto303_users (id, name, email, password_hash, role, about, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING`,
        [u.id, u.name, u.email.toLowerCase(), u.passwordHash, u.role, u.about, u.createdAt]
      );
    }
    for (const c of seed.courses) {
      await pool.query(
        `INSERT INTO bto303_courses (id, title, short_description, content, teacher_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING`,
        [c.id, c.title, c.shortDescription, c.content, c.teacherId, c.createdAt]
      );
    }
    for (const w of seed.courseWeeks) {
      await pool.query(
        `INSERT INTO bto303_course_weeks (id, course_id, week_number, title, notes, created_at)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING`,
        [w.id, w.courseId, w.weekNumber, w.title, w.notes, w.createdAt]
      );
    }
    for (const e of seed.enrollments) {
      await pool.query(
        `INSERT INTO bto303_enrollments (id, course_id, student_id, status, created_at)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (course_id, student_id) DO NOTHING`,
        [e.id, e.courseId, e.studentId, e.status, e.createdAt]
      );
    }
    for (const a of seed.assignments) {
      await pool.query(
        `INSERT INTO bto303_assignments (id, course_id, title, description, due_date, max_score, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
        [a.id, a.courseId, a.title, a.description, a.dueDate, a.maxScore, a.createdAt]
      );
    }
    for (const s of seed.submissions) {
      await pool.query(
        `INSERT INTO bto303_submissions (id, assignment_id, student_id, content, score, feedback, submitted_at, graded_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (assignment_id, student_id) DO NOTHING`,
        [s.id, s.assignmentId, s.studentId, s.content, s.score, s.feedback, s.submittedAt, s.gradedAt]
      );
    }
    for (const ann of seed.announcements) {
      await pool.query(
        `INSERT INTO bto303_announcements (id, course_id, author_id, title, content, created_at)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING`,
        [ann.id, ann.courseId, ann.authorId, ann.title, ann.content, ann.createdAt]
      );
    }
    for (const d of seed.discussionMessages || []) {
      await pool.query(
        `INSERT INTO bto303_discussions (id, course_id, week_id, author_id, author_name, author_role, content, parent_id, is_visible, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (id) DO NOTHING`,
        [
          d.id,
          d.courseId,
          d.weekId || null,
          d.authorId,
          d.authorName,
          d.authorRole,
          d.content,
          d.parentId || null,
          d.isVisible,
          d.createdAt,
        ]
      );
    }
  } else {
    const demoCheck = await pool.query(
      `SELECT email FROM bto303_users WHERE email IN ('ogretmen@demo.com', 'ogrenci@demo.com')`
    );
    const existingEmails = new Set(demoCheck.rows.map((r) => r.email));
    if (!existingEmails.has("ogretmen@demo.com") || !existingEmails.has("ogrenci@demo.com")) {
      const demoHash = bcrypt.hashSync("Demo1234", 10);
      const nowIso = new Date().toISOString();
      if (!existingEmails.has("ogretmen@demo.com")) {
        await pool.query(
          `INSERT INTO bto303_users (id, name, email, password_hash, role, about, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING`,
          [
            "usr-teacher-demo",
            "Doç. Dr. Ahmet Yılmaz (Demo Öğretmen)",
            "ogretmen@demo.com",
            demoHash,
            "teacher",
            "<p>Yazılım Mühendisliği ve Yapay Zekâ Akademisi koordinatörü.</p>",
            nowIso,
          ]
        );
      }
      if (!existingEmails.has("ogrenci@demo.com")) {
        await pool.query(
          `INSERT INTO bto303_users (id, name, email, password_hash, role, about, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING`,
          [
            "usr-student-demo",
            "Zeynep Kaya (Demo Öğrenci)",
            "ogrenci@demo.com",
            demoHash,
            "student",
            "<p>Bilgisayar ve Öğretim Teknolojileri 3. sınıf öğrencisi.</p>",
            nowIso,
          ]
        );
      }
    }
  }

  globalForDb.pgInitialized = true;
}

async function getStore(): Promise<{ store: SeedDatabaseShape; isPg: boolean }> {
  if (hasPostgresUrl()) {
    try {
      await ensurePostgresInitialized();
      const pool = getPgPool();
      const [uRes, cRes, wRes, eRes, aRes, sRes, annRes, dscRes] = await Promise.all([
        pool.query(`SELECT * FROM bto303_users ORDER BY created_at ASC`),
        pool.query(`SELECT * FROM bto303_courses ORDER BY created_at DESC`),
        pool.query(
          `SELECT * FROM bto303_course_weeks ORDER BY week_number ASC, created_at ASC`
        ),
        pool.query(`SELECT * FROM bto303_enrollments ORDER BY created_at DESC`),
        pool.query(`SELECT * FROM bto303_assignments ORDER BY due_date ASC`),
        pool.query(`SELECT * FROM bto303_submissions ORDER BY submitted_at DESC`),
        pool.query(`SELECT * FROM bto303_announcements ORDER BY created_at DESC`),
        pool.query(`SELECT * FROM bto303_discussions ORDER BY created_at ASC`),
      ]);

      const store: SeedDatabaseShape = {
        users: uRes.rows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email,
          passwordHash: r.password_hash,
          role: r.role as UserRole,
          about: r.about || "",
          createdAt: r.created_at,
        })),
        courses: cRes.rows.map((r) => ({
          id: r.id,
          title: r.title,
          shortDescription: r.short_description,
          content: r.content,
          teacherId: r.teacher_id,
          createdAt: r.created_at,
        })),
        courseWeeks: wRes.rows.map((r) => ({
          id: r.id,
          courseId: r.course_id,
          weekNumber: Number(r.week_number),
          title: r.title,
          notes: r.notes,
          createdAt: r.created_at,
        })),
        enrollments: eRes.rows.map((r) => ({
          id: r.id,
          courseId: r.course_id,
          studentId: r.student_id,
          status: r.status as EnrollmentStatus,
          createdAt: r.created_at,
        })),
        assignments: aRes.rows.map((r) => ({
          id: r.id,
          courseId: r.course_id,
          title: r.title,
          description: r.description,
          dueDate: r.due_date,
          maxScore: Number(r.max_score),
          createdAt: r.created_at,
        })),
        submissions: sRes.rows.map((r) => ({
          id: r.id,
          assignmentId: r.assignment_id,
          studentId: r.student_id,
          content: r.content,
          score: r.score === null || r.score === undefined ? null : Number(r.score),
          feedback: r.feedback || "",
          submittedAt: r.submitted_at,
          gradedAt: r.graded_at || null,
        })),
        announcements: annRes.rows.map((r) => ({
          id: r.id,
          courseId: r.course_id,
          authorId: r.author_id,
          title: r.title,
          content: r.content,
          createdAt: r.created_at,
        })),
        discussionMessages: dscRes.rows.map((r) => ({
          id: r.id,
          courseId: r.course_id,
          weekId: r.week_id || undefined,
          authorId: r.author_id,
          authorName: r.author_name,
          authorRole: r.author_role as UserRole,
          content: r.content,
          parentId: r.parent_id || null,
          isVisible: Boolean(r.is_visible),
          createdAt: r.created_at,
        })),
      };
      return { store, isPg: true };
    } catch (err) {
      console.error("PostgreSQL bağlantı hatası, yerel depoya geçiliyor:", err);
    }
  }
  return { store: loadLocalStore(), isPg: false };
}

function genId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export const db = {
  // ================= MODÜL 1: ÜYELİK VE ROLLER =================
  async getUserById(id: string): Promise<User | null> {
    const { store } = await getStore();
    return store.users.find((u) => u.id === id) || null;
  },

  async getUserByEmail(email: string): Promise<User | null> {
    const { store } = await getStore();
    const normalized = email.trim().toLowerCase();
    return store.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async listUsers(): Promise<PublicUser[]> {
    const { store } = await getStore();
    return store.users
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "tr"))
      .map(({ passwordHash: _omitted, ...pub }) => pub);
  },

  async createUser(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
    about?: string;
  }): Promise<User> {
    const { store, isPg } = await getStore();
    const user: User = {
      id: genId("usr"),
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      passwordHash: data.passwordHash,
      role: data.role || "student",
      about: data.about || "<p>Merhaba! E-öğrenme platformuna yeni katıldım.</p>",
      createdAt: new Date().toISOString(),
    };

    if (isPg) {
      await getPgPool().query(
        `INSERT INTO bto303_users (id, name, email, password_hash, role, about, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          user.id,
          user.name,
          user.email,
          user.passwordHash,
          user.role,
          user.about,
          user.createdAt,
        ]
      );
    } else {
      store.users.push(user);
      saveLocalStore(store);
    }
    return user;
  },

  async updateUserProfile(
    id: string,
    data: { name: string; about: string }
  ): Promise<PublicUser | null> {
    const { store, isPg } = await getStore();
    const user = store.users.find((u) => u.id === id);
    if (!user) return null;

    user.name = data.name.trim();
    user.about = data.about;

    if (isPg) {
      await getPgPool().query(
        `UPDATE bto303_users SET name = $1, about = $2 WHERE id = $3`,
        [user.name, user.about, id]
      );
    } else {
      saveLocalStore(store);
    }

    const { passwordHash: _omitted, ...pub } = user;
    return pub;
  },

  async updateUserRole(id: string, role: UserRole): Promise<PublicUser | null> {
    const { store, isPg } = await getStore();
    const user = store.users.find((u) => u.id === id);
    if (!user) return null;

    user.role = role;
    if (isPg) {
      await getPgPool().query(`UPDATE bto303_users SET role = $1 WHERE id = $2`, [
        role,
        id,
      ]);
    } else {
      saveLocalStore(store);
    }

    const { passwordHash: _omitted, ...pub } = user;
    return pub;
  },

  async deleteUser(id: string): Promise<boolean> {
    const { store, isPg } = await getStore();
    const exists = store.users.some((u) => u.id === id);
    if (!exists) return false;

    if (isPg) {
      await getPgPool().query(`DELETE FROM bto303_users WHERE id = $1`, [id]);
    } else {
      const ownedCourseIds = new Set(
        store.courses.filter((c) => c.teacherId === id).map((c) => c.id)
      );
      const removedAssignmentIds = new Set(
        store.assignments
          .filter((a) => ownedCourseIds.has(a.courseId))
          .map((a) => a.id)
      );

      store.users = store.users.filter((u) => u.id !== id);
      store.courses = store.courses.filter((c) => c.teacherId !== id);
      store.courseWeeks = (store.courseWeeks || []).filter(
        (w) => !ownedCourseIds.has(w.courseId)
      );
      store.enrollments = store.enrollments.filter(
        (e) => e.studentId !== id && !ownedCourseIds.has(e.courseId)
      );
      store.assignments = store.assignments.filter(
        (a) => !ownedCourseIds.has(a.courseId)
      );
      store.submissions = store.submissions.filter(
        (s) =>
          s.studentId !== id && !removedAssignmentIds.has(s.assignmentId)
      );
      store.announcements = store.announcements.filter(
        (ann) => ann.authorId !== id && !ownedCourseIds.has(ann.courseId)
      );
      store.discussionMessages = (store.discussionMessages || []).filter(
        (dsc) => dsc.authorId !== id && !ownedCourseIds.has(dsc.courseId)
      );
      saveLocalStore(store);
    }
    return true;
  },

  // ================= MODÜL 2: DERS, HAFTALIK DERS NOTLARI VE DERSE KAYIT =================
  async listCourses(): Promise<
    (Course & {
      teacherName: string;
      enrolledCount: number;
      pendingCount: number;
      assignmentCount: number;
    })[]
  > {
    const { store } = await getStore();
    const userMap = new Map(store.users.map((u) => [u.id, u.name]));

    return store.courses
      .slice()
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .map((c) => {
        const courseEnrollments = store.enrollments.filter(
          (e) => e.courseId === c.id
        );
        const enrolledCount = courseEnrollments.filter(
          (e) => e.status === "approved"
        ).length;
        const pendingCount = courseEnrollments.filter(
          (e) => e.status === "pending"
        ).length;
        const assignmentCount = store.assignments.filter(
          (a) => a.courseId === c.id
        ).length;
        return {
          ...c,
          teacherName: userMap.get(c.teacherId) || "Öğretmen",
          enrolledCount,
          pendingCount,
          assignmentCount,
        };
      });
  },

  async getCourseById(
    courseId: string
  ): Promise<(Course & { teacherName: string }) | null> {
    const { store } = await getStore();
    const course = store.courses.find((c) => c.id === courseId);
    if (!course) return null;
    const teacher = store.users.find((u) => u.id === course.teacherId);
    return {
      ...course,
      teacherName: teacher?.name || "Öğretmen",
    };
  },

  async createCourse(data: {
    title: string;
    shortDescription: string;
    content: string;
    teacherId: string;
  }): Promise<Course> {
    const { store, isPg } = await getStore();
    const course: Course = {
      id: genId("crs"),
      title: data.title.trim(),
      shortDescription: data.shortDescription.trim(),
      content: data.content,
      teacherId: data.teacherId,
      createdAt: new Date().toISOString(),
    };

    if (isPg) {
      await getPgPool().query(
        `INSERT INTO bto303_courses (id, title, short_description, content, teacher_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          course.id,
          course.title,
          course.shortDescription,
          course.content,
          course.teacherId,
          course.createdAt,
        ]
      );
    } else {
      store.courses.push(course);
      saveLocalStore(store);
    }
    return course;
  },

  async updateCourse(
    courseId: string,
    data: { title: string; shortDescription: string; content: string }
  ): Promise<Course | null> {
    const { store, isPg } = await getStore();
    const course = store.courses.find((c) => c.id === courseId);
    if (!course) return null;

    course.title = data.title.trim();
    course.shortDescription = data.shortDescription.trim();
    course.content = data.content;

    if (isPg) {
      await getPgPool().query(
        `UPDATE bto303_courses SET title = $1, short_description = $2, content = $3 WHERE id = $4`,
        [course.title, course.shortDescription, course.content, courseId]
      );
    } else {
      saveLocalStore(store);
    }
    return course;
  },

  async deleteCourse(courseId: string): Promise<boolean> {
    const { store, isPg } = await getStore();
    const exists = store.courses.some((c) => c.id === courseId);
    if (!exists) return false;

    if (isPg) {
      await getPgPool().query(`DELETE FROM bto303_courses WHERE id = $1`, [
        courseId,
      ]);
    } else {
      const removedAssignmentIds = new Set(
        store.assignments
          .filter((a) => a.courseId === courseId)
          .map((a) => a.id)
      );
      store.courses = store.courses.filter((c) => c.id !== courseId);
      store.courseWeeks = (store.courseWeeks || []).filter(
        (w) => w.courseId !== courseId
      );
      store.enrollments = store.enrollments.filter(
        (e) => e.courseId !== courseId
      );
      store.assignments = store.assignments.filter(
        (a) => a.courseId !== courseId
      );
      store.submissions = store.submissions.filter(
        (s) => !removedAssignmentIds.has(s.assignmentId)
      );
      store.announcements = store.announcements.filter(
        (ann) => ann.courseId !== courseId
      );
      store.discussionMessages = (store.discussionMessages || []).filter(
        (dsc) => dsc.courseId !== courseId
      );
      saveLocalStore(store);
    }
    return true;
  },

  // --- Haftalık Konu ve Ders Notları (Course Weeks) ---
  async listCourseWeeks(courseId: string): Promise<CourseWeek[]> {
    const { store } = await getStore();
    return (store.courseWeeks || [])
      .filter((w) => w.courseId === courseId)
      .sort((a, b) =>
        a.weekNumber !== b.weekNumber
          ? a.weekNumber - b.weekNumber
          : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  },

  async getCourseWeekById(
    weekId: string
  ): Promise<(CourseWeek & { teacherId: string }) | null> {
    const { store } = await getStore();
    const week = (store.courseWeeks || []).find((w) => w.id === weekId);
    if (!week) return null;
    const course = store.courses.find((c) => c.id === week.courseId);
    return {
      ...week,
      teacherId: course?.teacherId || "",
    };
  },

  async createCourseWeek(data: {
    courseId: string;
    weekNumber: number;
    title: string;
    notes: string;
  }): Promise<CourseWeek> {
    const { store, isPg } = await getStore();
    const week: CourseWeek = {
      id: genId("wk"),
      courseId: data.courseId,
      weekNumber: data.weekNumber,
      title: data.title.trim(),
      notes: data.notes,
      createdAt: new Date().toISOString(),
    };

    if (isPg) {
      await getPgPool().query(
        `INSERT INTO bto303_course_weeks (id, course_id, week_number, title, notes, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          week.id,
          week.courseId,
          week.weekNumber,
          week.title,
          week.notes,
          week.createdAt,
        ]
      );
    } else {
      if (!Array.isArray(store.courseWeeks)) store.courseWeeks = [];
      store.courseWeeks.push(week);
      saveLocalStore(store);
    }
    return week;
  },

  async updateCourseWeek(
    weekId: string,
    data: { weekNumber: number; title: string; notes: string }
  ): Promise<CourseWeek | null> {
    const { store, isPg } = await getStore();
    const week = (store.courseWeeks || []).find((w) => w.id === weekId);
    if (!week) return null;

    week.weekNumber = data.weekNumber;
    week.title = data.title.trim();
    week.notes = data.notes;

    if (isPg) {
      await getPgPool().query(
        `UPDATE bto303_course_weeks
         SET week_number = $1, title = $2, notes = $3
         WHERE id = $4`,
        [week.weekNumber, week.title, week.notes, weekId]
      );
    } else {
      saveLocalStore(store);
    }
    return week;
  },

  async deleteCourseWeek(weekId: string): Promise<boolean> {
    const { store, isPg } = await getStore();
    const exists = (store.courseWeeks || []).some((w) => w.id === weekId);
    if (!exists) return false;

    if (isPg) {
      await getPgPool().query(
        `DELETE FROM bto303_course_weeks WHERE id = $1`,
        [weekId]
      );
    } else {
      store.courseWeeks = (store.courseWeeks || []).filter(
        (w) => w.id !== weekId
      );
      saveLocalStore(store);
    }
    return true;
  },

  async getEnrollment(
    courseId: string,
    studentId: string
  ): Promise<Enrollment | null> {
    const { store } = await getStore();
    return (
      store.enrollments.find(
        (e) => e.courseId === courseId && e.studentId === studentId
      ) || null
    );
  },

  async getEnrollmentById(enrollmentId: string): Promise<Enrollment | null> {
    const { store } = await getStore();
    return store.enrollments.find((e) => e.id === enrollmentId) || null;
  },

  async listEnrollmentsByCourse(courseId: string): Promise<Enrollment[]> {
    const { store } = await getStore();
    const userMap = new Map(store.users.map((u) => [u.id, u]));
    return store.enrollments
      .filter((e) => e.courseId === courseId)
      .map((e) => {
        const st = userMap.get(e.studentId);
        return {
          ...e,
          studentName: st?.name || "Öğrenci",
          studentEmail: st?.email || "",
        };
      });
  },

  async listStudentEnrollments(studentId: string): Promise<Enrollment[]> {
    const { store } = await getStore();
    return store.enrollments.filter((e) => e.studentId === studentId);
  },

  async listPendingEnrollmentsForTeacher(
    teacherId: string
  ): Promise<Enrollment[]> {
    const { store } = await getStore();
    const teacherCourses = new Map(
      store.courses.filter((c) => c.teacherId === teacherId).map((c) => [c.id, c])
    );
    const userMap = new Map(store.users.map((u) => [u.id, u]));

    return store.enrollments
      .filter(
        (e) => e.status === "pending" && teacherCourses.has(e.courseId)
      )
      .map((e) => {
        const st = userMap.get(e.studentId);
        const crs = teacherCourses.get(e.courseId);
        return {
          ...e,
          studentName: st?.name || "Öğrenci",
          studentEmail: st?.email || "",
          courseTitle: crs?.title || "",
        };
      });
  },

  async createEnrollment(
    courseId: string,
    studentId: string,
    status: EnrollmentStatus
  ): Promise<Enrollment> {
    const { store, isPg } = await getStore();
    const existing = store.enrollments.find(
      (e) => e.courseId === courseId && e.studentId === studentId
    );
    if (existing) {
      existing.status = status;
      if (isPg) {
        await getPgPool().query(
          `UPDATE bto303_enrollments SET status = $1 WHERE id = $2`,
          [status, existing.id]
        );
      } else {
        saveLocalStore(store);
      }
      return existing;
    }

    const enrollment: Enrollment = {
      id: genId("enr"),
      courseId,
      studentId,
      status,
      createdAt: new Date().toISOString(),
    };

    if (isPg) {
      await getPgPool().query(
        `INSERT INTO bto303_enrollments (id, course_id, student_id, status, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          enrollment.id,
          enrollment.courseId,
          enrollment.studentId,
          enrollment.status,
          enrollment.createdAt,
        ]
      );
    } else {
      store.enrollments.push(enrollment);
      saveLocalStore(store);
    }
    return enrollment;
  },

  async updateEnrollmentStatus(
    enrollmentId: string,
    status: EnrollmentStatus
  ): Promise<Enrollment | null> {
    const { store, isPg } = await getStore();
    const enrollment = store.enrollments.find((e) => e.id === enrollmentId);
    if (!enrollment) return null;

    enrollment.status = status;
    if (isPg) {
      await getPgPool().query(
        `UPDATE bto303_enrollments SET status = $1 WHERE id = $2`,
        [status, enrollmentId]
      );
    } else {
      saveLocalStore(store);
    }
    return enrollment;
  },

  async deleteEnrollment(
    courseId: string,
    studentId: string
  ): Promise<boolean> {
    const { store, isPg } = await getStore();
    const existing = store.enrollments.find(
      (e) => e.courseId === courseId && e.studentId === studentId
    );
    if (!existing) return false;

    if (isPg) {
      await getPgPool().query(
        `DELETE FROM bto303_enrollments WHERE course_id = $1 AND student_id = $2`,
        [courseId, studentId]
      );
    } else {
      store.enrollments = store.enrollments.filter(
        (e) => !(e.courseId === courseId && e.studentId === studentId)
      );
      saveLocalStore(store);
    }
    return true;
  },

  async deleteEnrollmentById(enrollmentId: string): Promise<boolean> {
    const { store, isPg } = await getStore();
    const existing = store.enrollments.find((e) => e.id === enrollmentId);
    if (!existing) return false;

    if (isPg) {
      await getPgPool().query(`DELETE FROM bto303_enrollments WHERE id = $1`, [
        enrollmentId,
      ]);
    } else {
      store.enrollments = store.enrollments.filter(
        (e) => e.id !== enrollmentId
      );
      saveLocalStore(store);
    }
    return true;
  },

  // ================= MODÜL 3: ÖDEV =================
  async listAssignmentsByCourse(courseId: string): Promise<Assignment[]> {
    const { store } = await getStore();
    return store.assignments
      .filter((a) => a.courseId === courseId)
      .sort(
        (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      );
  },

  async getAssignmentById(
    assignmentId: string
  ): Promise<(Assignment & { courseTitle: string; teacherId: string }) | null> {
    const { store } = await getStore();
    const assignment = store.assignments.find((a) => a.id === assignmentId);
    if (!assignment) return null;
    const course = store.courses.find((c) => c.id === assignment.courseId);
    return {
      ...assignment,
      courseTitle: course?.title || "Ders",
      teacherId: course?.teacherId || "",
    };
  },

  async createAssignment(data: {
    courseId: string;
    title: string;
    description: string;
    dueDate: string;
    maxScore: number;
  }): Promise<Assignment> {
    const { store, isPg } = await getStore();
    const assignment: Assignment = {
      id: genId("asg"),
      courseId: data.courseId,
      title: data.title.trim(),
      description: data.description,
      dueDate: data.dueDate,
      maxScore: data.maxScore,
      createdAt: new Date().toISOString(),
    };

    if (isPg) {
      await getPgPool().query(
        `INSERT INTO bto303_assignments (id, course_id, title, description, due_date, max_score, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          assignment.id,
          assignment.courseId,
          assignment.title,
          assignment.description,
          assignment.dueDate,
          assignment.maxScore,
          assignment.createdAt,
        ]
      );
    } else {
      store.assignments.push(assignment);
      saveLocalStore(store);
    }
    return assignment;
  },

  async updateAssignment(
    assignmentId: string,
    data: {
      title: string;
      description: string;
      dueDate: string;
      maxScore: number;
    }
  ): Promise<Assignment | null> {
    const { store, isPg } = await getStore();
    const assignment = store.assignments.find((a) => a.id === assignmentId);
    if (!assignment) return null;

    assignment.title = data.title.trim();
    assignment.description = data.description;
    assignment.dueDate = data.dueDate;
    assignment.maxScore = data.maxScore;

    if (isPg) {
      await getPgPool().query(
        `UPDATE bto303_assignments
         SET title = $1, description = $2, due_date = $3, max_score = $4
         WHERE id = $5`,
        [
          assignment.title,
          assignment.description,
          assignment.dueDate,
          assignment.maxScore,
          assignmentId,
        ]
      );
    } else {
      saveLocalStore(store);
    }
    return assignment;
  },

  async deleteAssignment(assignmentId: string): Promise<boolean> {
    const { store, isPg } = await getStore();
    const exists = store.assignments.some((a) => a.id === assignmentId);
    if (!exists) return false;

    if (isPg) {
      await getPgPool().query(`DELETE FROM bto303_assignments WHERE id = $1`, [
        assignmentId,
      ]);
    } else {
      store.assignments = store.assignments.filter(
        (a) => a.id !== assignmentId
      );
      store.submissions = store.submissions.filter(
        (s) => s.assignmentId !== assignmentId
      );
      saveLocalStore(store);
    }
    return true;
  },

  // ================= MODÜL 4: TESLİM VE NOT =================
  async getSubmission(
    assignmentId: string,
    studentId: string
  ): Promise<Submission | null> {
    const { store } = await getStore();
    return (
      store.submissions.find(
        (s) => s.assignmentId === assignmentId && s.studentId === studentId
      ) || null
    );
  },

  async getSubmissionById(submissionId: string): Promise<Submission | null> {
    const { store } = await getStore();
    return store.submissions.find((s) => s.id === submissionId) || null;
  },

  async listSubmissionsByAssignment(assignmentId: string): Promise<Submission[]> {
    const { store } = await getStore();
    const userMap = new Map(store.users.map((u) => [u.id, u]));
    return store.submissions
      .filter((s) => s.assignmentId === assignmentId)
      .map((s) => {
        const st = userMap.get(s.studentId);
        return {
          ...s,
          studentName: st?.name || "Öğrenci",
          studentEmail: st?.email || "",
        };
      });
  },

  async listSubmissionsByStudent(studentId: string): Promise<Submission[]> {
    const { store } = await getStore();
    return store.submissions.filter((s) => s.studentId === studentId);
  },

  async upsertSubmission(data: {
    assignmentId: string;
    studentId: string;
    content: string;
  }): Promise<Submission> {
    const { store, isPg } = await getStore();
    const existing = store.submissions.find(
      (s) =>
        s.assignmentId === data.assignmentId && s.studentId === data.studentId
    );
    const nowIso = new Date().toISOString();

    if (existing) {
      existing.content = data.content;
      existing.submittedAt = nowIso;
      if (isPg) {
        await getPgPool().query(
          `UPDATE bto303_submissions SET content = $1, submitted_at = $2 WHERE id = $3`,
          [existing.content, existing.submittedAt, existing.id]
        );
      } else {
        saveLocalStore(store);
      }
      return existing;
    }

    const submission: Submission = {
      id: genId("sub"),
      assignmentId: data.assignmentId,
      studentId: data.studentId,
      content: data.content,
      score: null,
      feedback: "",
      submittedAt: nowIso,
      gradedAt: null,
    };

    if (isPg) {
      await getPgPool().query(
        `INSERT INTO bto303_submissions (id, assignment_id, student_id, content, score, feedback, submitted_at, graded_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          submission.id,
          submission.assignmentId,
          submission.studentId,
          submission.content,
          submission.score,
          submission.feedback,
          submission.submittedAt,
          submission.gradedAt,
        ]
      );
    } else {
      store.submissions.push(submission);
      saveLocalStore(store);
    }
    return submission;
  },

  async deleteSubmission(
    assignmentId: string,
    studentId: string
  ): Promise<boolean> {
    const { store, isPg } = await getStore();
    const existing = store.submissions.find(
      (s) => s.assignmentId === assignmentId && s.studentId === studentId
    );
    if (!existing) return false;

    if (isPg) {
      await getPgPool().query(
        `DELETE FROM bto303_submissions WHERE assignment_id = $1 AND student_id = $2`,
        [assignmentId, studentId]
      );
    } else {
      store.submissions = store.submissions.filter(
        (s) => !(s.assignmentId === assignmentId && s.studentId === studentId)
      );
      saveLocalStore(store);
    }
    return true;
  },

  async gradeSubmission(
    submissionId: string,
    data: { score: number; feedback: string }
  ): Promise<Submission | null> {
    const { store, isPg } = await getStore();
    const submission = store.submissions.find((s) => s.id === submissionId);
    if (!submission) return null;

    submission.score = data.score;
    submission.feedback = data.feedback;
    submission.gradedAt = new Date().toISOString();

    if (isPg) {
      await getPgPool().query(
        `UPDATE bto303_submissions SET score = $1, feedback = $2, graded_at = $3 WHERE id = $4`,
        [
          submission.score,
          submission.feedback,
          submission.gradedAt,
          submissionId,
        ]
      );
    } else {
      saveLocalStore(store);
    }
    return submission;
  },

  async listStudentGrades(studentId: string): Promise<
    {
      assignment: Assignment;
      course: Course;
      submission: Submission | null;
    }[]
  > {
    const { store } = await getStore();
    const enrolledCourseIds = new Set(
      store.enrollments
        .filter((e) => e.studentId === studentId && e.status === "approved")
        .map((e) => e.courseId)
    );
    const courseMap = new Map(store.courses.map((c) => [c.id, c]));

    return store.assignments
      .filter((a) => enrolledCourseIds.has(a.courseId))
      .sort(
        (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      )
      .map((assignment) => {
        const course = courseMap.get(assignment.courseId)!;
        const submission =
          store.submissions.find(
            (s) =>
              s.assignmentId === assignment.id && s.studentId === studentId
          ) || null;
        return { assignment, course, submission };
      });
  },

  // ================= MODÜL 5: DUYURU =================
  async listAnnouncementsByCourse(courseId: string): Promise<Announcement[]> {
    const { store } = await getStore();
    const userMap = new Map(store.users.map((u) => [u.id, u.name]));
    const course = store.courses.find((c) => c.id === courseId);

    return store.announcements
      .filter((ann) => ann.courseId === courseId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .map((ann) => ({
        ...ann,
        authorName: userMap.get(ann.authorId) || "Öğretmen",
        courseTitle: course?.title || "Ders",
      }));
  },

  async listRecentAnnouncementsForUser(
    user: PublicUser,
    limit = 5
  ): Promise<Announcement[]> {
    const { store } = await getStore();
    const userMap = new Map(store.users.map((u) => [u.id, u.name]));
    const courseMap = new Map(store.courses.map((c) => [c.id, c]));

    let visibleCourseIds: Set<string>;
    if (user.role === "teacher") {
      visibleCourseIds = new Set(
        store.courses
          .filter((c) => c.teacherId === user.id)
          .map((c) => c.id)
      );
      if (visibleCourseIds.size === 0) {
        visibleCourseIds = new Set(store.courses.map((c) => c.id));
      }
    } else {
      visibleCourseIds = new Set(
        store.enrollments
          .filter((e) => e.studentId === user.id && e.status === "approved")
          .map((e) => e.courseId)
      );
    }

    return store.announcements
      .filter((ann) => visibleCourseIds.has(ann.courseId))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, limit)
      .map((ann) => ({
        ...ann,
        authorName: userMap.get(ann.authorId) || "Öğretmen",
        courseTitle: courseMap.get(ann.courseId)?.title || "Ders",
      }));
  },

  async getAnnouncementById(
    announcementId: string
  ): Promise<Announcement | null> {
    const { store } = await getStore();
    const ann = store.announcements.find((a) => a.id === announcementId);
    if (!ann) return null;
    const course = store.courses.find((c) => c.id === ann.courseId);
    const author = store.users.find((u) => u.id === ann.authorId);
    return {
      ...ann,
      courseTitle: course?.title || "Ders",
      authorName: author?.name || "Öğretmen",
    };
  },

  async createAnnouncement(data: {
    courseId: string;
    authorId: string;
    title: string;
    content: string;
  }): Promise<Announcement> {
    const { store, isPg } = await getStore();
    const ann: Announcement = {
      id: genId("ann"),
      courseId: data.courseId,
      authorId: data.authorId,
      title: data.title.trim(),
      content: data.content,
      createdAt: new Date().toISOString(),
    };

    if (isPg) {
      await getPgPool().query(
        `INSERT INTO bto303_announcements (id, course_id, author_id, title, content, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          ann.id,
          ann.courseId,
          ann.authorId,
          ann.title,
          ann.content,
          ann.createdAt,
        ]
      );
    } else {
      store.announcements.push(ann);
      saveLocalStore(store);
    }
    return ann;
  },

  async updateAnnouncement(
    announcementId: string,
    data: { title: string; content: string }
  ): Promise<Announcement | null> {
    const { store, isPg } = await getStore();
    const ann = store.announcements.find((a) => a.id === announcementId);
    if (!ann) return null;

    ann.title = data.title.trim();
    ann.content = data.content;

    if (isPg) {
      await getPgPool().query(
        `UPDATE bto303_announcements SET title = $1, content = $2 WHERE id = $3`,
        [ann.title, ann.content, announcementId]
      );
    } else {
      saveLocalStore(store);
    }
    return ann;
  },

  async deleteAnnouncement(announcementId: string): Promise<boolean> {
    const { store, isPg } = await getStore();
    const exists = store.announcements.some((a) => a.id === announcementId);
    if (!exists) return false;

    if (isPg) {
      await getPgPool().query(
        `DELETE FROM bto303_announcements WHERE id = $1`,
        [announcementId]
      );
    } else {
      store.announcements = store.announcements.filter(
        (a) => a.id !== announcementId
      );
      saveLocalStore(store);
    }
    return true;
  },

  // ================= FARKLILAŞTIRICI ÖZELLİK: ÖDEV TAKVİMİ VE İLERLEME =================
  async listCalendarAssignmentsForUser(user: PublicUser): Promise<
    (Assignment & {
      courseTitle: string;
      mySubmission: Submission | null;
      totalSubmissions: number;
      enrolledStudentsCount: number;
    })[]
  > {
    const { store } = await getStore();
    const courseMap = new Map(store.courses.map((c) => [c.id, c]));

    let visibleCourseIds: Set<string>;
    if (user.role === "teacher") {
      visibleCourseIds = new Set(
        store.courses
          .filter((c) => c.teacherId === user.id)
          .map((c) => c.id)
      );
      if (visibleCourseIds.size === 0) {
        visibleCourseIds = new Set(store.courses.map((c) => c.id));
      }
    } else {
      visibleCourseIds = new Set(
        store.enrollments
          .filter((e) => e.studentId === user.id && e.status === "approved")
          .map((e) => e.courseId)
      );
    }

    return store.assignments
      .filter((a) => visibleCourseIds.has(a.courseId))
      .sort(
        (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      )
      .map((a) => {
        const course = courseMap.get(a.courseId);
        const mySubmission =
          user.role === "student"
            ? store.submissions.find(
                (s) => s.assignmentId === a.id && s.studentId === user.id
              ) || null
            : null;
        const totalSubmissions = store.submissions.filter(
          (s) => s.assignmentId === a.id
        ).length;
        const enrolledStudentsCount = store.enrollments.filter(
          (e) => e.courseId === a.courseId && e.status === "approved"
        ).length;

        return {
          ...a,
          courseTitle: course?.title || "Ders",
          mySubmission,
          totalSubmissions,
          enrolledStudentsCount,
        };
      });
  },

  // ================= DERS NOTU TARTIŞMA VE SORU-CEVAP =================
  async listDiscussionMessages(
    courseId: string,
    weekId?: string
  ): Promise<DiscussionMessage[]> {
    const { store } = await getStore();
    let list = (store.discussionMessages || []).filter(
      (m) => m.courseId === courseId
    );
    if (weekId) {
      list = list.filter((m) => m.weekId === weekId);
    }
    return list.sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  },

  async getDiscussionMessageById(
    messageId: string
  ): Promise<(DiscussionMessage & { courseTeacherId?: string }) | null> {
    const { store } = await getStore();
    const msg = (store.discussionMessages || []).find((m) => m.id === messageId);
    if (!msg) return null;
    const course = store.courses.find((c) => c.id === msg.courseId);
    return {
      ...msg,
      courseTeacherId: course?.teacherId,
    };
  },

  async createDiscussionMessage(data: {
    courseId: string;
    weekId: string;
    authorId: string;
    authorName: string;
    authorRole: UserRole;
    content: string;
    parentId?: string | null;
    isVisible?: boolean;
  }): Promise<DiscussionMessage> {
    const { store, isPg } = await getStore();
    // Öğrenci mesajları varsayılan olarak gizli (isVisible: false) başlar; öğretmen ise doğrudan görünür (isVisible: true) başlar
    const isVisible =
      typeof data.isVisible === "boolean"
        ? data.isVisible
        : data.authorRole === "teacher";

    const message: DiscussionMessage = {
      id: genId("dsc"),
      courseId: data.courseId,
      weekId: data.weekId,
      authorId: data.authorId,
      authorName: data.authorName,
      authorRole: data.authorRole,
      content: data.content,
      parentId: data.parentId || null,
      isVisible,
      createdAt: new Date().toISOString(),
    };

    if (isPg) {
      await getPgPool().query(
        `INSERT INTO bto303_discussions (id, course_id, week_id, author_id, author_name, author_role, content, parent_id, is_visible, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          message.id,
          message.courseId,
          message.weekId,
          message.authorId,
          message.authorName,
          message.authorRole,
          message.content,
          message.parentId,
          message.isVisible,
          message.createdAt,
        ]
      );
    } else {
      if (!Array.isArray(store.discussionMessages)) {
        store.discussionMessages = [];
      }
      store.discussionMessages.push(message);
      saveLocalStore(store);
    }
    return message;
  },

  async toggleDiscussionMessageVisibility(
    messageId: string,
    isVisible: boolean
  ): Promise<DiscussionMessage | null> {
    const { store, isPg } = await getStore();
    const msg = (store.discussionMessages || []).find((m) => m.id === messageId);
    if (!msg) return null;

    msg.isVisible = isVisible;
    if (isPg) {
      await getPgPool().query(
        `UPDATE bto303_discussions SET is_visible = $1 WHERE id = $2`,
        [isVisible, messageId]
      );
    } else {
      saveLocalStore(store);
    }
    return msg;
  },

  async deleteDiscussionMessage(messageId: string): Promise<boolean> {
    const { store, isPg } = await getStore();
    const exists = (store.discussionMessages || []).some((m) => m.id === messageId);
    if (!exists) return false;

    if (isPg) {
      await getPgPool().query(
        `DELETE FROM bto303_discussions WHERE id = $1`,
        [messageId]
      );
    } else {
      store.discussionMessages = (store.discussionMessages || []).filter(
        (m) => m.id !== messageId && m.parentId !== messageId
      );
      saveLocalStore(store);
    }
    return true;
  },
};
