import { showToast } from "../components/toast.component.js";
import { AuthService } from "../services/auth.service.js";

const LoginPage = async ({ container, navigate }) => {
  container.innerHTML = `
    <section class="auth-wrapper">
      <div class="card auth-card">
        <div class="auth-logo">🦊</div>
        <h1>Routine & Therapy RPG</h1>
        <p class="muted">Acceso privado exclusivo para paciente y psicóloga.</p>

        <form id="login-form" class="form-stack">
          <label class="field">
            <span>Usuario</span>
            <input type="text" name="username" placeholder="dev-lab o psicologa" required autocomplete="username" />
          </label>
          <label class="field">
            <span>Contraseña</span>
            <input type="password" name="password" placeholder="••••••••" required autocomplete="current-password" />
          </label>
          <button type="submit" class="btn btn-primary btn-block" id="btn-login">Iniciar sesión</button>
        </form>

        <div class="quick-hint">
          <small class="muted">Solo 2 cuentas configuradas en <code>.env</code> (sin registro público).</small>
        </div>
      </div>
    </section>
  `;

  const form = container.querySelector("#login-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = container.querySelector("#btn-login");
    btn.disabled = true;
    btn.textContent = "Entrando...";

    const fd = new FormData(form);
    const res = await AuthService.login({
      username: fd.get("username"),
      password: fd.get("password"),
    });

    if (!res.isCorrect) {
      showToast(res.message || "Credenciales inválidas", "error");
      btn.disabled = false;
      btn.textContent = "Iniciar sesión";
      return;
    }

    showToast(`¡Bienvenido, ${res.data.user.fullName}!`, "success");
    if (res.data.user.role === "PATIENT" && !res.data.user.onboardingCompleted) {
      navigate("/onboarding", { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  });
};

export { LoginPage };
