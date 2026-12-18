import { API_BASE_URL, AUTH_MODES, HTTP_METHOD } from "./http.constants.js";

const ENDPOINTS = {
  AUTH_LOGIN: { url: `${API_BASE_URL}/api/v1/auth/login`, method: HTTP_METHOD.POST, auth: AUTH_MODES.NONE },
  AUTH_ME: { url: `${API_BASE_URL}/api/v1/auth/me`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  PATIENTS_LIST: { url: `${API_BASE_URL}/api/v1/auth/patients`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  PATIENTS_UPDATE_NAME: { url: `${API_BASE_URL}/api/v1/auth/patients/:id/name`, method: HTTP_METHOD.PATCH, auth: AUTH_MODES.BEARER },

  COMPANION_GET: { url: `${API_BASE_URL}/api/v1/companion`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  COMPANION_SETUP: { url: `${API_BASE_URL}/api/v1/companion/setup`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  COMPANION_EQUIP_POWERS: { url: `${API_BASE_URL}/api/v1/companion/powers`, method: HTTP_METHOD.PATCH, auth: AUTH_MODES.BEARER },
  COMPANION_POWER_UPGRADE: { url: `${API_BASE_URL}/api/v1/companion/powers/:powerId/upgrade`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  COMPANION_WEAPON_UNLOCK: { url: `${API_BASE_URL}/api/v1/companion/weapons/:weaponKey/unlock`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  COMPANION_GEAR_GRANT: { url: `${API_BASE_URL}/api/v1/companion/gear`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  COMPANION_GEAR_EQUIP: { url: `${API_BASE_URL}/api/v1/companion/gear/:id/equip`, method: HTTP_METHOD.PATCH, auth: AUTH_MODES.BEARER },
  COMPANION_GEAR_UPGRADE: { url: `${API_BASE_URL}/api/v1/companion/gear/:id/upgrade`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  COMPANION_GEAR_DELETE: { url: `${API_BASE_URL}/api/v1/companion/gear/:id`, method: HTTP_METHOD.DELETE, auth: AUTH_MODES.BEARER },

  ACTIVITIES_TODAY: { url: `${API_BASE_URL}/api/v1/activities/today`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  ACTIVITIES_COMPLETED: { url: `${API_BASE_URL}/api/v1/activities/completed`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  ACTIVITIES_CREATE: { url: `${API_BASE_URL}/api/v1/activities`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  ACTIVITIES_APPROVE: { url: `${API_BASE_URL}/api/v1/activities/:id/approve`, method: HTTP_METHOD.PATCH, auth: AUTH_MODES.BEARER },
  ACTIVITIES_COMPLETE: { url: `${API_BASE_URL}/api/v1/activities/:id/complete`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  ACTIVITIES_VERIFY: { url: `${API_BASE_URL}/api/v1/activities/completions/:id/verify`, method: HTTP_METHOD.PATCH, auth: AUTH_MODES.BEARER },
  ACTIVITIES_DELETE: { url: `${API_BASE_URL}/api/v1/activities/:id`, method: HTTP_METHOD.DELETE, auth: AUTH_MODES.BEARER },

  SESSIONS_LIST: { url: `${API_BASE_URL}/api/v1/sessions`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  SESSIONS_SCHEDULE: { url: `${API_BASE_URL}/api/v1/sessions/schedule`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  SESSIONS_RESCHEDULE: { url: `${API_BASE_URL}/api/v1/sessions/:id/reschedule`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  SESSIONS_RESCHEDULE_RESPOND: { url: `${API_BASE_URL}/api/v1/sessions/:id/reschedule/respond`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  SESSIONS_ATTEND: { url: `${API_BASE_URL}/api/v1/sessions/:id/attend`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },

  TOPICS_LIST: { url: `${API_BASE_URL}/api/v1/sessions/topics`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  TOPICS_CREATE: { url: `${API_BASE_URL}/api/v1/sessions/topics`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  TOPICS_UPDATE: { url: `${API_BASE_URL}/api/v1/sessions/topics/:id`, method: HTTP_METHOD.PATCH, auth: AUTH_MODES.BEARER },
  TOPICS_DELETE: { url: `${API_BASE_URL}/api/v1/sessions/topics/:id`, method: HTTP_METHOD.DELETE, auth: AUTH_MODES.BEARER },

  QUESTIONS_LIST: { url: `${API_BASE_URL}/api/v1/questions`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  QUESTIONS_CREATE: { url: `${API_BASE_URL}/api/v1/questions`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  QUESTIONS_UPDATE: { url: `${API_BASE_URL}/api/v1/questions/:id`, method: HTTP_METHOD.PATCH, auth: AUTH_MODES.BEARER },
  QUESTIONS_DELETE: { url: `${API_BASE_URL}/api/v1/questions/:id`, method: HTTP_METHOD.DELETE, auth: AUTH_MODES.BEARER },

  NOTES_LIST: { url: `${API_BASE_URL}/api/v1/notes`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  NOTES_CREATE: { url: `${API_BASE_URL}/api/v1/notes`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  NOTES_DELETE: { url: `${API_BASE_URL}/api/v1/notes/:id`, method: HTTP_METHOD.DELETE, auth: AUTH_MODES.BEARER },

  BATTLE_STATUS: { url: `${API_BASE_URL}/api/v1/battle/status`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  BATTLE_FIGHT: { url: `${API_BASE_URL}/api/v1/battle/fight`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },

  PUSH_VAPID: { url: `${API_BASE_URL}/api/v1/notifications/vapid-public-key`, method: HTTP_METHOD.GET, auth: AUTH_MODES.BEARER },
  PUSH_SUBSCRIBE: { url: `${API_BASE_URL}/api/v1/notifications/subscribe`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
  PUSH_TEST: { url: `${API_BASE_URL}/api/v1/notifications/test`, method: HTTP_METHOD.POST, auth: AUTH_MODES.BEARER },
};

export { ENDPOINTS };
