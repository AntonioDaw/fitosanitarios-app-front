export const laravelIconName = /^[a-zA-Z0-9_-]+\.png$/;

/** Conserva el nombre del icono y sustituye el host de Laravel por una ruta del mismo origen. */
export function laravelIconSrc(value: string): string | null {
  try {
    const url = new URL(value, 'https://icons.invalid');
    const name = url.pathname.match(/^\/icons\/([^/]+)$/)?.[1];
    return name && laravelIconName.test(name) ? `/api/laravel-icons/${name}` : null;
  } catch {
    return null;
  }
}
