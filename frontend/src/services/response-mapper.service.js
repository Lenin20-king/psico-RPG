const readResponseBody = async (response) => {
  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response.text();
};

const normalizeDetails = (details, fallbackCode = "ERROR") => {
  if (!Array.isArray(details)) return [];
  return details.map((item) => {
    if (typeof item === "string") {
      return { code: fallbackCode, message: item, params: {} };
    }
    let formatted = item.message || "";
    for (const [k, v] of Object.entries(item.params || {})) {
      formatted = formatted.replaceAll(`%${k}`, String(v));
    }
    return {
      code: item.code || fallbackCode,
      message: formatted,
      params: item.params || {},
    };
  });
};

const mapSuccessResponse = ({ response, payload, infoService }) => ({
  isCorrect: true,
  status: response.status,
  code: payload?.code || "OK",
  folio: payload?.folio || response.headers.get("X-Folio") || "",
  message: payload?.message || "Operación exitosa",
  data: payload?.data ?? payload,
  details: [],
  infoService,
});

const mapErrorResponse = (httpError) => ({
  isCorrect: false,
  status: httpError.status,
  code: httpError.code,
  folio: httpError.folio,
  message: httpError.message,
  data: null,
  details: httpError.details,
  infoService: httpError.infoService,
});

export { readResponseBody, normalizeDetails, mapSuccessResponse, mapErrorResponse };
