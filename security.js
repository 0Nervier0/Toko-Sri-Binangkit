/* Owner-only interface lock for this browser prototype. Use server auth for deployment. */
const originalRenderAdmin = window.renderAdmin;
window.renderAdmin = function () {
  const main = document.getElementById("adminContent");
  if (!adminUnlocked) {
    document.getElementById("adminTabs").hidden = true;
    document.getElementById("adminLogout").hidden = true;
    const firstSetup = !localStorage.getItem(STORE.ownerHash);
    main.innerHTML = `<section class="owner-auth-card"><div class="owner-lock">⌑</div><span class="eyebrow">AKSES PEMILIK</span><h2>${firstSetup ? "Buat kata sandi owner" : "Masuk ke panel admin"}</h2><p>${firstSetup ? "Buat kata sandi minimal 8 karakter untuk mengunci panel di browser ini." : "Masukkan kata sandi owner untuk melanjutkan."}</p><form id="ownerAuthForm"><label class="field">Kata sandi<input type="password" name="password" required minlength="8" autocomplete="${firstSetup ? "new-password" : "current-password"}" placeholder="Minimal 8 karakter"></label>${firstSetup ? '<label class="field">Ulangi kata sandi<input type="password" name="confirm" required minlength="8" autocomplete="new-password" placeholder="Ulangi kata sandi"></label>' : ""}<div id="ownerAuthError" class="form-error" role="alert"></div><button class="button button-dark" type="submit">${firstSetup ? "Simpan kata sandi" : "Masuk"}<span>→</span></button></form><small class="owner-auth-note">Kunci ini hanya berlaku di browser ini. Untuk membatasi akses pada website publik, diperlukan autentikasi server.</small></section>`;
    return;
  }
  document.getElementById("adminTabs").hidden = false;
  document.getElementById("adminLogout").hidden = false;
  originalRenderAdmin();
};

document.getElementById("openAdmin").addEventListener("click", () => {
  adminUnlocked = sessionStorage.getItem(STORE.adminSession) === "yes";
  window.renderAdmin();
});
document.getElementById("adminLogout").addEventListener("click", () => {
  adminUnlocked = false;
  sessionStorage.removeItem(STORE.adminSession);
  window.renderAdmin();
});
document.getElementById("adminDialog").addEventListener("close", () => {
  adminUnlocked = false;
  sessionStorage.removeItem(STORE.adminSession);
});

document.getElementById("adminContent").addEventListener("submit", async (event) => {
  const form = event.target;
  if (form.id === "ownerAuthForm") {
    event.preventDefault();
    const data = new FormData(form);
    const password = data.get("password");
    const savedHash = localStorage.getItem(STORE.ownerHash);
    const error = document.getElementById("ownerAuthError");
    try {
      const hash = await ownerPasswordHash(password);
      if (!savedHash) {
        if (password !== data.get("confirm")) { error.textContent = "Kata sandi belum sama."; return; }
        if (password.length < 8) { error.textContent = "Gunakan minimal 8 karakter."; return; }
        localStorage.setItem(STORE.ownerHash, hash);
      } else if (hash !== savedHash) {
        error.textContent = "Kata sandi salah.";
        return;
      }
      adminUnlocked = true;
      sessionStorage.setItem(STORE.adminSession, "yes");
      adminTab = "overview";
      document.querySelectorAll(".admin-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.adminTab === adminTab));
      window.renderAdmin();
    } catch {
      error.textContent = "Browser ini tidak mendukung penyimpanan kata sandi. Coba buka di browser terbaru.";
    }
    return;
  }
  if (form.id === "changeOwnerPassword") {
    event.preventDefault();
    const data = new FormData(form);
    const result = document.getElementById("passwordChangeResult");
    try {
      if (await ownerPasswordHash(data.get("current")) !== localStorage.getItem(STORE.ownerHash)) {
        result.textContent = "Kata sandi saat ini salah.";
        return;
      }
      if (data.get("next").length < 8) {
        result.textContent = "Kata sandi baru minimal 8 karakter.";
        return;
      }
      localStorage.setItem(STORE.ownerHash, await ownerPasswordHash(data.get("next")));
      form.reset();
      result.textContent = "Kata sandi berhasil diperbarui.";
    } catch {
      result.textContent = "Kata sandi tidak dapat diperbarui di browser ini.";
    }
  }
});

/* Tombol admin disembunyikan dari pengunjung umum; buka dengan menambahkan #admin di akhir alamat website. */
(function(){const b=document.getElementById("openAdmin");const sync=()=>{b.hidden=location.hash!=="#admin"};sync();window.addEventListener("hashchange",sync)})();
