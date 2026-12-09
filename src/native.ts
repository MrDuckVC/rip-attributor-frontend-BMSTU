const configuredOrigin = import.meta.env.VITE_TAURI_SERVER_ORIGIN
export const isNative = import.meta.env.MODE === 'tauri'
export const serverOrigin = isNative ? new URL(configuredOrigin).origin : ''
