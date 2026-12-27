// Pictures imported by the admin (bundled by Vite, imported as their URL).
declare module '*.png' {
  const url: string;
  export default url;
}
