let currentPage = 1;
const PAGE_LIMIT = 5;
let currentSearch = "";
let currentGenre = "";
let currentAvailable = "";
let isEditMode = false;

const form = document.getElementById("bookForm");


function showMessage(text, type, duration = 3000) {
  const el = document.getElementById("feedback");
  el.textContent = text;
  el.className = type;
  setTimeout(() => {
    el.textContent = "";
    el.className = "";
  }, duration);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = document.getElementById("bookId").value;
  const body = {
    title:  document.getElementById("title").value.trim(),
    author: document.getElementById("author").value.trim(),
    year:   parseInt(document.getElementById("year").value),
    genre:  document.getElementById("genre").value.trim() || "Unknown",
  };

  let res;
  if (isEditMode) {
    res = await fetch(`/books/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
  } else {
    res = await fetch("/books/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
  }

  if (res.ok) {
    if (isEditMode) {
      showMessage("Pomyslnie zaktualizowano ksiazke.", "success");
      cancelEdit();
    } else {
      showMessage("Pomyslnie dodano ksiazke.", "success");
      form.reset();
    }
    loadPage();
  } else {
    showMessage("Wystapil blad podczas zapisu.", "error");
  }
});

async function loadPage() {
  const params = new URLSearchParams();
  params.append("page", currentPage);
  params.append("limit", PAGE_LIMIT);

  if (currentSearch)    params.append("search", currentSearch);
  if (currentGenre)     params.append("genre", currentGenre);
  if (currentAvailable) params.append("available", currentAvailable);

  const res  = await fetch(`/books/?${params.toString()}`);
  const data = await res.json();

  document.getElementById("counterInfo").textContent = `Znaleziono: ${data.total} ksiazek`;
  const container = document.getElementById("pageContent");

  if (data.items.length === 0) {
    container.innerHTML = "<p>Brak wyników dla podanych kryteriów.</p>";
  } else {
    container.innerHTML = data.items.map(b => `
      <div class="book-card ${b.available ? '' : 'not-avail'}">
        <strong>${b.title}</strong><br>
        <span>Autor: ${b.author} · Rok: ${b.year}</span><br>
        <span class="genre">${b.genre}</span> — 
        <span>${b.available ? "Dostepna" : "Wypozyczona"}</span>
        
        <div class="book-actions">
          <button class="btn-edit" onclick="startEdit(${b.id}, '${b.title}', '${b.author}', ${b.year}, '${b.genre}')">Edytuj</button>
          <button class="btn-delete" onclick="deleteBook(${b.id})">Usun</button>
        </div>
      </div>
    `).join("");
  }

  document.getElementById("pageInfo").textContent = `Strona ${data.page} z ${data.pages}`;
  document.getElementById("btnPrev").disabled = (data.page <= 1);
  document.getElementById("btnNext").disabled = (data.page >= data.pages);
}


function startEdit(id, title, author, year, genre) {
  isEditMode = true;
  document.getElementById("formTitle").textContent = "Edytuj ksiazke";
  document.getElementById("btnSubmit").textContent = "Zapisz zmiany";
  document.getElementById("btnCancel").style.display = "inline-block";
  document.getElementById("bookId").value = id;
  document.getElementById("title").value = title;
  document.getElementById("author").value = author;
  document.getElementById("year").value = year;
  document.getElementById("genre").value = genre;
  document.getElementById("bookForm").scrollIntoView({ behavior: 'smooth' });
}


function cancelEdit() {
  isEditMode = false;
  document.getElementById("formTitle").textContent = "Dodaj nowa ksiazke";
  document.getElementById("btnSubmit").textContent = "Dodaj ksiazke";
  document.getElementById("btnCancel").style.display = "none";
  form.reset();
  document.getElementById("bookId").value = "";
}


async function deleteBook(id) {
  if (!confirm("Czy na pewno chcesz usunac te ksiazke?")) return;

  const res = await fetch(`/tasks/` ? `/books/${id}` : `/books/${id}`, { method: "DELETE" });
  if (res.status === 204) {
    showMessage("Ksiazka zostala usunieta.", "success");
    loadPage();
  } else {
    showMessage("Blad podczas usuwania ksiazki.", "error");
  }
}

function applyFilters() {
  currentSearch = document.getElementById("searchInput").value.trim();
  currentGenre = document.getElementById("genreInput").value.trim();
  currentAvailable = document.getElementById("availSelect").value;
  currentPage = 1;
  loadPage();
}

function clearFilters() {
  document.getElementById("searchInput").value = "";
  document.getElementById("genreInput").value = "";
  document.getElementById("availSelect").value = "";
  currentSearch = ""; currentGenre = ""; currentAvailable = "";
  currentPage = 1;
  loadPage();
}

function changePage(delta) {
  currentPage += delta;
  loadPage();
}

loadPage();