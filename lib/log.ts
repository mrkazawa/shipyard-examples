// What the app prints is Shipyard's Logs tab, kept 14 days; a level colours the line.
export const log = {
  info: (message: string) => console.log(`INFO ${message}`),
  warning: (message: string) => console.warn(`WARNING ${message}`),
  error: (message: string) => console.error(`ERROR ${message}`),
};
