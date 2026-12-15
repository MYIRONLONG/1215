import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getDatabase, ref, push, onValue, query, limitToLast, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBXBkTl5ZbRmi9bifzw6Bx31slSP69zXAk",
  authDomain: "project-282570752218430923.firebaseapp.com",
  databaseURL: "https://project-282570752218430923-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "project-282570752218430923",
  storageBucket: "project-282570752218430923.firebasestorage.app",
  messagingSenderId: "202195383815",
  appId: "1:202195383815:web:4c6f6ae2dbd55c61911ca2"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const feedbackRef = ref(db, "feedback");
const $ = (selector) => document.querySelector(selector);
const overlay = $("#feedbackOverlay");
const form = $("#feedbackForm");
const list = $("#feedbackList");
const status = $("#feedbackStatus");
const submit = $("#feedbackSubmit");

function setStatus(message, kind = "") {
  status.textContent = message;
  status.dataset.kind = kind;
}

function formatDate(value) {
  if (!value) return "방금 전";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "방금 전";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "방금 전";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}분 전`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}시간 전`;
  return `${date.getMonth() + 1}.${date.getDate()}`;
}

function renderFeedback(items) {
  list.replaceChildren();
  $("#feedbackCount").textContent = `${items.length}개`;
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "feedback-empty";
    empty.textContent = "첫 번째 의견을 남겨 주세요.";
    list.append(empty);
    return;
  }
  items.reverse().forEach((item) => {
    const card = document.createElement("article");
    card.className = "feedback-item";
    const top = document.createElement("div");
    top.className = "feedback-item-top";
    const avatar = document.createElement("span");
    avatar.className = "feedback-avatar";
    avatar.textContent = (item.author || "익").trim().slice(0, 1).toUpperCase();
    const author = document.createElement("strong");
    author.className = "feedback-author";
    author.textContent = item.author || "익명";
    const time = document.createElement("span");
    time.className = "feedback-time";
    time.textContent = formatDate(item.createdAt);
    const rating = document.createElement("span");
    rating.className = "feedback-rating";
    rating.textContent = "★".repeat(Number(item.rating) || 5);
    top.append(avatar, author, time, rating);
    const message = document.createElement("p");
    message.className = "feedback-message";
    message.textContent = item.message || "";
    card.append(top, message);
    list.append(card);
  });
}

$("#feedbackBtn").addEventListener("click", () => {
  overlay.classList.remove("hidden");
  overlay.setAttribute("aria-hidden", "false");
  $("#feedbackAuthor").focus();
});

function closeBoard() {
  overlay.classList.add("hidden");
  overlay.setAttribute("aria-hidden", "true");
}

$("#closeFeedback").addEventListener("click", closeBoard);
overlay.addEventListener("click", (event) => { if (event.target === overlay) closeBoard(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeBoard(); });

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const author = $("#feedbackAuthor").value.trim();
  const message = $("#feedbackMessage").value.trim();
  const rating = Number($("#feedbackRating").value);
  if (author.length < 1 || message.length < 3) {
    setStatus("이름과 3자 이상의 의견을 입력해 주세요.", "error");
    return;
  }
  submit.disabled = true;
  setStatus("의견을 등록하는 중…");
  try {
    await push(feedbackRef, { author, message, rating, createdAt: serverTimestamp() });
    form.reset();
    $("#feedbackRating").value = "5";
    setStatus("의견이 등록되었어요.", "success");
  } catch (error) {
    console.error(error);
    setStatus("등록하지 못했어요. Firebase 규칙을 확인해 주세요.", "error");
  } finally {
    submit.disabled = false;
  }
});

onValue(query(feedbackRef, limitToLast(50)), (snapshot) => {
  const items = [];
  snapshot.forEach((child) => items.push(child.val()));
  renderFeedback(items);
  if (status.textContent.includes("불러오는 중")) setStatus("실시간으로 동기화됩니다.");
}, (error) => {
  console.error(error);
  list.replaceChildren();
  const empty = document.createElement("p");
  empty.className = "feedback-empty";
  empty.textContent = "게시판을 불러올 수 없어요. Firebase 규칙을 확인해 주세요.";
  list.append(empty);
  setStatus("데이터베이스 연결 오류", "error");
});
