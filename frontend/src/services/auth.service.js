import { ENDPOINTS } from "../constants/endpoints.constants.js";
import { HttpService } from "./http.service.js";
import { SessionManagerService } from "./session-manager.service.js";

class AuthService {
  static async login({ username, password }) {
    const res = await HttpService.request({
      endpoint: ENDPOINTS.AUTH_LOGIN,
      body: { username, password },
    });
    if (res.isCorrect && res.data?.accessToken) {
      SessionManagerService.saveSession({
        accessToken: res.data.accessToken,
        user: res.data.user,
      });
    }
    return res;
  }

  static async refreshProfile() {
    const res = await HttpService.request({ endpoint: ENDPOINTS.AUTH_ME });
    if (res.isCorrect && res.data) {
      SessionManagerService.updateUser(res.data);
    }
    return res;
  }

  static logout() {
    HttpService.cancelPending();
    SessionManagerService.removeSession();
  }
}

export { AuthService };
