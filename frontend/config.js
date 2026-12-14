// Если клиент открыт через Live Server (порт 5500), API находится на порту 3000.
// Когда клиент отдаёт сам сервер (Render, VPS), используется тот же origin.
const isLiveServer = ["5500", "5501"].includes(location.port);

export const API_URL = isLiveServer ? "http://localhost:3000/api" : "/api";
export const API_ORIGIN = API_URL.replace(/\/api$/, "");
