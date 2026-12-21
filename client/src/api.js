
const API = `${import.meta.env.VITE_API_URL}/api`;
console.log("현재 API 주소:", API);

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "요청에 실패했습니다.");
  return data;
}

export const getFilms = (q = "", genre = "전체") =>
  request(`/films?q=${encodeURIComponent(q)}&genre=${encodeURIComponent(genre)}`);

export const uploadFilm = (form) => request("/films", { method: "POST", body: form });
export const viewFilm = (id) => request(`/films/${id}/view`, { method: "POST" });

export const likeFilm = (id, nickname) => request(`/films/${id}/like`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ nickname })
});

export const commentFilm = (id, body) => request(`/films/${id}/comments`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body)
});

export const getPosts = () => request("/community");

export const createPost = (body) => request("/community", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body)
});

export const viewPost = (id) => request(`/community/${id}/view`, { method: "POST" });

export const likePost = (id, nickname) => request(`/community/${id}/like`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ nickname })
});

export const commentPost = (id, body) => request(`/community/${id}/comments`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body)
});

export const videoUrl = (url) => `https://night-research-lab.onrender.com${url}`;
