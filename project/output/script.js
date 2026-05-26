// 색깔 이름 → HEX 매핑 (markdown의 한글 색상명을 시각화하기 위함)
const COLOR_MAP = {
  "붉은색": "#c0392b",
  "빨간색": "#c0392b",
  "주황색": "#e67e22",
  "노란색": "#f1c40f",
  "초록색": "#27ae60",
  "녹색":   "#27ae60",
  "파란색": "#2980b9",
  "남색":   "#1f3a93",
  "보라색": "#8e44ad",
  "분홍색": "#e91e63",
  "갈색":   "#795548",
  "검은색": "#1a1a1a",
  "흰색":   "#ffffff",
  "회색":   "#7f8c8d",
};

// "<값>" 형태의 꺾쇠 괄호 제거
function unwrap(value) {
  return value.replace(/^[<\s]+|[>\s]+$/g, "").trim();
}

// person_information.md 파싱
// 규칙: # 섹션 헤더, ## 키: <값>  또는  ## <값>
function parseMarkdown(text) {
  const data = { name: "", age: "", job: "", hobbies: [], intro: "", color: "" };
  let section = "";

  const lines = text.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (line.startsWith("# ")) {
      section = line.slice(2).trim();
      continue;
    }

    if (line.startsWith("## ")) {
      const body = line.slice(3).trim();
      const colonIdx = body.indexOf(":");
      const hasKey = colonIdx !== -1;
      const key = hasKey ? body.slice(0, colonIdx).trim() : "";
      const value = unwrap(hasKey ? body.slice(colonIdx + 1) : body);

      if (section === "기본 정보") {
        if (key === "이름") data.name = value;
        else if (key === "나이") data.age = value;
        else if (key === "직업") data.job = value;
      } else if (section === "취미") {
        if (value) data.hobbies.push(value);
      } else if (section === "한 줄 소개") {
        data.intro = value;
      } else if (section === "좋아하는 색깔") {
        data.color = value;
      }
    }
  }

  return data;
}

function render(data) {
  document.title = `${data.name} - 자기소개`;

  document.getElementById("name").textContent = data.name || "이름 없음";
  document.getElementById("intro").textContent = data.intro
    ? `“${data.intro}”`
    : "";

  document.getElementById("info-name").textContent = data.name || "-";
  document.getElementById("info-age").textContent = data.age ? `${data.age}세` : "-";
  document.getElementById("info-job").textContent = data.job || "-";

  const hobbyList = document.getElementById("hobby-list");
  hobbyList.innerHTML = "";
  if (data.hobbies.length === 0) {
    const li = document.createElement("li");
    li.textContent = "등록된 취미가 없습니다.";
    hobbyList.appendChild(li);
  } else {
    data.hobbies.forEach((hobby) => {
      const li = document.createElement("li");
      li.textContent = hobby;
      hobbyList.appendChild(li);
    });
  }

  const colorName = data.color || "-";
  const colorHex = COLOR_MAP[colorName] || "#c0392b";
  document.getElementById("color-name").textContent = colorName;
  document.getElementById("color-hex").textContent = colorHex.toUpperCase();
  document.getElementById("color-box").style.backgroundColor = colorHex;
}

function showError(message) {
  const container = document.querySelector(".container");
  container.innerHTML = `
    <div class="error-box">
      <h2>데이터를 불러올 수 없습니다</h2>
      <p>${message}</p>
    </div>
  `;
}

// HTML 안의 <script type="text/markdown" id="embedded-person-data"> 블록 읽기
function readEmbedded() {
  const el = document.getElementById("embedded-person-data");
  return el ? el.textContent : "";
}

// http(s)로 서빙된 경우에만 .md 파일 fetch 시도 → 성공하면 최신 데이터 사용
async function tryFetchLatest() {
  if (location.protocol !== "http:" && location.protocol !== "https:") return null;
  try {
    const res = await fetch("../data/person_information.md");
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function init() {
  try {
    // 1차: 임베드본으로 즉시 렌더 (file:// 더블클릭 시에도 동작)
    const embedded = readEmbedded();
    if (embedded.trim()) {
      render(parseMarkdown(embedded));
    }

    // 2차: 서버 환경이면 원본 .md 가져와 최신값으로 갱신
    const latest = await tryFetchLatest();
    if (latest) {
      render(parseMarkdown(latest));
    } else if (!embedded.trim()) {
      throw new Error("임베드 데이터와 원본 파일 모두 사용할 수 없습니다.");
    }
  } catch (err) {
    console.error("[자기소개 페이지] 데이터 로드 실패:", err);
    showError("자기소개 데이터를 불러오지 못했습니다.");
  }
}

init();
