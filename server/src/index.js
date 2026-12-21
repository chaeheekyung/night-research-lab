import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readDB, writeDB, makeId } from "./db.js";

const app = express();
const PORT = process.env.PORT || 4000;
const here = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(here, "../uploads");
fs.mkdirSync(uploadDir, { recursive: true });



app.use(cors({
  origin: (origin, callback) => {
    const allowed =
      !origin ||
      origin === "http://localhost:5173" ||
      origin === "https://night-research-lab.vercel.app" ||
      (
        origin.startsWith("https://night-research-") &&
        origin.endsWith("-chaeheekyung.vercel.app")
      );

    if (allowed) {
      callback(null, true);
    } else {
      callback(new Error("CORS 허용되지 않은 주소입니다."));
    }
  }
}));


app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(uploadDir, {
  setHeaders(res) { res.setHeader("Accept-Ranges", "bytes"); }
}));

const MAX_FILE_SIZE = 500 * 1024 * 1024;
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safe);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    const allowed = ["video/mp4", "video/webm", "video/quicktime"];
    cb(allowed.includes(file.mimetype) ? null : new Error("MP4, WebM, MOV 영상만 업로드할 수 있습니다."), allowed.includes(file.mimetype));
  }
});

const clean = (value, max = 5000) => String(value ?? "").trim().slice(0, max);
const sortNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "야간 연구소 API" }));

app.get("/api/films", async (req, res) => {
  const db = await readDB();
  const q = clean(req.query.q, 100).toLowerCase();
  const genre = clean(req.query.genre, 40);
  const films = db.films.filter(f =>
    (!q || `${f.title} ${f.director} ${f.description}`.toLowerCase().includes(q)) &&
    (!genre || genre === "전체" || f.genre === genre)
  ).sort(sortNewest);
  res.json(films);
});

app.get("/api/films/:id", async (req, res) => {
  const db = await readDB();
  const film = db.films.find(f => f.id === req.params.id);
  if (!film) return res.status(404).json({ error: "작품을 찾을 수 없습니다." });
  res.json(film);
});

app.post("/api/films", upload.single("video"), async (req, res) => {
  try {
    const title = clean(req.body.title, 100);
    const director = clean(req.body.director, 60);
    const description = clean(req.body.description, 2000);
    const genre = clean(req.body.genre, 40) || "기타";
    const author = clean(req.body.author, 40) || "익명의 창작자";
    if (!title || !director || !req.file) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "작품명, 감독명, 영상 파일은 필수입니다." });
    }
    const db = await readDB();
    const film = {
      id: makeId(), title, director, description, genre, author,
      videoUrl: `/uploads/${req.file.filename}`,
      originalFileName: req.file.originalname,
      likes: [], views: 0, comments: [], createdAt: new Date().toISOString()
    };
    db.films.push(film);
    await writeDB(db);
    res.status(201).json(film);
  } catch (error) {
    res.status(500).json({ error: "작품을 저장하지 못했습니다." });
  }
});

app.post("/api/films/:id/view", async (req, res) => {
  const db = await readDB();
  const film = db.films.find(f => f.id === req.params.id);
  if (!film) return res.status(404).json({ error: "작품을 찾을 수 없습니다." });
  film.views = (film.views || 0) + 1;
  await writeDB(db);
  res.json({ views: film.views });
});

app.post("/api/films/:id/like", async (req, res) => {
  const nickname = clean(req.body.nickname, 40) || "익명의 관객";
  const db = await readDB();
  const film = db.films.find(f => f.id === req.params.id);
  if (!film) return res.status(404).json({ error: "작품을 찾을 수 없습니다." });
  film.likes ??= [];
  const index = film.likes.indexOf(nickname);
  if (index >= 0) film.likes.splice(index, 1);
  else film.likes.push(nickname);
  await writeDB(db);
  res.json({ likes: film.likes, liked: index < 0 });
});

app.post("/api/films/:id/comments", async (req, res) => {
  const nickname = clean(req.body.nickname, 40) || "익명의 관객";
  const content = clean(req.body.content, 1000);
  if (!content) return res.status(400).json({ error: "댓글 내용을 입력해 주세요." });
  const db = await readDB();
  const film = db.films.find(f => f.id === req.params.id);
  if (!film) return res.status(404).json({ error: "작품을 찾을 수 없습니다." });
  film.comments ??= [];
  const comment = { id: makeId(), nickname, content, createdAt: new Date().toISOString() };
  film.comments.push(comment);
  await writeDB(db);
  res.status(201).json(comment);
});

app.get("/api/community", async (_req, res) => {
  const db = await readDB();
  res.json(db.posts.sort(sortNewest));
});

app.post("/api/community", async (req, res) => {
  const nickname = clean(req.body.nickname, 40) || "익명의 연구원";
  const title = clean(req.body.title, 120);
  const content = clean(req.body.content, 3000);
  const category = clean(req.body.category, 30) || "자유";
  if (!title || !content) return res.status(400).json({ error: "제목과 내용을 입력해 주세요." });
  const db = await readDB();
  const post = { id: makeId(), nickname, title, content, category, comments: [], likes: [], views: 0, createdAt: new Date().toISOString() };
  db.posts.push(post);
  await writeDB(db);
  res.status(201).json(post);
});

app.post("/api/community/:id/view", async (req, res) => {
  const db = await readDB();
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: "게시글을 찾을 수 없습니다." });
  post.views = (post.views || 0) + 1;
  await writeDB(db);
  res.json({ views: post.views });
});

app.post("/api/community/:id/like", async (req, res) => {
  const nickname = clean(req.body.nickname, 40) || "익명의 연구원";
  const db = await readDB();
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: "게시글을 찾을 수 없습니다." });
  post.likes ??= [];
  const index = post.likes.indexOf(nickname);
  if (index >= 0) post.likes.splice(index, 1);
  else post.likes.push(nickname);
  await writeDB(db);
  res.json({ likes: post.likes, liked: index < 0 });
});

app.post("/api/community/:id/comments", async (req, res) => {
  const nickname = clean(req.body.nickname, 40) || "익명의 연구원";
  const content = clean(req.body.content, 1000);
  if (!content) return res.status(400).json({ error: "댓글 내용을 입력해 주세요." });
  const db = await readDB();
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: "게시글을 찾을 수 없습니다." });
  post.comments ??= [];
  const comment = { id: makeId(), nickname, content, createdAt: new Date().toISOString() };
  post.comments.push(comment);
  await writeDB(db);
  res.status(201).json(comment);
});

app.use((err, _req, res, _next) => {
  const message = err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE"
    ? "영상 용량은 500MB 이하만 가능합니다."
    : err.message || "요청을 처리하지 못했습니다.";
  res.status(400).json({ error: message });
});

app.listen(PORT, () => console.log(`야간 연구소 API 실행 중: http://localhost:${PORT}`));
