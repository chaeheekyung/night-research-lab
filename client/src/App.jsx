
import React, { useState, useEffect, useMemo } from "react";

import {
  getFilms,
  uploadFilm,
  likeFilm,
  commentFilm,
  getPosts,
  createPost,
  commentPost,
  videoUrl,
  viewFilm,
  viewPost,
  likePost
} from "./api";

import {
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "firebase/auth";

import { auth, googleProvider } from "./firebase";

const genres = [
  "전체", "청춘", "로맨스", "드라마", "공포", "호러",
  "스릴러", "미스터리", "다큐멘터리", "실험",
  "애니메이션", "코미디", "판타지", "액션", "기타"
];

const dateText = (date) =>
  new Date(date).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });

function App() {
  const [tab, setTab] = useState("films");
  const [films, setFilms] = useState([]);
  const [posts, setPosts] = useState([]);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("전체");
  const [sort, setSort] = useState("latest");

  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const nickname =
    user?.displayName || user?.email || "";

  // Firebase 로그인 상태 확인
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // Google 로그인
  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setNotice("Google 계정으로 로그인했습니다.");
    } catch (e) {
      console.error(e);
      setNotice("로그인에 실패했습니다: " + e.message);
    }
  };

  // 로그아웃
  const handleLogout = async () => {
    try {
      await signOut(auth);
      setNotice("로그아웃했습니다.");
      setSelected(null);
    } catch (e) {
      setNotice("로그아웃에 실패했습니다: " + e.message);
    }
  };

  // 로그인 확인
  const requireLogin = () => {
    if (!user) {
      setNotice("Google 로그인을 먼저 해주세요.");
      return false;
    }

    return true;
  };

  const refreshFilms = async () => {
    setFilms(await getFilms(query, genre));
  };

  const refreshPosts = async () => {
    setPosts(await getPosts());
  };

  // 영화 목록 갱신
  useEffect(() => {
    refreshFilms().catch(e => setNotice(e.message));
  }, [query, genre]);

  // 커뮤니티 목록 갱신
  useEffect(() => {
    refreshPosts().catch(e => setNotice(e.message));
  }, []);

  // 알림 자동 종료
  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => setNotice(""), 3500);

    return () => clearTimeout(timer);
  }, [notice]);

  // 영화 정렬
  const sortedFilms = useMemo(() => {
    return [...films].sort((a, b) => {
      if (sort === "popular") {
        return (
          (b.likes?.length || 0) - (a.likes?.length || 0) ||
          (b.views || 0) - (a.views || 0)
        );
      }

      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [films, sort]);

  // 전체 좋아요 수
  const totalLikes = useMemo(
    () =>
      films.reduce(
        (sum, film) => sum + (film.likes?.length || 0),
        0
      ),
    [films]
  );

  // 영화 등록
  const handleUpload = async (event) => {
    event.preventDefault();

    if (!requireLogin()) return;

    const currentForm = event.currentTarget;
    const form = new FormData(currentForm);

    form.set("author", nickname);

    setLoading(true);

    try {
      await uploadFilm(form);

      currentForm.reset();

      await refreshFilms();

      setTab("films");
      setNotice("새로운 작품이 연구소 아카이브에 등록됐습니다.");
    } catch (e) {
      setNotice(e.message);
    } finally {
      setLoading(false);
    }
  };

  // 영화 좋아요
  const handleLike = async (film) => {
    if (!requireLogin()) return;

    try {
      await likeFilm(film.id, nickname);

      await refreshFilms();

      if (selected?.id === film.id) {
        const response = await fetch(
          `https://night-research-lab.onrender.com/api/films/${film.id}`
        );

        if (!response.ok) {
          throw new Error("영화 정보를 불러오지 못했습니다.");
        }

        setSelected(await response.json());
      }
    } catch (e) {
      setNotice(e.message);
    }
  };

  // 영화 감상 댓글
  const handleFilmComment = async (event, film) => {
    event.preventDefault();

    if (!requireLogin()) return;

    const currentForm = event.currentTarget;
    const form = new FormData(currentForm);

    try {
      await commentFilm(film.id, {
        nickname,
        content: form.get("content")
      });

      currentForm.reset();

      const response = await fetch(
        `https://night-research-lab.onrender.com/api/films/${film.id}`
      );

      if (!response.ok) {
        throw new Error("영화 정보를 불러오지 못했습니다.");
      }

      const updated = await response.json();

      setSelected(updated);
      await refreshFilms();
    } catch (e) {
      setNotice(e.message);
    }
  };

  // 커뮤니티 게시글 등록
  const handlePost = async (event) => {
    event.preventDefault();

    if (!requireLogin()) return;

    const currentForm = event.currentTarget;
    const form = new FormData(currentForm);

    try {
      await createPost({
        nickname,
        title: form.get("title"),
        category: form.get("category"),
        content: form.get("content")
      });

      currentForm.reset();

      await refreshPosts();

      setNotice("게시글을 등록했습니다.");
    } catch (e) {
      setNotice(e.message);
    }
  };

  return (
    <div className="app-shell">

      <header className="topbar">

        <a
          className="brand"
          href="#"
          onClick={() => {
            setTab("films");
            setSelected(null);
          }}
        >
          <span className="brand-mark">夜</span>
          <span>야간 연구소</span>
        </a>

        <nav>
          <button
            className={tab === "films" ? "nav-active" : ""}
            onClick={() => {
              setTab("films");
              setSelected(null);
            }}
          >
            FILM ARCHIVE
          </button>

          <button
            className={tab === "upload" ? "nav-active" : ""}
            onClick={() => setTab("upload")}
          >
            SUBMIT A FILM <b>＋</b>
          </button>

          <button
            className={tab === "community" ? "nav-active" : ""}
            onClick={() => setTab("community")}
          >
            COMMUNITY
          </button>
        </nav>

        {/* Google 로그인 */}
        <div className="nickname">
          {!authReady ? (
            <span>로그인 확인 중...</span>
          ) : user ? (
            <>
              {user.photoURL && (
                <img
                  src={user.photoURL}
                  alt="프로필"
                  className="profile-image"
                />
              )}

              <span>
                {user.displayName || user.email}
              </span>

              <button
                type="button"
                onClick={handleLogout}
              >
                로그아웃
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleGoogleLogin}
            >
              Google 로그인
            </button>
          )}
        </div>

      </header>

      <main>

        <section className="hero">

          <div className="hero-kicker">
            <span className="live-dot"></span>
            INDEPENDENT FILM ARCHIVE · EST. 2026
          </div>

          <h1>
            밤이 깊어질수록,<br />
            <em>이야기는 선명해진다.</em>
          </h1>

          <p>
            세상의 작은 장면들을 수집합니다.<br />
            당신이 만든 영화와 아직 끝나지 않은 이야기를 이곳에 남겨주세요.
          </p>

          <div className="hero-bottom">
            <span>OPEN TO ALL CREATORS</span>
            <span>SEOUL · KOREA</span>
            <span>01 / 03 — ARCHIVE</span>
          </div>

          <div className="hero-stamp">
            NIGHT<br />
            RESEARCH<br />
            LAB.
          </div>

        </section>

        <div className="stats-row">

          <div>
            <span>ARCHIVED FILMS</span>
            <strong>{String(films.length).padStart(2, "0")}</strong>
          </div>

          <div>
            <span>COMMUNITY POSTS</span>
            <strong>{String(posts.length).padStart(2, "0")}</strong>
          </div>

          <div>
            <span>APPRECIATIONS</span>
            <strong>{String(totalLikes).padStart(2, "0")}</strong>
          </div>

          <div className="stats-note">
            A PLACE FOR<br />
            UNSEEN STORIES.
          </div>

        </div>

        {notice && (
          <div className="toast" role="status">
            {notice}
            <button onClick={() => setNotice("")}>×</button>
          </div>
        )}

        {/* 영화 목록 */}
        {tab === "films" && !selected && (
          <section className="content-section">

            <div className="section-heading">

              <div>
                <span className="eyebrow">01 — THE COLLECTION</span>

                <h2>
                  필름 아카이브
                  <span className="red-dot">.</span>
                </h2>
              </div>

              <button
                className="text-link"
                onClick={() => setTab("upload")}
              >
                작품 등록하기 ↗
              </button>

            </div>

            <div className="filter-bar">

              <div className="sort-tabs">

                <button
                  className={sort === "latest" ? "sort-active" : ""}
                  onClick={() => setSort("latest")}
                >
                  최신순
                </button>

                <button
                  className={sort === "popular" ? "sort-active" : ""}
                  onClick={() => setSort("popular")}
                >
                  인기순
                </button>

              </div>

              <div className="search-box">
                <span>⌕</span>

                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="작품명, 감독, 키워드 검색"
                />
              </div>

              <div className="genre-list">
                {genres.map(g => (
                  <button
                    key={g}
                    onClick={() => setGenre(g)}
                    className={genre === g ? "genre-active" : ""}
                  >
                    {g}
                  </button>
                ))}
              </div>

            </div>

            {films.length ? (
              <div className="film-grid">

                {sortedFilms.map((film, index) => (
                  <article className="film-card" key={film.id}>

                    <button
                      className="film-preview"
                      onClick={async () => {
                        try {
                          await viewFilm(film.id);

                          setSelected({
                            ...film,
                            views: (film.views || 0) + 1
                          });
                        } catch (e) {
                          setNotice(e.message);
                        }
                      }}
                    >
                      <video
                        src={videoUrl(film.videoUrl)}
                        preload="metadata"
                        muted
                      />

                      <span className="play-icon">▶</span>

                      <span className="film-index">
                        NRL — {String(index + 1).padStart(3, "0")}
                      </span>

                    </button>

                    <div className="film-meta">

                      <span>
                        {film.genre} / {dateText(film.createdAt)}
                      </span>

                      <span>
                        ♥ {film.likes?.length || 0}　
                        ◉ {film.views || 0}
                      </span>

                    </div>

                    <button
                      className="film-title"
                      onClick={async () => {
                        try {
                          await viewFilm(film.id);

                          setSelected({
                            ...film,
                            views: (film.views || 0) + 1
                          });
                        } catch (e) {
                          setNotice(e.message);
                        }
                      }}
                    >
                      {film.title}
                    </button>

                    <p className="film-by">
                      DIRECTED BY {film.director}
                    </p>

                  </article>
                ))}

              </div>
            ) : (
              <div className="empty-state">

                <span>∅</span>

                <h3>아직 등록된 영화가 없습니다.</h3>

                <p>첫 번째 이야기를 이곳에 남겨주세요.</p>

                <button
                  className="primary-btn"
                  onClick={() => setTab("upload")}
                >
                  첫 작품 등록하기 ↗
                </button>

              </div>
            )}

          </section>
        )}

        {/* 영화 상세 */}
        {tab === "films" && selected && (
          <section className="content-section detail-section">

            <button
              className="back-link"
              onClick={() => setSelected(null)}
            >
              ← 아카이브로 돌아가기
            </button>

            <div className="detail-layout">

              <div className="detail-main">

                <video
                  className="detail-video"
                  src={videoUrl(selected.videoUrl)}
                  controls
                  playsInline
                />

                <div className="detail-info">

                  <span className="eyebrow">
                    {selected.genre} · {dateText(selected.createdAt)}
                    {" "}· 조회 {selected.views || 0}
                  </span>

                  <h2>{selected.title}</h2>

                  <p>
                    DIRECTED BY {selected.director}
                    {" "}· UPLOADED BY {selected.author}
                  </p>

                  <p className="description">
                    {selected.description || "작품 소개가 등록되지 않았습니다."}
                  </p>

                  <button
                    className="like-btn"
                    onClick={() => handleLike(selected)}
                  >
                    ♥ 좋아요 {selected.likes?.length || 0}
                  </button>

                </div>

              </div>

              <aside className="comment-panel">

                <span className="eyebrow">AUDIENCE NOTES</span>

                <h3>
                  감상 기록
                  <small>{selected.comments?.length || 0}</small>
                </h3>

                <div className="comment-list">

                  {(selected.comments || []).map(c => (
                    <div className="comment" key={c.id}>
                      <b>{c.nickname}</b>
                      <p>{c.content}</p>
                      <time>{dateText(c.createdAt)}</time>
                    </div>
                  ))}

                </div>

                <form
                  className="inline-form"
                  onSubmit={e => handleFilmComment(e, selected)}
                >
                  <textarea
                    name="content"
                    placeholder="작품에 대한 감상을 남겨주세요."
                    required
                    maxLength="1000"
                  />

                  <button className="primary-btn">
                    감상 남기기 ↗
                  </button>

                </form>

              </aside>

            </div>

          </section>
        )}

        {/* 영화 등록 */}
        {tab === "upload" && (
          <section className="content-section narrow-section">

            <span className="eyebrow">02 — SUBMISSION</span>

            <h2>
              당신의 영화를<br />
              <em>보여주세요.</em>
            </h2>

            <p className="section-intro">
              완성된 작품도, 실험적인 시도도 좋습니다.
              이곳은 독립적인 시선을 환영합니다.
            </p>

            <form className="upload-form" onSubmit={handleUpload}>

              <label>
                작품 제목

                <input
                  name="title"
                  placeholder="영화의 제목"
                  required
                  maxLength="100"
                />
              </label>

              <div className="form-two">

                <label>
                  감독 / 제작자

                  <input
                    name="director"
                    placeholder="이름 또는 팀명"
                    required
                    maxLength="60"
                  />
                </label>

                <label>
                  장르

                  <select name="genre">
                    {genres.slice(1).map(g => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>

              </div>

              <label>
                작품 소개

                <textarea
                  name="description"
                  placeholder="영화에 담은 이야기와 제작 의도를 들려주세요."
                  rows="5"
                  maxLength="2000"
                />
              </label>

              <label className="file-drop">

                <input
                  name="video"
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  required
                />

                <span className="file-symbol">＋</span>
                <b>영상 파일을 선택하세요</b>
                <small>MP4 / WebM / MOV · 최대 500MB</small>

              </label>

              <button
                className="primary-btn submit-btn"
                disabled={loading}
              >
                {loading
                  ? "업로드 중..."
                  : "작품 아카이브에 등록하기 ↗"}
              </button>

              <p className="form-hint">
                업로드한 영상의 저작권은 창작자에게 있습니다.
                본인이 권리를 보유한 영상만 등록해 주세요.
              </p>

            </form>

          </section>
        )}

        {/* 커뮤니티 */}
        {tab === "community" && (
          <section className="content-section">

            <div className="section-heading">

              <div>
                <span className="eyebrow">03 — AFTER HOURS</span>

                <h2>
                  연구원들의 대화
                  <span className="red-dot">.</span>
                </h2>
              </div>

            </div>

            <div className="community-layout">

              {/* 게시글 작성 */}
              <form
                className="post-form"
                onSubmit={handlePost}
              >

                <span className="eyebrow">LEAVE A NOTE</span>

                <h3>무엇이든 이야기해요.</h3>

                <label>
                  분류

                  <select name="category">
                    <option>자유</option>
                    <option>제작 질문</option>
                    <option>팀원 모집</option>
                    <option>장비·기술</option>
                    <option>상영·행사</option>
                  </select>
                </label>

                <label>
                  제목

                  <input
                    name="title"
                    required
                    maxLength="120"
                    placeholder="게시글 제목"
                  />
                </label>

                <label>
                  내용

                  <textarea
                    name="content"
                    required
                    rows="6"
                    maxLength="3000"
                    placeholder="다른 창작자들과 나누고 싶은 이야기를 적어주세요."
                  />
                </label>

                <button className="primary-btn">
                  게시글 등록 ↗
                </button>

              </form>

              {/* 게시글 목록 */}
              <div className="post-list">

                {posts.length ? (
                  posts.map(post => (
                    <PostCard
                      key={post.id}
                      post={post}
                      nickname={nickname}
                      isLoggedIn={!!user}
                      onRequireLogin={requireLogin}
                      onComment={async (id, content) => {
                        if (!requireLogin()) return;

                        try {
                          await commentPost(id, {
                            nickname,
                            content
                          });

                          await refreshPosts();
                        } catch (e) {
                          setNotice(e.message);
                        }
                      }}
                    />
                  ))
                ) : (
                  <div className="empty-state compact">

                    <span>∅</span>

                    <h3>첫 대화를 기다리고 있어요.</h3>

                    <p>
                      제작 고민이나 상영 소식을 공유해 보세요.
                    </p>

                  </div>
                )}

              </div>

            </div>

          </section>
        )}

      </main>

      <footer>

        <div className="footer-brand">
          야간 연구소 <span>夜間硏究所</span>
        </div>

        <p>INDEPENDENT FILM · COMMUNITY · ARCHIVE</p>

        <span>
          © 2026 NIGHT RESEARCH LAB. ALL STORIES RESERVED.
        </span>

      </footer>

    </div>
  );
}


// 커뮤니티 게시글 카드
function PostCard({
  post,
  nickname,
  isLoggedIn,
  onRequireLogin,
  onComment
}) {
  const [open, setOpen] = useState(false);
  const [postData, setPostData] = useState(post);

  useEffect(() => {
    setPostData(post);
  }, [post]);

  return (
    <article className="post-card">

      <div className="post-top">
        <span className="post-category">{post.category}</span>
        <time>{dateText(post.createdAt)}</time>
      </div>

      <h3>{post.title}</h3>

      <p className="post-content">{post.content}</p>

      <div className="post-bottom">

        <span>BY {post.nickname}</span>

        <span className="post-metrics">
          ◉ {postData.views || 0}
        </span>

        <button
          onClick={async () => {
            if (!isLoggedIn) {
              onRequireLogin();
              return;
            }

            try {
              const result = await likePost(
                post.id,
                nickname
              );

              setPostData(prev => ({
                ...prev,
                likes: result.likes
              }));
            } catch (e) {
              console.error(e);
            }
          }}
        >
          ♥ {postData.likes?.length || 0}
        </button>

        <button
          onClick={async () => {
            try {
              if (!open) {
                const result = await viewPost(post.id);

                setPostData(prev => ({
                  ...prev,
                  views: result.views
                }));
              }

              setOpen(!open);
            } catch (e) {
              console.error(e);
            }
          }}
        >
          댓글 {post.comments?.length || 0} {open ? "−" : "+"}
        </button>

      </div>

      {open && (
        <div className="post-comments">

          {(post.comments || []).map(c => (
            <p key={c.id}>
              <b>{c.nickname}</b> {c.content}
            </p>
          ))}

          <form
            onSubmit={e => {
              e.preventDefault();

              if (!isLoggedIn) {
                onRequireLogin();
                return;
              }

              const currentForm = e.currentTarget;
              const input = currentForm.elements.content;
              const content = input.value.trim();

              if (!content) return;

              onComment(post.id, content);
              currentForm.reset();
            }}
          >
            <input
              name="content"
              placeholder="댓글을 입력하세요"
              required
              maxLength="1000"
            />

            <button>등록</button>
          </form>

        </div>
      )}

    </article>
  );
}

export default App;
