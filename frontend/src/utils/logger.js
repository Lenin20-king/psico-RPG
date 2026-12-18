import { LEVEL } from "../constants/http.constants.js";

const PROJECT = process.env.DEV_LAB_MODULE_NAME || "mfe-routine-rpg";

const LOGGER_FN = {
  [LEVEL.INFO]: (msg, data) => console.info(msg, data ?? ""),
  [LEVEL.DEBUG]: (msg, data) => console.debug(msg, data ?? ""),
  [LEVEL.WARN]: (msg, data) => console.warn(msg, data ?? ""),
  [LEVEL.ERROR]: (msg, data) => console.error(msg, data ?? ""),
};

const logger = ({
  functionName = PROJECT,
  level = LEVEL.INFO,
  message = "",
  data = null,
  folio = "",
  isShow = false,
} = {}) => {
  if (!isShow) return;
  const folioTxt = folio ? ` folio: ${folio} |` : "";
  const formatted = `[${folioTxt} ${functionName} | ${new Date().toLocaleTimeString()} | ${level}] ${message}`;
  (LOGGER_FN[level] || console.log)(formatted, data);
};

export { logger };
